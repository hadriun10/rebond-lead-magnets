/**
 * Lead magnet « Quelles offres d'emploi correspondent à votre parcours ? » (/offres-emploi-parcours).
 *
 * Partagé entre le serveur et le client : chemins, formats échangés et aperçu public.
 * Le serveur calcule la liste complète des offres ; sans compte rattaché, il n'envoie que
 * l'aperçu (`offersLeadView(…, false)`) : les offres verrouillées sont remplacées par des
 * emplacements sans titre, sans entreprise ni lien, AVANT de quitter le serveur.
 */

export const OFFERS_LEAD_PATH = "/offres-emploi-parcours";
export const OFFERS_LEAD_LOADING_PATH = "/offres-emploi-parcours/chargement";
export const OFFERS_LEAD_RESULT_ROUTE = "/offres-emploi-parcours/resultat/:id";
export const offersResultPath = (id: string) => `${OFFERS_LEAD_PATH}/resultat/${encodeURIComponent(id)}`;

export const OFFERS_LEAD_DISTANCES = [10, 20, 30, 50] as const;
export type OffersLeadDistance = typeof OFFERS_LEAD_DISTANCES[number];

/** Offres lisibles sans compte, puis emplacements floutés derrière l'inscription. */
export const OFFERS_LEAD_VISIBLE = 3;
export const OFFERS_LEAD_LOCKED_PREVIEW = 3;
/** Score du moteur de recherche Rebond (0 à 100) à partir duquel une offre est « très compatible ». */
export const OFFERS_LEAD_VERY_COMPATIBLE = 80;
/** En dessous, l'offre ne correspond pas assez au poste recherché pour être comptée. */
export const OFFERS_LEAD_MIN_SCORE = 40;
/** Offres gardées dans un résultat (les mieux classées). */
export const OFFERS_LEAD_STORED_MAX = 100;

export type OffersLeadSearch = { role: string; city: string; distance: OffersLeadDistance };

/** Résumé du profil LinkedIn lu à l'étape 1 (rien d'autre n'est gardé). */
export type OffersLeadProfile = {
  publicIdentifier: string | null;
  firstName: string;
  lastName: string;
  headline: string;
  position: string;
  company: string;
  city: string;
  experiences: number;
  photo: string | null;
};

export type OffersLeadOffer = {
  id: string;
  title: string;
  company: string;
  city: string;
  /** Date de publication (ISO), sinon date de collecte. */
  postedAt: string | null;
  source: string;
  score: number;
  /** Page de l'offre sur Rebond. */
  url: string;
  contract: string | null;
  /** Familles de contrat reconnues (cdi, cdd, freelance, alternance…), pour le filtre. */
  contracts: string[];
  salary: string | null;
  remote: string | null;
  remoteFriendly: boolean;
  why: string;
};

/** Offre verrouillée : seulement de quoi dessiner la carte floutée, jamais l'offre elle-même. */
export type OffersLeadLockedOffer = { id: string; score: number };

/** Offre du fil « en direct » de la landing (GET /api/public/offers-lead/latest). */
export type OffersLeadLatestOffer = {
  id: string;
  title: string;
  company: string;
  /** Vide si l'offre n'a pas de lieu affichable. */
  city: string;
  /** Date d'ajout au pool (première collecte, `scraped_at`), ISO. */
  addedAt: string;
};

/**
 * Fil « en direct » de la landing : les offres ACTIVES les plus récemment ajoutées au pool
 * (les plus récentes d'abord), et le nombre ajouté sur `windowHours` heures. Tout est réel.
 */
export type OffersLeadLatest = {
  offers: OffersLeadLatestOffer[];
  addedCount: number;
  windowHours: number;
  generatedAt: string;
};

export type OffersLeadCounts = {
  /** Offres en ligne qui correspondent au poste, dans le rayon choisi. */
  total: number;
  veryCompatible: number;
  /** Vrai quand la recherche a atteint son plafond : il y en a au moins `total`. */
  capped: boolean;
};

export type OffersLeadResult = {
  id: string;
  createdAt: string;
  expiresAt: string | null;
  unlocked: boolean;
  search: OffersLeadSearch;
  counts: OffersLeadCounts;
  offers: OffersLeadOffer[];
  locked: OffersLeadLockedOffer[];
  /** Offres qui restent derrière l'inscription. */
  hidden: number;
};

const text = (value: unknown, max: number) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
const record = (value: unknown): Record<string, any> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
const licdnPhoto = (value: unknown) => typeof value === "string" && value.startsWith("https://media.licdn.com/") ? value.slice(0, 1000) : null;

