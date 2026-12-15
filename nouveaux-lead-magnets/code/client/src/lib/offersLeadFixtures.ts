/**
 * Données d'illustration de la landing « Offres pour ma carrière ». Aucune n'est une vraie offre.
 *
 * - EXAMPLE_* : la maquette réduite de la section « Exemple de résultats » (OffersLeadReportPreview),
 *   présentée à l'écran comme un exemple.
 * - LIVE_FEED : le fil qui défile sous le compteur de la landing. Il est décoratif (intitulés et
 *   entreprises inventés pour l'animation) ; seul le compteur part du vrai nombre d'offres en ligne
 *   (GET /api/public/job-pool-stats).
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
  { id: "lengow-marketing-b2b", title: "Responsable marketing B2B", company: "Lengow", city: "Nantes", published: "publiée il y a 2 jours", score: 91, contract: "CDI", salary: "50 – 58 k€", remote: "Hybride", why: "6 ans en marketing B2B SaaS, management d'une équipe de 3, Hubspot." },
  { id: "iadvize-head-growth", title: "Head of growth", company: "iAdvize", city: "Nantes", published: "publiée hier", score: 86, contract: "CDI", salary: "55 – 65 k€", remote: "Télétravail 2 j", why: "acquisition B2B, pilotage de budget, expérience scale-up." },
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
/** Fil décoratif de la landing : nombre d'offres affichées et compteur « ajoutées ». */
export const LIVE_FEED_SIZE = 3;
export const LIVE_ADDED = 37;
export const LIVE_FEED: ReadonlyArray<readonly [string, string]> = [
  ["Responsable marketing B2B", "Lengow · Nantes"],
  ["Comptable", "Fiducial · Lyon"],
  ["Chef de projet digital", "Groupe SEB · Écully"],
  ["Développeur full stack", "Doctolib · Paris"],
  ["Technicien de maintenance", "Safran · Toulouse"],
  ["Chargée de recrutement", "Adecco · Lille"],
  ["Infirmier", "CHU · Bordeaux"],
  ["Acheteur", "Leroy Merlin · Lille"],
  ["Contrôleur de gestion", "Decathlon · Villeneuve-d'Ascq"],
  ["Commercial terrain", "Orange · Rennes"],
  ["Data analyst", "BlaBlaCar · Paris"],
  ["Responsable logistique", "GEODIS · Lyon"],
];
