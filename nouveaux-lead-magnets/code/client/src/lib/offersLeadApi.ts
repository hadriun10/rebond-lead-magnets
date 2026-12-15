import { apiRequest } from "@/lib/queryClient";
import {
  offersResultPath,
  parseOffersProfile,
  parseOffersSearch,
  type OffersLeadOffer,
  type OffersLeadProfile,
  type OffersLeadResult,
  type OffersLeadSearch,
} from "@shared/offersLead";

/**
 * Lead magnet « Offres pour ma carrière » côté navigateur : appels aux routes
 * /api/public/offers-lead/* et petites mémoires de session (recherche confirmée,
 * passage par la page de chargement, déblocage en attente pendant l'inscription).
 */

/** Profil proposé par la recherche par nom (format de searchProfiles, côté serveur). */
export type OffersLeadFound = { publicIdentifier: string; name: string; position: string; location: string; photo: string | null };

/** Erreur d'une route publique, avec un message déjà rédigé pour la personne. */
export class OffersLeadRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "OffersLeadRequestError";
  }
}

const SEARCH_FAILED = "La recherche n’a pas abouti. Collez l’adresse de votre profil, onglet « Par lien ».";
const PROFILE_FAILED = "La lecture de votre profil n’a pas abouti. Réessayez dans quelques instants.";
const RESULT_FAILED = "La recherche de vos offres n’a pas abouti. Réessayez dans un instant.";

async function request(path: string, init: RequestInit, fallback: string): Promise<any> {
  let response: Response;
  try {
    response = await fetch(path, { credentials: "include", ...init });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new OffersLeadRequestError(fallback, 0);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new OffersLeadRequestError(typeof payload?.error === "string" && payload.error ? payload.error : fallback, response.status);
  }
  return payload;
}
const post = (path: string, body: unknown, fallback: string, signal?: AbortSignal) =>
  request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }, fallback);

const str = (value: unknown) => typeof value === "string" ? value.trim() : "";
const licdnPhoto = (value: unknown) => typeof value === "string" && value.startsWith("https://media.licdn.com/") ? value : null;

/** Profils LinkedIn publics qui portent ce prénom et ce nom (10 au plus). */
export async function searchOffersProfiles(firstName: string, lastName: string): Promise<OffersLeadFound[]> {
  const payload = await post("/api/public/offers-lead/search", { firstName, lastName }, SEARCH_FAILED);
  const profiles: unknown[] = Array.isArray(payload?.profiles) ? payload.profiles : [];
  return profiles.flatMap((raw: any) => {
    const publicIdentifier = str(raw?.publicIdentifier);
    return publicIdentifier
      ? [{ publicIdentifier, name: str(raw.name), position: str(raw.position), location: str(raw.location), photo: licdnPhoto(raw.photo) }]
      : [];
  });
}

/** Lit le profil choisi (identifiant public ou adresse linkedin.com/in/…). */
export async function readOffersProfile(profile: string, signal?: AbortSignal): Promise<OffersLeadProfile> {
  const payload = await post("/api/public/offers-lead/profile", { profile }, PROFILE_FAILED, signal);
  return parseOffersProfile(payload) ?? {
    publicIdentifier: null, firstName: "", lastName: "", headline: "", position: "", company: "", city: "", experiences: 0, photo: null,
  };
}

export function newOffersLeadId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** L'identifiant est choisi avant l'envoi : un rechargement ou un nouvel essai ne relance pas la recherche. */
export function submitOffersResult(id: string, search: OffersLeadSearch, profile: OffersLeadProfile | null, signal?: AbortSignal): Promise<OffersLeadResult> {
  return post("/api/public/offers-lead/result", { id, search, profile }, RESULT_FAILED, signal);
}

export function fetchOffersResult(id: string, signal?: AbortSignal): Promise<OffersLeadResult> {
  return request(`/api/public/offers-lead/${encodeURIComponent(id)}`, { cache: "no-store", signal }, "Impossible d’ouvrir vos offres pour le moment.");
}

