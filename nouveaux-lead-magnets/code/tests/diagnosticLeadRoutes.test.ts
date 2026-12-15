import express from "express";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Les routes parlent à un stockage injecté : ici en mémoire, sans base ni session réelle.
vi.mock("../server/auth/session", () => ({
  isAuthenticated: (req: any, res: any, next: any) => req.headers["x-test-user"] ? next() : res.sendStatus(401),
  getUserId: (req: any) => req.headers["x-test-user"] || null,
}));
vi.mock("../server/lib/cvLeadAdmission", () => ({ publicCvClientKey: () => "client-hash" }));

import { registerDiagnosticLeadRoutes } from "../server/routes/diagnosticLeadRoutes";
import { createMemoryDiagnosticStore } from "../server/services/diagnosticLeadStore";
import type { DiagnosticAnswers } from "../shared/diagnosticLeadQuestions";

const answers: DiagnosticAnswers = {
  q1: "3_6_mois", q2: "en_poste", q3: "Chef de projet digital", q4: 5, q5: 4, q6: "5_10h",
  q7: "16_30", q8: ["annonces"], q9: "1_3", q10: "3_5", q11: "jamais", q12: "pas_encore", q13: [], q14: 4, q15: "aucun",
};
const id = "29464dc7-75cd-454b-960d-f35fc04ab158";

let server: Server;
let base = "";
let store: ReturnType<typeof createMemoryDiagnosticStore>;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { (req as any).isAuthenticated = () => Boolean(req.headers["x-test-user"]); next(); });
  // Chaque test repart d'un stockage neuf : le proxy lit toujours le stockage courant.
  registerDiagnosticLeadRoutes(app, { store: new Proxy({}, { get: (_t, key) => (store as any)[key] }) as any });
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));
beforeEach(() => { store = createMemoryDiagnosticStore({ maxPerClient: 3 }); });

const post = (path: string, body: unknown, user?: string) => fetch(base + path, {
  method: "POST", headers: { "Content-Type": "application/json", ...(user ? { "x-test-user": user } : {}) }, body: JSON.stringify(body),
});
const get = (path: string, user?: string) => fetch(base + path, { headers: user ? { "x-test-user": user } : {} });

describe("routes du diagnostic de recherche d'emploi", () => {
  it("parcours nominal : un visiteur reçoit l'aperçu, le débloque en se connectant, puis le relit en entier", async () => {
    const created = await post("/api/public/diagnostic-lead/result", { answers, submissionId: id, questionnaireVersion: 2 });
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("private, no-store");
    const preview = await created.json();
    expect(preview).toMatchObject({ id, unlocked: false, report: { locked: true, blocage: "entretiens", hiddenWhy: 2 } });
    expect(preview.report.once).toHaveLength(1);

    const publicRead = await (await get(`/api/public/diagnostic-lead/${id}`)).json();
    expect(publicRead.report.locked).toBe(true);

    const claimed = await post(`/api/diagnostic-lead/${id}/claim`, {}, "user-1");
    expect(claimed.status).toBe(200);
    const full = await claimed.json();
    expect(full).toMatchObject({ unlocked: true, report: { locked: false, blocage: "entretiens" } });
    expect(full.report.once).toHaveLength(3);
    expect(full.report.why).toHaveLength(3);

    expect((await (await get(`/api/public/diagnostic-lead/${id}`, "user-1")).json()).report.locked).toBe(false);
  });

  it("un membre connecté reçoit tout de suite le rapport complet, rattaché à son compte", async () => {
    const response = await post("/api/public/diagnostic-lead/result", { answers }, "user-2");
    const body = await response.json();
    expect(body.unlocked).toBe(true);
    expect(body.report.locked).toBe(false);
    expect(store.rows.get(body.id)?.claimedUserId).toBe("user-2");
  });

  it("rejoue la même soumission sans créer de doublon, refuse des réponses différentes sous le même identifiant", async () => {
    expect((await post("/api/public/diagnostic-lead/result", { answers, submissionId: id })).status).toBe(201);
    expect((await post("/api/public/diagnostic-lead/result", { answers, submissionId: id })).status).toBe(200);
    expect((await post("/api/public/diagnostic-lead/result", { answers: { ...answers, q4: 1 }, submissionId: id })).status).toBe(409);
    expect(store.rows.size).toBe(1);
  });

  it("refuse des réponses incomplètes ou un identifiant invalide, sans rien écrire", async () => {
    const missing = await post("/api/public/diagnostic-lead/result", { answers: { ...answers, q10: undefined } });
    expect(missing.status).toBe(400);
    expect((await missing.json()).question).toBe("q10");
    expect((await post("/api/public/diagnostic-lead/result", { answers, submissionId: "pas-un-uuid" })).status).toBe(400);
    expect((await post("/api/public/diagnostic-lead/result", { answers, questionnaireVersion: 99 })).status).toBe(409);
    expect((await get("/api/public/diagnostic-lead/pas-un-uuid")).status).toBe(400);
    expect(store.rows.size).toBe(0);
  });

  it("limite le nombre de diagnostics par adresse", async () => {
    for (let i = 0; i < 3; i++) expect((await post("/api/public/diagnostic-lead/result", { answers })).status).toBe(201);
    const refused = await post("/api/public/diagnostic-lead/result", { answers });
    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBe("3600");
  });

  it("le déblocage exige une connexion et ne vole pas le diagnostic d'un autre compte", async () => {
    await post("/api/public/diagnostic-lead/result", { answers, submissionId: id });
    expect((await post(`/api/diagnostic-lead/${id}/claim`, {})).status).toBe(401);
    expect((await post(`/api/diagnostic-lead/${id}/claim`, {}, "owner")).status).toBe(200);
    expect((await post(`/api/diagnostic-lead/${id}/claim`, {}, "intrus")).status).toBe(404);
    // Une fois rattaché, il n'est plus lisible par un visiteur ni par un autre compte.
    expect((await get(`/api/public/diagnostic-lead/${id}`)).status).toBe(404);
    expect((await get(`/api/public/diagnostic-lead/${id}`, "intrus")).status).toBe(404);
  });

  it("un diagnostic expiré n'est plus lisible ni rattachable", async () => {
    let now = Date.now();
    store = createMemoryDiagnosticStore({ now: () => now });
    await post("/api/public/diagnostic-lead/result", { answers, submissionId: id });
    now += 25 * 3600_000;
    expect((await get(`/api/public/diagnostic-lead/${id}`)).status).toBe(404);
    expect((await post(`/api/diagnostic-lead/${id}/claim`, {}, "late")).status).toBe(404);
  });

  it("répond 503 sans détail quand le stockage est indisponible", async () => {
    store.insert = async () => { throw new Error("connexion perdue"); };
    const response = await post("/api/public/diagnostic-lead/result", { answers });
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("connexion");
  });
});