export function isOffersLeadDistance(value: unknown): value is OffersLeadDistance {
  return OFFERS_LEAD_DISTANCES.includes(value as OffersLeadDistance);
}

/** Poste, ville et distance confirmés ; null si l'un manque ou sort des bornes. */
export function parseOffersSearch(value: unknown): OffersLeadSearch | null {
  const raw = record(value);
  const role = text(raw.role, 120);
  const city = text(raw.city, 80);
  const distance = Number(raw.distance);
  return role.length >= 2 && city.length >= 2 && isOffersLeadDistance(distance) ? { role, city, distance } : null;
}

/** Résumé de profil renvoyé par le client : on ne garde que les champs connus, bornés. */
export function parseOffersProfile(value: unknown): OffersLeadProfile | null {
  if (value === undefined || value === null) return null;
  const raw = record(value);
  const experiences = Number(raw.experiences);
  const profile: OffersLeadProfile = {
    publicIdentifier: /^[\p{L}\p{N}_-]{2,100}$/u.test(text(raw.publicIdentifier, 100)) ? text(raw.publicIdentifier, 100) : null,
    firstName: text(raw.firstName, 60),
    lastName: text(raw.lastName, 60),
    headline: text(raw.headline, 220),
    position: text(raw.position, 120),
    company: text(raw.company, 120),
    city: text(raw.city, 80),
    experiences: Number.isInteger(experiences) && experiences > 0 ? Math.min(experiences, 200) : 0,
    photo: licdnPhoto(raw.photo),
  };
  return profile.firstName || profile.lastName || profile.position || profile.headline ? profile : null;
}

/** Profil HarvestAPI → ce dont l'étape « Confirmer » a besoin (poste et ville déduits). */
export function offersProfileSummary(element: unknown, publicIdentifier: string | null = null): OffersLeadProfile {
  const raw = record(element);
  const experiences = (Array.isArray(raw.experience) ? raw.experience : []).map(record)
    .filter(item => text(item.position, 160) || text(item.companyName, 120));
  // HarvestAPI liste les expériences de la plus récente à la plus ancienne ; on préfère celle marquée en cours.
  const current = experiences.find(item => item.isCurrent === true || item.current === true) ?? experiences[0] ?? {};
  const location = record(raw.location);
  const city = text(record(location.parsed).city, 80)
    || text(location.linkedinText ?? raw.location, 200).split(",")[0].trim().slice(0, 80);
  const headline = text(raw.headline, 220);
  return {
    publicIdentifier,
    firstName: text(raw.firstName, 60),
    lastName: text(raw.lastName, 60),
    headline,
    position: text(current.position, 120) || headline.slice(0, 120),
    company: text(current.companyName, 120),
    city,
    experiences: experiences.length,
    photo: licdnPhoto(record(raw.profilePicture).url) ?? licdnPhoto(raw.photo),
  };
}

/** Compteurs d'une liste déjà triée et filtrée (score minimal atteint). */
export function countOffers(offers: Pick<OffersLeadOffer, "score">[], capped: boolean): OffersLeadCounts {
  return {
    total: offers.length,
    veryCompatible: offers.filter(offer => offer.score >= OFFERS_LEAD_VERY_COMPATIBLE).length,
    capped,
  };
}

export type OffersLeadStored = {
  id: string;
  search: OffersLeadSearch;
  offers: OffersLeadOffer[];
  counts: OffersLeadCounts;
  createdAt: Date;
  expiresAt: Date;
  claimedUserId: string | null;
};

/** Liste complète pour le compte propriétaire ; aperçu sans aucune offre verrouillée pour les autres. */
export function offersLeadView(stored: OffersLeadStored, unlocked: boolean): OffersLeadResult {
  const base = {
    id: stored.id,
    createdAt: stored.createdAt.toISOString(),
    expiresAt: stored.claimedUserId ? null : stored.expiresAt.toISOString(),
    unlocked,
    search: stored.search,
    counts: stored.counts,
  };
  if (unlocked) return { ...base, offers: stored.offers, locked: [], hidden: 0 };
  const visible = stored.offers.slice(0, OFFERS_LEAD_VISIBLE);
  const locked = stored.offers.slice(OFFERS_LEAD_VISIBLE, OFFERS_LEAD_VISIBLE + OFFERS_LEAD_LOCKED_PREVIEW)
    .map((offer, index) => ({ id: `verrouillee-${index + 1}`, score: offer.score }));
  return { ...base, offers: visible, locked, hidden: Math.max(0, stored.counts.total - visible.length) };
}
