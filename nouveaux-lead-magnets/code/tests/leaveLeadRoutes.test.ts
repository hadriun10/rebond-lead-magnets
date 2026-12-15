import express from "express";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryLeaveLeadStore, registerLeaveLeadRoutes, type LeaveLeadProfile } from "../server/routes/leaveLeadRoutes";
import {
  LEAVE_OR_STAY_DEMOS, LEAVE_OR_STAY_FREE, leaveOrStayView, publicLeaveOrStayPreview,
  type LeaveOrStayAnswers, type LeaveOrStayView, type Rich,
} from "../shared/leaveOrStay";

/** Quotas publics en mémoire, même contrat que reserve_public_lead_quotas. */
function memoryQuotaQuery() {
  const hits = new Map<string, number>();
  return async (sql: string, parameters: any[]) => {
    if (!sql.includes("reserve_public_lead_quotas")) return { rows: [] };
    const [, quotas, spend] = parameters as [string, string, boolean];
    const list = JSON.parse(quotas) as { key: string; limit: number; seconds: number; reason: string }[];
    const over = list.find(q => (hits.get(q.key) ?? 0) >= q.limit);
    if (over) return { rows: [{ decision: { allowed: false, reason: over.reason, retryAfter: 60, limit: over.limit, windowSeconds: over.seconds } }] };
    if (spend) for (const q of list) hits.set(q.key, (hits.get(q.key) ?? 0) + 1);
    return { rows: [{ decision: { allowed: true } }] };
  };
}

const PROFILES: LeaveLeadProfile[] = [
  { publicIdentifier: "camille-martin", name: "Camille Martin", position: "Acheteuse", location: "Lyon", photo: null },
];
const search = vi.fn(async (_first: string, _last: string) => PROFILES);
let server: Server, base: string;
let store = createMemoryLeaveLeadStore();

const ID = "29464dc7-75cd-454b-960d-f35fc04ab158";
const OTHER_ID = "39464dc7-75cd-454b-960d-f35fc04ab158";
const answers = LEAVE_OR_STAY_DEMOS.negotiate;

