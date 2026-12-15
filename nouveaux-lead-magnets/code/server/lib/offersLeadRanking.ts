import { displayJobContract } from "../../shared/jobDisplayContract";
import { jobLocationLabel, type JobDisplayLocation } from "../../shared/jobDisplayLocation";
import { contractGroups } from "../../shared/jobSearchOptions";
import { readRemoteWork } from "../../shared/remoteWork";
import {
  countOffers,
  OFFERS_LEAD_MIN_SCORE,
  OFFERS_LEAD_STORED_MAX,
  type OffersLeadCounts,
  type OffersLeadOffer,
} from "../../shared/offersLead";

/**
 * Sans base ni moteur : transforme les offres renvoyées par la recherche publique de Rebond
 * (`publicJobSearchService.searchJobs`, la même qu'/emploi) en offres du lead magnet.
 * Le score est celui du moteur (titre, synonymes de métier, séniorité, localisation, contrat,
 * fraîcheur), calcul déterministe sans IA. Tri par score, puis par date de publication.
 */

export type EngineJob = JobDisplayLocation & {
  id: string | number;
  title: string;
  company: string;
  location: string | null;
  source: string;
  salary: string | null;
  contractType: string | null;
  remote: boolean;
  remoteWork?: unknown;
  matchScore: number;
  matchReason: string;
  scrapedAt: Date | string;
  postedAt?: Date | string | null;
};

const iso = (value: unknown): string | null => {
  if (!(typeof value === "string" || value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};

/** « Ce poste correspond à votre recherche : titre exact, localisation… » → « Titre exact, localisation… ». */
export function offerWhy(reason: string): string {
  const detail = reason.replace(/^ce poste correspond à votre recherche\s*:\s*/i, "").trim();
  if (!detail || /^correspondance générale/i.test(detail)) return "";
  return `${detail.charAt(0).toUpperCase()}${detail.slice(1)}.`;
}

function remoteLabel(job: EngineJob): { remote: string | null; remoteFriendly: boolean } {
  const mode = readRemoteWork({ remoteWork: job.remoteWork })?.mode;
  if (mode === "full_remote") return { remote: "Télétravail complet", remoteFriendly: true };
  if (mode === "hybrid") return { remote: "Hybride", remoteFriendly: true };
  if (mode === "onsite") return { remote: null, remoteFriendly: false };
  return job.remote ? { remote: "Télétravail possible", remoteFriendly: true } : { remote: null, remoteFriendly: false };
}

export function offersFromJobs(jobs: EngineJob[], searchLimit: number): { offers: OffersLeadOffer[]; counts: OffersLeadCounts } {
  const seen = new Set<string>();
  const ranked = jobs
    .filter(job => Number.isFinite(job.matchScore) && job.matchScore >= OFFERS_LEAD_MIN_SCORE && job.title?.trim())
    .filter(job => !seen.has(String(job.id)) && seen.add(String(job.id)))
    .map((job): OffersLeadOffer => ({
      id: String(job.id),
      title: job.title.trim().slice(0, 200),
      company: (job.company || "").trim().slice(0, 120),
      city: (jobLocationLabel(job) || "").slice(0, 120),
      postedAt: iso(job.postedAt) ?? iso(job.scrapedAt),
      source: String(job.source || "").slice(0, 60),
      score: Math.max(0, Math.min(100, Math.round(job.matchScore))),
      url: `/emploi/o/${encodeURIComponent(String(job.id))}`,
      contract: displayJobContract(job.contractType),
      contracts: contractGroups(job.contractType),
      salary: job.salary ? String(job.salary).trim().slice(0, 60) || null : null,
      ...remoteLabel(job),
      why: offerWhy(job.matchReason || ""),
    }))
    .sort((a, b) => b.score - a.score || (Date.parse(b.postedAt ?? "") || 0) - (Date.parse(a.postedAt ?? "") || 0));
  return {
    offers: ranked.slice(0, OFFERS_LEAD_STORED_MAX),
    counts: countOffers(ranked, jobs.length >= searchLimit),
  };
}
