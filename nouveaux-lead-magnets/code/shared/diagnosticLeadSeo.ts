/** Textes publics du diagnostic de recherche d'emploi : FAQ visible, HTML pour les robots et JSON-LD restent alignés. */
export const DIAGNOSTIC_LEAD_PATH = "/diagnostic-recherche-emploi";
export const DIAGNOSTIC_LEAD_CANONICAL = "https://rebond.pro/diagnostic-recherche-emploi";
export const DIAGNOSTIC_LEAD_TITLE = "Diagnostic de recherche d'emploi gratuit et plan sur 60 jours | Rebond";
export const DIAGNOSTIC_LEAD_DESCRIPTION =
  "Répondez à 15 questions sur votre recherche d'emploi. Le diagnostic repère l'étape qui bloque, estime le temps jusqu'à votre première offre et vous donne un plan semaine après semaine.";
export const DIAGNOSTIC_LEAD_H1 = "Diagnostic de votre recherche d'emploi : votre plan sur mesure pour décrocher votre prochain poste d'ici 60 jours";
export const DIAGNOSTIC_LEAD_SUB = "Trouvez ce qui bloque votre recherche, et comment le débloquer semaine après semaine.";

/** FAQ de la maquette ; la question sur le profil en ligne laisse place à la durée. */
export const DIAGNOSTIC_LEAD_FAQS = [
  {
    question: "Pourquoi 60 jours ?",
    answer: "Deux mois suffisent pour voir l'effet de vos actions. Le diagnostic estime aussi votre propre délai jusqu'à la première offre.",
  },
  {
    question: "Combien de temps faut-il ?",
    answer: "5 minutes pour 15 questions. Votre plan s'affiche dès la dernière question.",
  },
  {
    question: "Le diagnostic est-il gratuit ?",
    answer: "Oui. Vous voyez votre blocage et votre plan dès la dernière question.",
  },
] as const;

export const DIAGNOSTIC_LEAD_FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: DIAGNOSTIC_LEAD_FAQS.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

export const DIAGNOSTIC_LEAD_WEB_APPLICATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Diagnostic de recherche d'emploi gratuit Rebond",
  url: DIAGNOSTIC_LEAD_CANONICAL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "fr",
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};