async function call(path: string, { user, method = "GET", body }: { user?: string; method?: string; body?: unknown } = {}) {
  return fetch(`${base}${path}`, {
    method,
    headers: { ...(user ? { "x-test-user": user } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
const submit = (id = ID, user?: string, extra: Record<string, unknown> = {}) =>
  call("/api/public/leave-lead/result", { method: "POST", user, body: { id, answers, ...extra } });

const flat = (parts: Rich) => parts.map(part => typeof part === "string" ? part : part.b).join("");
/** Tout le texte que l'aperçu ne doit jamais contenir. */
function hiddenTexts(view: LeaveOrStayView) {
  const { report } = view;
  return [
    flat(report.valuesLead),
    ...report.reasoning.slice(LEAVE_OR_STAY_FREE.reasoning).map(flat),
    ...report.actions.steps.slice(LEAVE_OR_STAY_FREE.steps).flatMap(step => [step.title, step.text]),
    report.actions.say,
    ...report.ifNothing.paragraphs.slice(LEAVE_OR_STAY_FREE.ifNothing),
  ].filter(text => text.length > 20);
}

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  registerLeaveLeadRoutes(app, {
    get store() { return store; },
    query: memoryQuotaQuery(),
    search: (first, last) => search(first, last),
    userId: req => (req.headers["x-test-user"] as string | undefined) ?? null,
    ready: async () => {},
    clientKey: req => (req.headers["x-test-ip"] as string | undefined) ?? "127.0.0.1",
  } as any);
  server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});
beforeEach(() => { store = createMemoryLeaveLeadStore(); search.mockClear(); });
afterAll(async () => { if (server) await new Promise<void>(resolve => server.close(() => resolve())); });

describe("recherche de profil LinkedIn", () => {
  it("retrouve les profils par prénom et nom, sans mise en cache", async () => {
    const response = await call("/api/public/leave-lead/search", { method: "POST", body: { firstName: " Camille ", lastName: "Martin" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ profiles: PROFILES });
    expect(search).toHaveBeenCalledWith("Camille", "Martin");
  });

  it("refuse une recherche sans nom, sans appeler le fournisseur", async () => {
    const response = await call("/api/public/leave-lead/search", { method: "POST", body: { firstName: "Camille" } });
    expect(response.status).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });

  it("refuse au-delà du quota horaire par adresse, sans appeler le fournisseur", async () => {
    process.env.LEAVE_LEAD_SEARCH_IP_HOUR_LIMIT = "2";
    try {
      const send = () => fetch(`${base}/api/public/leave-lead/search`, {
        method: "POST", headers: { "content-type": "application/json", "x-test-ip": "10.0.0.9" },
        body: JSON.stringify({ firstName: "Camille", lastName: "Martin" }),
      });
      expect((await send()).status).toBe(200);
      expect((await send()).status).toBe(200);
      const refused = await send();
      expect(refused.status).toBe(429);
      expect((await refused.json()).reason).toBe("ip_hour");
      expect(search).toHaveBeenCalledTimes(2);
    } finally { delete process.env.LEAVE_LEAD_SEARCH_IP_HOUR_LIMIT; }
  });

  it("répond 503 avec un repli « Par lien » quand le fournisseur échoue", async () => {
    search.mockRejectedValueOnce(new Error("upstream"));
    const response = await call("/api/public/leave-lead/search", { method: "POST", body: { firstName: "Camille", lastName: "Martin" } });
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("Par lien");
  });
});

describe("rapport flouté sans compte", () => {
  it("n'envoie sans compte que le verdict et la première entrée de chaque section", async () => {
    const response = await submit();
    expect(response.status).toBe(201);
    const body = await response.json();
    const full = leaveOrStayView(answers, new Date(body.completedAt));
    expect(body.unlocked).toBe(false);
    expect(body.view.locked).toBe(true);
    expect(body.view).toEqual(publicLeaveOrStayPreview(full));
    // Le verdict reste lisible en entier.
    expect(body.view.report.headline).toBe(full.report.headline);
    expect(body.view.report.summary).toBe(full.report.summary);
    expect(body.view.report.reasoning[0]).toEqual(full.report.reasoning[0]);
    expect(body.view.rows[0]).toEqual(full.rows[0]);
    // Rien de caché dans la réponse, ni le calcul interne.
    const raw = JSON.stringify(body);
    for (const text of hiddenTexts(full)) expect(raw).not.toContain(text);
    expect(raw).not.toContain("familyTotals");
    expect(raw).not.toContain("answers");
    expect(body.view.rows.slice(1).every((row: any) => row.importance === 3 && row.apport === 3 && row.status === null)).toBe(true);
  });

  it("garde l'aperçu en relecture anonyme ou par un autre compte", async () => {
    await submit();
    for (const user of [undefined, "intrus"]) {
      const body = await (await call(`/api/public/leave-lead/${ID}`, { user })).json();
      expect(body.unlocked).toBe(false);
      expect(body.view.locked).toBe(true);
    }
  });

  it("rattache le diagnostic au compte et ouvre le rapport complet", async () => {
    await submit();
    expect((await call(`/api/leave-lead/${ID}/claim`, { method: "POST" })).status).toBe(401);
    const claimed = await call(`/api/leave-lead/${ID}/claim`, { method: "POST", user: "membre" });
    expect(claimed.status).toBe(200);
    const body = await claimed.json();
    expect(body.unlocked).toBe(true);
    expect(body.expiresAt).toBeNull();
    expect(body.view).toEqual(leaveOrStayView(answers, new Date(body.completedAt)));
    expect((await (await call(`/api/public/leave-lead/${ID}`, { user: "membre" })).json()).view.locked).toBe(false);
    // Une fois rattaché, il n'est plus visible ni rattachable par quelqu'un d'autre.
    expect((await call(`/api/public/leave-lead/${ID}`)).status).toBe(404);
    expect((await call(`/api/public/leave-lead/${ID}`, { user: "intrus" })).status).toBe(404);
    expect((await call(`/api/leave-lead/${ID}/claim`, { method: "POST", user: "intrus" })).status).toBe(404);
  });

  it("ouvre tout de suite le rapport complet d'une personne connectée", async () => {
    const body = await (await submit(OTHER_ID, "membre")).json();
    expect(body.unlocked).toBe(true);
    expect(body.view.locked).toBe(false);
  });

  it("refuse des réponses incomplètes, un lien LinkedIn invalide et un identifiant réutilisé", async () => {
    const partial: Partial<LeaveOrStayAnswers> = { ...answers, scale: answers.scale.slice(0, 20) };
    expect((await call("/api/public/leave-lead/result", { method: "POST", body: { id: ID, answers: partial } })).status).toBe(400);
    expect((await submit(ID, undefined, { linkedin: { publicIdentifier: "https://exemple.com/x" } })).status).toBe(400);
    expect((await submit(ID)).status).toBe(201);
    const other = { ...answers, magic: "salaire" };
    expect((await call("/api/public/leave-lead/result", { method: "POST", body: { id: ID, answers: other } })).status).toBe(409);
  });

  it("n'accepte qu'un profil LinkedIn reconnu et le garde", async () => {
    const response = await submit(ID, undefined, { linkedin: { publicIdentifier: "https://www.linkedin.com/in/camille-martin/", name: "Camille Martin" } });
    expect(response.status).toBe(201);
    expect((await store.read(ID, null))?.linkedin).toEqual({ publicIdentifier: "camille-martin", name: "Camille Martin" });
  });

  it("ne laisse fuir aucun texte caché, pour aucun des 7 verdicts", () => {
    for (const demo of Object.values(LEAVE_OR_STAY_DEMOS)) {
      const full = leaveOrStayView(demo, new Date("2026-12-15T10:00:00Z"));
      const raw = JSON.stringify(publicLeaveOrStayPreview(full));
      for (const text of hiddenTexts(full)) expect(raw, full.verdict).not.toContain(text);
      expect(raw).toContain(JSON.stringify(full.report.headline));
    }
  });
});