export async function claimOffersResult(id: string): Promise<OffersLeadResult> {
  const response = await apiRequest(`/api/offers-lead/${encodeURIComponent(id)}/claim`, { method: "POST" });
  return response.json();
}

/** Inscription par LinkedIn qui ramène sur la page de résultats (même parcours OAuth que l'estimation de salaire). */
export function offersLinkedinSignupUrl(id: string): string {
  const path = offersResultPath(id);
  return `/api/auth/linkedin?${new URLSearchParams({ returnTo: path, signupPath: path }).toString()}`;
}

// ---------------------------------------------------------------------------------------------
// Filtres de la page de résultats (sur les offres déjà reçues)
// ---------------------------------------------------------------------------------------------

export const CONTRACTS = ["CDI", "CDD", "Freelance", "Alternance", "Tous contrats"] as const;
export type Contract = typeof CONTRACTS[number];
/** « Possible » garde toutes les offres, « Exigé » ne garde que le télétravail, « Sur site » l'exclut. */
export const REMOTE_OPTIONS = ["Possible", "Exigé", "Sur site"] as const;
export type RemoteOption = typeof REMOTE_OPTIONS[number];
const CONTRACT_GROUP: Record<Exclude<Contract, "Tous contrats">, string> = { CDI: "cdi", CDD: "cdd", Freelance: "freelance", Alternance: "alternance" };

export function filterOffers(offers: OffersLeadOffer[], contract: Contract, remote: RemoteOption): OffersLeadOffer[] {
  return offers.filter((offer) =>
    (contract === "Tous contrats" || offer.contracts.includes(CONTRACT_GROUP[contract]))
    && (remote === "Possible" || (remote === "Exigé" ? offer.remoteFriendly : !offer.remoteFriendly)));
}

// ---------------------------------------------------------------------------------------------
// Mémoires de session
// ---------------------------------------------------------------------------------------------

const SEARCH_KEY = "offersLeadSearch";
const LOADING_KEY = "offersLeadLoading";
const PENDING_CLAIM_KEY = "offersLeadPendingClaim";

/** Recherche confirmée à l'étape 2, avec le profil lu : la page de résultats peut la relancer. */
export type OffersLeadDraft = { search: OffersLeadSearch; profile: OffersLeadProfile | null };

export function saveOffersDraft(draft: OffersLeadDraft): void {
  try { sessionStorage.setItem(SEARCH_KEY, JSON.stringify(draft)); } catch { /* stockage facultatif */ }
}

export function readOffersDraft(): OffersLeadDraft | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SEARCH_KEY) || "null");
    const search = parseOffersSearch(raw?.search);
    return search ? { search, profile: parseOffersProfile(raw?.profile) } : null;
  } catch {
    return null;
  }
}

/**
 * Ouvre le passage par la page de chargement, avec l'identifiant du futur résultat. Sans cette
 * marque (accès direct, onglet rouvert), la page de chargement renvoie vers la landing.
 * Renvoie false si le stockage est indisponible.
 */
export function startOffersLoading(id: string): boolean {
  try { sessionStorage.setItem(LOADING_KEY, JSON.stringify({ startedAt: Date.now(), id })); return true; } catch { return false; }
}

export function readOffersLoading(): { startedAt: number; id: string } | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(LOADING_KEY) || "null");
    return typeof raw?.startedAt === "number" && raw.startedAt > 0 && typeof raw.id === "string" && raw.id ? { startedAt: raw.startedAt, id: raw.id } : null;
  } catch {
    return null;
  }
}

export function clearOffersLoading(): void {
  try { sessionStorage.removeItem(LOADING_KEY); } catch { /* stockage facultatif */ }
}

export function setPendingOffersClaim(id: string): void {
  try { sessionStorage.setItem(PENDING_CLAIM_KEY, id); } catch { /* stockage facultatif */ }
}
export function getPendingOffersClaim(): string {
  try { return sessionStorage.getItem(PENDING_CLAIM_KEY) || ""; } catch { return ""; }
}
export function clearPendingOffersClaim(): void {
  try { sessionStorage.removeItem(PENDING_CLAIM_KEY); } catch { /* stockage facultatif */ }
}

