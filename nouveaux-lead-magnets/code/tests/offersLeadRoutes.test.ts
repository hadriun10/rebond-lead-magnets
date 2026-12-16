import express from "express";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMemoryOffersLeadStore,
  OFFERS_LEAD_TTL_MS,
  OffersLeadInputError,
  registerOffersLeadRoutes,
  type OffersLeadFoundProfile,
} from "../server/routes/offersLeadRoutes";
import { offersFromJobs, offerWhy, type EngineJob } from "../server/lib/offersLeadRanking";
import {
  OFFERS_LEAD_MIN_SCORE,
  OFFERS_LEAD_VERY_COMPATIBLE,
  OFFERS_LEAD_VISIBLE,
  offersProfileSummary,
  type OffersLeadLatest,
  type OffersLeadProfile,
  type OffersLeadSearch,
} from "../shared/offersLead";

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

/** Offres du moteur, comme les renvoie publicJobSearchService.searchJobs. */
const JOBS: EngineJob[] = Array.from({ length: 12 }, (_, index) => ({
  id: `0000000${index}-75cd-454b-960d-f35fc04ab158`.slice(-36),
  title: `Responsable marketing B2B ${index}`,
  company: `Entreprise secrète ${index}`,
  location: "Nantes",
  source: "france_travail",
  salary: index % 2 ? "50 000 € par an" : null,
  contractType: index % 3 ? "CDI" : "CDD 6 mois",
  remote: index % 2 === 0,
  matchScore: 98 - index * 6,
  matchReason: "Ce poste correspond à votre recherche : titre exact, localisation correspondante",
  scrapedAt: new Date("2026-12-14T08:00:00Z"),
  postedAt: new Date(`2026-12-${String(10 + (index % 5)).padStart(2, "0")}T08:00:00Z`),
}));

const PROFILES: OffersLeadFoundProfile[] = [
  { publicIdentifier: "camille-martin", name: "Camille Martin", position: "Responsable marketing", location: "Nantes", photo: null },
];
const PROFILE: OffersLeadProfile = {
  publicIdentifier: "camille-martin", firstName: "Camille", lastName: "Martin", headline: "Marketing B2B",
  position: "Responsable marketing", company: "Lengow", city: "Nantes", experiences: 4, photo: null,
};
const SEARCH: OffersLeadSearch = { role: "Responsable marketing B2B", city: "Nantes", distance: 30 };

const searchProfiles = vi.fn(async (_first: string, _last: string) => PROFILES);
const readProfile = vi.fn(async (_id: string) => PROFILE);
const findOffers = vi.fn(async (_search: OffersLeadSearch) => offersFromJobs(JOBS, 300));
const LATEST_OFFERS_SAMPLE: OffersLeadLatest = {
  offers: [
    { id: "11111111-1111-4111-8111-111111111111", title: "Comptable", company: "Fiducial", city: "Lyon", addedAt: "2026-12-16T05:00:00.000Z" },
    { id: "22222222-2222-4222-8222-222222222222", title: "Chef de projet digital", company: "Groupe SEB", city: "Écully", addedAt: "2026-12-16T05:00:01.000Z" },
  ],
  addedCount: 214,
  windowHours: 24,
  generatedAt: "2026-12-16T06:00:00.000Z",
};
const latestOffers = vi.fn(async (): Promise<OffersLeadLatest> => LATEST_OFFERS_SAMPLE);
let now = Date.now();
let store = createMemoryOffersLeadStore(() => now);
let quotas = memoryQuotaQuery();
let server: Server, base: string;

const ID = "29464dc7-75cd-454b-960d-f35fc04ab158";
const OTHER_ID = "39464dc7-75cd-454b-960d-f35fc04ab158";

