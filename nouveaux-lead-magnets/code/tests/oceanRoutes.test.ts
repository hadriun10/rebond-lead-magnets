import express from "express";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Les routes parlent à un stockage injecté : ici en mémoire, sans base ni session réelle.
vi.mock("../server/auth/session", () => ({
  isAuthenticated: (req: any, res: any, next: any) => req.headers["x-test-user"] ? next() : res.status(401).json({ error: "Unauthorized" }),
  getUserId: (req: any) => req.headers["x-test-user"] || null,
}));
vi.mock("../server/lib/cvLeadAdmission", () => ({ publicCvClientKey: () => "client-hash" }));

import { registerOceanLeadRoutes } from "../server/routes/oceanLeadRoutes";
import { createMemoryOceanStore } from "../server/services/oceanResults";
import { createLeadRefusals } from "../server/lib/publicLeadLimits";
import { OCEAN_QUESTIONS, OCEAN_VERSION, type OceanAnswers } from "../shared/ocean";

const answers: OceanAnswers = Object.fromEntries(OCEAN_QUESTIONS.map(q => [q.id, 1 + q.order % 5]));
const submissionId = "29464dc7-75cd-454b-960d-f35fc04ab158";
let server: Server;
let base = "";
let store: ReturnType<typeof createMemoryOceanStore>;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { (req as any).isAuthenticated = () => Boolean(req.headers["x-test-user"]); next(); });
  registerOceanLeadRoutes(app, {
    // Chaque test repart d'un stockage neuf : le proxy lit toujours le stockage courant.
    store: new Proxy({}, { get: (_t, key) => (store as any)[key] }) as any,
    userIdOf: req => (req.headers["x-test-user"] as string) || null,
    clientKeyOf: () => "client-hash",
    refuse: createLeadRefusals(async () => ({ rows: [] }), "ocean"),
  });
  server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>(resolve => server.close(() => resolve())));
beforeEach(() => { store = createMemoryOceanStore({ maxPerClient: 3 }); });

const post = (path: string, body: unknown, user?: string) => fetch(base + path, {
  method: "POST", headers: { "Content-Type": "application/json", ...(user ? { "x-test-user": user } : {}) },
  body: JSON.stringify(body),
});
const get = (path: string, user?: string) => fetch(base + path, { headers: user ? { "x-test-user": user } : {} });
const submit = (body: Record<string, unknown> = {}, user?: string) =>
  post("/api/public/ocean-lead/result", { answers, locale: "fr", questionnaireVersion: OCEAN_VERSION, submissionId, ...body }, user);

describe("OCEAN lead routes", () => {
  it("nominal journey: anonymous result is blurred server-side, then claimed by the new account", async () => {
    const created = await submit();
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("private, no-store");
    const preview = await created.json();
    expect(preview).toMatchObject({ unlocked: false, origin: "public", report: { locked: true, aiWritten: false } });
    expect(preview.report.jobs.every((job: any) => job.title === "")).toBe(true);
    expect(preview.report.cvKeywords).toEqual([]);
    expect(Object.values(preview.report.scores).every(score => Number(score) % 10 === 0)).toBe(true);

    const read = await (await get(`/api/public/ocean-lead/${preview.id}`)).json();
    expect(read.report.locked).toBe(true);
    expect(read.id).toBe(preview.id);

    expect((await post(`/api/ocean-lead/${preview.id}/claim`, {})).status).toBe(401);
    const claimed = await post(`/api/ocean-lead/${preview.id}/claim`, {}, "member-1");
    expect(claimed.status).toBe(200);
    const full = await claimed.json();
    expect(full).toMatchObject({ id: preview.id, unlocked: true });
    expect(full.report.locked).toBeUndefined();
    expect(full.report.jobs.every((job: any) => job.title.length > 0)).toBe(true);
    expect(store.traits.get("member-1")).toEqual(full.report.scores);

    const owner = await (await get(`/api/public/ocean-lead/${preview.id}`, "member-1")).json();
    expect(owner).toMatchObject({ unlocked: true });
    expect(owner.report.cvKeywords.length).toBeGreaterThan(0);
    const latest = await (await get("/api/me/psychometric-tests/ocean", "member-1")).json();
    expect(latest.id).toBe(preview.id);
  });

  it("a claimed result is no longer readable by visitors nor claimable by another account", async () => {
    const { id } = await (await submit()).json();
    await post(`/api/ocean-lead/${id}/claim`, {}, "member-1");
    expect((await get(`/api/public/ocean-lead/${id}`)).status).toBe(404);
    expect((await post(`/api/ocean-lead/${id}/claim`, {}, "member-2")).status).toBe(404);
  });

  it("an account submitting directly gets the complete report", async () => {
    const response = await submit({}, "member-3");
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toMatchObject({ unlocked: true, report: { letters: expect.stringMatching(/^[OCEAN]{2}$/) } });
    expect(body.report.locked).toBeUndefined();
    expect(store.traits.get("member-3")).toEqual(body.report.scores);
  });

  it("replays the same submission instead of storing it twice, and refuses changed answers", async () => {
    const first = await (await submit()).json();
    const again = await submit();
    expect(again.status).toBe(200);
    expect((await again.json()).id).toBe(first.id);
    expect(store.rows.size).toBe(1);
    const changed = await submit({ answers: { ...answers, "1": answers["1"] === 5 ? 4 : 5 } });
    expect(changed.status).toBe(409);
  });

  it("refuses an incomplete questionnaire, a foreign version and a malformed identifier", async () => {
    const missing = { ...answers }; delete missing["12"];
    expect((await submit({ answers: missing })).status).toBe(400);
    expect((await submit({ answers: { ...answers, "3": 9 } })).status).toBe(400);
    expect((await submit({ questionnaireVersion: "rebond-riasec-48-v1" })).status).toBe(400);
    expect((await submit({ submissionId: "nope" })).status).toBe(400);
    expect((await get("/api/public/ocean-lead/not-a-uuid")).status).toBe(400);
    expect((await get("/api/public/ocean-lead/11111111-1111-4111-8111-111111111111")).status).toBe(404);
    expect(store.rows.size).toBe(0);
  });

  it("refuses over the anonymous quota with a retry delay", async () => {
    for (let i = 0; i < 3; i++) expect((await submit({ submissionId: `29464dc7-75cd-454b-960d-f35fc04ab15${i}` })).status).toBe(201);
    const refused = await submit({ submissionId: "29464dc7-75cd-454b-960d-f35fc04ab159" });
    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBe("3600");
    expect(await refused.json()).toMatchObject({ reason: "ip_hour" });
  });

  it("an expired anonymous result can no longer be read nor claimed", async () => {
    const { id } = await (await submit()).json();
    store.rows.get(id)!.expires_at = new Date(Date.now() - 1000).toISOString();
    expect((await get(`/api/public/ocean-lead/${id}`)).status).toBe(404);
    expect((await post(`/api/ocean-lead/${id}/claim`, {}, "member-1")).status).toBe(404);
  });

  it("marks the questions and private results as noindex", async () => {
    const response = await get("/test-ocean/resultat/abc");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});
