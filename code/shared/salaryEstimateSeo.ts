/** Textes publics partagés : FAQ visible, HTML pour les robots et JSON-LD restent alignés. */
export const SALARY_ESTIMATE_PATH = "/estimation-salaire";
export const SALARY_ESTIMATE_CANONICAL = "https://rebond.pro/estimation-salaire";
export const SALARY_ESTIMATE_TITLE = "Estimation de salaire gratuite : combien valez-vous ? | Rebond";
export const SALARY_ESTIMATE_DESCRIPTION =
  "Estimez gratuitement votre salaire à partir de votre CV ou LinkedIn : fourchette brute selon métier, expérience et région, en moins d'une minute.";

export const SALARY_ESTIMATE_FAQS = [
  {
    question: "L'estimation de salaire est-elle gratuite ?",
    answer: "Oui. Déposez votre CV ou collez l'adresse de votre profil LinkedIn : votre estimation s'affiche en moins d'une minute. Un compte Rebond gratuit, créé avec LinkedIn ou votre e-mail, débloque vos chiffres et garde l'estimation dans votre espace.",
  },
  {
    question: "Comment la fourchette est-elle calculée ?",
    answer: "L'IA lit votre parcours : métier, années d'expérience, responsabilités, type d'employeur. Le montant, lui, vient de nos grilles de salaire par métier, niveau d'expérience et région, pas de l'IA. Votre profil vous place ensuite plus ou moins haut dans la fourchette du marché.",
  },
  {
    question: "Le montant est-il brut ou net ?",
    answer: "La fourchette est en salaire fixe brut annuel, hors primes et variable, comme dans une offre d'emploi. Nous indiquons aussi l'équivalent net mensuel approximatif.",
  },
  {
    question: "Le salaire change-t-il selon la ville ?",
    answer: "Oui. À poste égal, les salaires sont environ 12 % plus élevés en Île-de-France et 5 % plus élevés dans les grandes métropoles régionales. L'estimation tient compte de votre localisation.",
  },
  {
    question: "Comment négocier avec cette estimation ?",
    answer: "Annoncez une prétention dans le haut de votre fourchette personnelle et appuyez-la sur les points forts relevés dans votre parcours. Les leviers proposés vous disent quoi mettre en avant pour viser plus haut.",
  },
  {
    question: "Mon CV est-il conservé ?",
    answer: "Non. Votre CV sert uniquement à calculer l'estimation et n'est pas stocké. Sans compte, l'estimation expire au bout d'une heure. Une fois rattachée à votre compte, elle reste dans votre profil.",
  },
] as const;

export const SALARY_ESTIMATE_FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: SALARY_ESTIMATE_FAQS.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

export const SALARY_ESTIMATE_WEB_APPLICATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Estimation de salaire gratuite Rebond",
  url: SALARY_ESTIMATE_CANONICAL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "fr",
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};