async function call(path: string, { user, ip, method = "GET", body }: { user?: string; ip?: string; method?: string; body?: unknown } = {}) {
  return fetch(`${base}${path}`, {
    method,
    headers: {
      ...(user ? { "x-test-user": user } : {}), ...(ip ? { "x-test-ip": ip } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
const submit = (id = ID, { user, ip, search = SEARCH }: { user?: string; ip?: string; search?: unknown } = {}) =>
  call("/api/public/offers-lead/result", { method: "POST", user, ip, body: { id, search, profile: PROFILE } });

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  registerOffersLeadRoutes(app, {
    get store() { return store; },
    query: (sql: string, parameters: any[]) => quotas(sql, parameters),
    searchProfiles: (first, last) => searchProfiles(first, last),
    readProfile: id => readProfile(id),
    findOffers: search => findOffers(search),
    latestOffers: () => latestOffers(),
    userId: req => (req.headers["x-test-user"] as string | undefined) ?? null,
    ready: async () => {},
    clientKey: req => (req.headers["x-test-ip"] as string | undefined) ?? "127.0.0.1",
  } as any);
  app.get("/offres-emploi-parcours/resultat/:id", (_req, res) => res.send("page"));
  server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});
beforeEach(() => {
  now = Date.now();
  store = createMemoryOffersLeadStore(() => now);
  quotas = memoryQuotaQuery();
  searchProfiles.mockClear(); readProfile.mockClear(); findOffers.mockClear(); latestOffers.mockClear();
  latestOffers.mockImplementation(async () => LATEST_OFFERS_SAMPLE);
});
afterAll(async () => { if (server) await new Promise<void>(resolve => server.close(() => resolve())); });

describe("recherche et lecture du profil LinkedIn", () => {
  it("retrouve les profils par prénom et nom, sans mise en cache", async () => {
    const response = await call("/api/public/offers-lead/search", { method: "POST", body: { firstName: " Camille ", lastName: "Martin" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ profiles: PROFILES });
    expect(searchProfiles).toHaveBeenCalledWith("Camille", "Martin");
  });

  it("refuse une recherche sans nom, sans appeler le fournisseur", async () => {
    expect((await call("/api/public/offers-lead/search", { method: "POST", body: { firstName: "Camille" } })).status).toBe(400);
    expect(searchProfiles).not.toHaveBeenCalled();
  });

  it("lit un profil à partir de son lien, et refuse une adresse qui n'est pas un profil LinkedIn", async () => {
    const read = await call("/api/public/offers-lead/profile", { method: "POST", body: { profile: "https://www.linkedin.com/in/camille-martin/" } });
    expect(read.status).toBe(200);
    expect(await read.json()).toEqual(PROFILE);
    expect(readProfile).toHaveBeenCalledWith("camille-martin");
    expect((await call("/api/public/offers-lead/profile", { method: "POST", body: { profile: "https://exemple.com/in/x" } })).status).toBe(400);
    expect(readProfile).toHaveBeenCalledTimes(1);
  });

  it("refuse au-delà du quota horaire par adresse, sans appeler le fournisseur", async () => {
    process.env.OFFERS_LEAD_SEARCH_IP_HOUR_LIMIT = "2";
    try {
      const send = () => call("/api/public/offers-lead/search", { method: "POST", ip: "10.0.0.9", body: { firstName: "Camille", lastName: "Martin" } });
      expect((await send()).status).toBe(200);
      expect((await send()).status).toBe(200);
      const refused = await send();
      expect(refused.status).toBe(429);
      expect((await refused.json()).reason).toBe("ip_hour");
      expect(searchProfiles).toHaveBeenCalledTimes(2);
    } finally { delete process.env.OFFERS_LEAD_SEARCH_IP_HOUR_LIMIT; }
  });

  it("applique le plafond global du jour à la lecture de profil", async () => {
    process.env.OFFERS_LEAD_PROFILE_GLOBAL_DAY_LIMIT = "1";
    try {
      expect((await call("/api/public/offers-lead/profile", { method: "POST", ip: "10.0.1.1", body: { profile: "camille-martin" } })).status).toBe(200);
      const refused = await call("/api/public/offers-lead/profile", { method: "POST", ip: "10.0.1.2", body: { profile: "camille-martin" } });
      expect(refused.status).toBe(429);
      expect((await refused.json()).reason).toBe("global_day");
    } finally { delete process.env.OFFERS_LEAD_PROFILE_GLOBAL_DAY_LIMIT; }
  });

  it("répond 503 quand HarvestAPI échoue", async () => {
    searchProfiles.mockRejectedValueOnce(new Error("upstream"));
    const search = await call("/api/public/offers-lead/search", { method: "POST", ip: "10.0.2.1", body: { firstName: "Camille", lastName: "Martin" } });
    expect(search.status).toBe(503);
    expect((await search.json()).error).toContain("Par lien");
    readProfile.mockRejectedValueOnce(new Error("upstream"));
    const profile = await call("/api/public/offers-lead/profile", { method: "POST", ip: "10.0.2.1", body: { profile: "camille-martin" } });
    expect(profile.status).toBe(503);
    expect((await profile.json()).error).toContain("lecture de votre profil");
  });
});

describe("résultats sans compte", () => {
  it("n'envoie que les premières offres et des emplacements vides pour les suivantes", async () => {
    const response = await submit();
    expect(response.status).toBe(201);
    const body = await response.json();
    const full = offersFromJobs(JOBS, 300);
    expect(body.unlocked).toBe(false);
    expect(body.counts).toEqual(full.counts);
    expect(body.search).toEqual(SEARCH);
    expect(body.offers).toEqual(full.offers.slice(0, OFFERS_LEAD_VISIBLE));
    expect(body.locked).toHaveLength(3);
    expect(body.locked.every((item: any) => Object.keys(item).sort().join() === "id,score")).toBe(true);
    expect(body.hidden).toBe(full.counts.total - OFFERS_LEAD_VISIBLE);
    // Aucune offre verrouillée ne quitte le serveur : ni titre, ni entreprise, ni lien, ni identifiant.
    const raw = JSON.stringify(body);
    for (const offer of full.offers.slice(OFFERS_LEAD_VISIBLE)) {
      expect(raw).not.toContain(offer.title);
      expect(raw).not.toContain(offer.company);
      expect(raw).not.toContain(offer.id);
      expect(raw).not.toContain(offer.url);
    }
    // Le profil LinkedIn reste côté serveur.
    expect(raw).not.toContain("Lengow");
    expect(findOffers).toHaveBeenCalledWith(SEARCH);
  });

  it("garde l'aperçu en relecture anonyme ou par un autre compte, sans relancer la recherche", async () => {
    await submit();
    for (const user of [undefined, "intrus"]) {
      const response = await call(`/api/public/offers-lead/${ID}`, { user });
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      const body = await response.json();
      expect(body.unlocked).toBe(false);
      expect(body.offers).toHaveLength(OFFERS_LEAD_VISIBLE);
    }
    // La page de chargement rouverte renvoie le même résultat sans nouvelle recherche.
    expect((await submit()).status).toBe(201);
    expect(findOffers).toHaveBeenCalledTimes(1);
  });

  it("rattache le résultat au compte et ouvre toute la liste", async () => {
    await submit();
    expect((await call(`/api/offers-lead/${ID}/claim`, { method: "POST" })).status).toBe(401);
    const claimed = await call(`/api/offers-lead/${ID}/claim`, { method: "POST", user: "membre" });
    expect(claimed.status).toBe(200);
    const body = await claimed.json();
    expect(body.unlocked).toBe(true);
    expect(body.expiresAt).toBeNull();
    expect(body.offers).toEqual(offersFromJobs(JOBS, 300).offers);
    expect(body.locked).toEqual([]);
    // Relecture par le propriétaire : complète.
    const again = await (await call(`/api/public/offers-lead/${ID}`, { user: "membre" })).json();
    expect(again.offers).toHaveLength(body.offers.length);
    // Une fois rattaché, il n'est plus visible ni rattachable par quelqu'un d'autre.
    expect((await call(`/api/public/offers-lead/${ID}`)).status).toBe(404);
    expect((await call(`/api/public/offers-lead/${ID}`, { user: "intrus" })).status).toBe(404);
    expect((await call(`/api/offers-lead/${ID}/claim`, { method: "POST", user: "intrus" })).status).toBe(404);
  });

  it("ouvre tout de suite la liste complète d'une personne connectée", async () => {
    const body = await (await submit(OTHER_ID, { user: "membre" })).json();
    expect(body.unlocked).toBe(true);
    expect(body.offers.length).toBeGreaterThan(OFFERS_LEAD_VISIBLE);
  });

  it("expire après 7 jours sans compte, mais reste ouvert une fois rattaché", async () => {
    await submit();
    await submit(OTHER_ID);
    expect((await call(`/api/offers-lead/${OTHER_ID}/claim`, { method: "POST", user: "membre" })).status).toBe(200);
    now += OFFERS_LEAD_TTL_MS + 1000;
    expect((await call(`/api/public/offers-lead/${ID}`)).status).toBe(404);
    expect((await call(`/api/offers-lead/${ID}/claim`, { method: "POST", user: "membre" })).status).toBe(404);
    expect((await call(`/api/public/offers-lead/${OTHER_ID}`, { user: "membre" })).status).toBe(200);
  });

  it("refuse une recherche incomplète, un identifiant invalide ou réutilisé pour une autre recherche", async () => {
    expect((await submit("pas-un-uuid")).status).toBe(400);
    expect((await submit(ID, { search: { role: "Comptable", city: "", distance: 30 } })).status).toBe(400);
    expect((await submit(ID, { search: { role: "Comptable", city: "Lyon", distance: 25 } })).status).toBe(400);
    expect(findOffers).not.toHaveBeenCalled();
    expect((await submit(ID)).status).toBe(201);
    expect((await submit(ID, { search: { ...SEARCH, city: "Lyon" } })).status).toBe(409);
    expect((await call("/api/public/offers-lead/pas-un-uuid")).status).toBe(404);
  });

  it("explique une ville introuvable (422) et une recherche d'offres indisponible (503)", async () => {
    findOffers.mockRejectedValueOnce(new OffersLeadInputError("Nous ne retrouvons pas cette ville."));
    const unknown = await submit(ID, { ip: "10.0.3.1" });
    expect(unknown.status).toBe(422);
    expect((await unknown.json()).error).toContain("ville");
    findOffers.mockRejectedValueOnce(Object.assign(new Error("throttled"), { code: "SEARCH_THROTTLED" }));
    expect((await submit(ID, { ip: "10.0.3.1" })).status).toBe(503);
    expect((await call(`/api/public/offers-lead/${ID}`)).status).toBe(404);
  });

  it("refuse au-delà du quota horaire de résultats par adresse", async () => {
    process.env.OFFERS_LEAD_IP_HOUR_LIMIT = "1";
    try {
      expect((await submit(ID, { ip: "10.0.4.1" })).status).toBe(201);
      const refused = await submit(OTHER_ID, { ip: "10.0.4.1" });
      expect(refused.status).toBe(429);
      expect((await refused.json()).reason).toBe("ip_hour");
      expect(findOffers).toHaveBeenCalledTimes(1);
    } finally { delete process.env.OFFERS_LEAD_IP_HOUR_LIMIT; }
  });

  it("sert les pages du parcours hors index et sans cache", async () => {
    const page = await call(`/offres-emploi-parcours/resultat/${ID}`);
    expect(page.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(page.headers.get("cache-control")).toBe("no-store");
  });
});

describe("classement des offres", () => {
  it("trie par compatibilité, écarte les offres trop éloignées du poste et compte les très compatibles", () => {
    const weak = { ...JOBS[0], id: "weak", matchScore: OFFERS_LEAD_MIN_SCORE - 1 };
    const { offers, counts } = offersFromJobs([JOBS[3], weak, JOBS[0], JOBS[1]], 300);
    expect(offers.map(offer => offer.score)).toEqual([98, 92, 80]);
    expect(counts).toEqual({ total: 3, veryCompatible: 3, capped: false });
    expect(counts.veryCompatible).toBe(offers.filter(offer => offer.score >= OFFERS_LEAD_VERY_COMPATIBLE).length);
    expect(offers[0]).toMatchObject({ url: `/emploi/o/${JOBS[0].id}`, contract: "CDD · 6 mois", contracts: ["cdd"], remoteFriendly: true, city: "Nantes" });
    expect(offersFromJobs(JOBS.slice(0, 4), 4).counts.capped).toBe(true);
  });

  it("reformule la raison du moteur", () => {
    expect(offerWhy("Ce poste correspond à votre recherche : titre exact, localisation correspondante")).toBe("Titre exact, localisation correspondante.");
    expect(offerWhy("Correspondance générale avec votre recherche")).toBe("");
  });

  it("déduit le poste et la ville du profil LinkedIn", () => {
    const summary = offersProfileSummary({
      firstName: "Camille", lastName: "Martin", headline: "Marketing B2B",
      location: { linkedinText: "Nantes, Pays de la Loire, France" },
      experience: [{ position: "Ancienne", companyName: "A" }, { position: "Responsable marketing", companyName: "Lengow", isCurrent: true }],
      profilePicture: { url: "https://media.licdn.com/x.jpg" },
    }, "camille-martin");
    expect(summary).toEqual({ ...PROFILE, photo: "https://media.licdn.com/x.jpg", experiences: 2 });
  });
});

describe("fil des dernières offres (/api/public/offers-lead/latest)", () => {
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  it("renvoie la forme attendue, sans champ superflu, avec un en-tête de cache public", async () => {
    const response = await call("/api/public/offers-lead/latest");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=60");
    const body = await response.json();
    expect(body).toEqual(LATEST_OFFERS_SAMPLE);
    expect(Object.keys(body).sort()).toEqual(["addedCount", "generatedAt", "offers", "windowHours"]);
    for (const offer of body.offers) {
      expect(Object.keys(offer).sort()).toEqual(["addedAt", "city", "company", "id", "title"]);
    }
  });

  it("met en cache le fil en mémoire, puis le rafraîchit une fois la fenêtre dépassée", async () => {
    try {
      latestOffers.mockClear();
      process.env.OFFERS_LEAD_LATEST_CACHE_MS = "1";
      await sleep(15); // une éventuelle entrée laissée par un test précédent devient périmée
      expect((await call("/api/public/offers-lead/latest")).status).toBe(200); // 1er appel : cache vide, vrai appel
      process.env.OFFERS_LEAD_LATEST_CACHE_MS = "5000"; // fenêtre large : le second appel doit partager le cache
      expect((await call("/api/public/offers-lead/latest")).status).toBe(200);
      expect(latestOffers).toHaveBeenCalledTimes(1);
      process.env.OFFERS_LEAD_LATEST_CACHE_MS = "1";
      await sleep(15); // la fenêtre (1 ms) est maintenant dépassée
      expect((await call("/api/public/offers-lead/latest")).status).toBe(200);
      expect(latestOffers).toHaveBeenCalledTimes(2);
    } finally { delete process.env.OFFERS_LEAD_LATEST_CACHE_MS; }
  });

  it("répond 503 si le fil est indisponible, sans jamais mettre l'échec en cache", async () => {
    try {
      process.env.OFFERS_LEAD_LATEST_CACHE_MS = "1";
      await sleep(15); // périme une éventuelle entrée réussie laissée par le test précédent
      latestOffers.mockRejectedValueOnce(new Error("pool indisponible"));
      const failed = await call("/api/public/offers-lead/latest");
      expect(failed.status).toBe(503);
      expect(failed.headers.get("cache-control")).not.toBe("public, max-age=60");
      expect(await failed.json()).toEqual({ error: expect.any(String) });
      // L'échec n'est pas mis en cache : l'appel suivant retente aussitôt, et le fournisseur est de nouveau résolu.
      const recovered = await call("/api/public/offers-lead/latest");
      expect(recovered.status).toBe(200);
      expect(await recovered.json()).toEqual(LATEST_OFFERS_SAMPLE);
    } finally { delete process.env.OFFERS_LEAD_LATEST_CACHE_MS; }
  });
});
