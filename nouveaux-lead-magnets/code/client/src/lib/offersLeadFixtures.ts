/**
 * Données d'illustration de la landing « Offres pour ma carrière ». Aucune n'est une vraie offre.
 *
 * - EXAMPLE_* : la maquette réduite de la section « Exemple de résultats » (OffersLeadReportPreview),
 *   présentée à l'écran comme un exemple.
 * - LIVE_TOTAL_FALLBACK : repli du compteur « offres en ligne » si GET /api/public/job-pool-stats
 *   échoue. Le fil des dernières offres ajoutées, sous ce compteur, vient du serveur (GET
 *   /api/public/offers-lead/latest, composant LiveOffers de OffersLeadLanding.tsx) : il n'y a plus
 *   de données inventées ici.
 *
 * Les vraies offres d'une personne viennent du serveur (POST /api/public/offers-lead/result,
 * client dans offersLeadApi.ts).
 */

export type ExampleOffer = {
  id: string;
  title: string;
  company: string;
  city: string;
  published: string;
  score: number;
  contract: string;
  salary?: string;
  remote?: string;
  why?: string;
};

export const EXAMPLE_TARGET_ROLE = "Responsable marketing B2B";
export const EXAMPLE_CITY = "Nantes";
export const EXAMPLE_TOTAL = 138;
export const EXAMPLE_VERY_COMPATIBLE = 23;

/** Les offres lisibles de l'exemple, puis celles qu'il montre floutées. */
export const EXAMPLE_OFFERS: ExampleOffer[] = [
  { id: "lengow-marketing-b2b", title: "Responsable marketing B2B", company: "Lengow", city: "Nantes", published: "publiée il y a 2 jours", score: 91, contract: "CDI", salary: "50 – 58 k€", remote: "Hybride", why: "Titre exact, localisation correspondante, CDI." },
  { id: "iadvize-head-growth", title: "Head of growth", company: "iAdvize", city: "Nantes", published: "publiée hier", score: 86, contract: "CDI", salary: "55 – 65 k€", remote: "Télétravail 2 j", why: "Métier équivalent, localisation correspondante." },
];
export const EXAMPLE_LOCKED: ExampleOffer[] = [
  { id: "akeneo-marketing-manager", title: "Marketing manager", company: "Akeneo", city: "Nantes", published: "", score: 82, contract: "CDI", salary: "48 – 55 k€" },
  { id: "lucca-acquisition", title: "Responsable acquisition", company: "Lucca", city: "Nantes", published: "", score: 80, contract: "CDI", salary: "50 k€" },
];

/**
 * Compteur de la landing. Le vrai chiffre vient de GET /api/public/job-pool-stats ;
 * cette valeur (relevée le 15/12/2026) ne sert que si la requête échoue.
 */
export const LIVE_TOTAL_FALLBACK = 570_853;
