import { publicJobSearchService, type ExtractedCriteria } from "./publicJobSearchService";
import { cityRadiusCriteria, resolveGeographicCriteria } from "./jobGeographicCriteria";
import { configuredLimit } from "../lib/publicLeadLimits";
import { offersFromJobs } from "../lib/offersLeadRanking";
import { OffersLeadInputError } from "../routes/offersLeadRoutes";
import type { OffersLeadSearch } from "../../shared/offersLead";

/**
 * Offres du lead magnet « Offres pour ma carrière » : la recherche publique de Rebond, celle d'/emploi
 * (`publicJobSearchService.searchJobs` sur `global_job_pool`), avec le poste confirmé comme intitulé
 * et un rayon autour de la ville (coordonnées des lieux d'offre, `job_pool_locations`).
 *
 * Recherche lexicale seule (`skipVector`) : aucun appel d'embedding OpenAI, score déterministe.
 * La recherche vectorielle d'/emploi (embeddings des offres) existe mais n'est pas activée ici.
 */
export async function findOffersForLead(search: OffersLeadSearch) {
  // Commune connue : rayon en km autour de son centre. Sinon un département ou une région
  // nommés (« Bretagne ») restent acceptés, sans rayon. Une ville homonyme sans précision échoue.
  const geography = cityRadiusCriteria(search.city, search.distance) ?? resolveGeographicCriteria(search.city);
  if (!geography) {
    throw new OffersLeadInputError("Nous ne retrouvons pas cette ville. Indiquez une commune française, par exemple « Nantes » ou « Saint-Denis 93 ».");
  }
  const criteria: ExtractedCriteria = {
    jobTitle: search.role,
    keywords: [],
    location: search.city,
    locationTerms: [search.city],
    geography,
    sector: null,
    contractType: null,
    remote: null,
  };
  const limit = configuredLimit("OFFERS_LEAD_SEARCH_LIMIT", 300);
  const jobs = await publicJobSearchService.searchJobs(criteria, limit, { interactive: true, skipVector: true });
  return offersFromJobs(jobs, limit);
}
