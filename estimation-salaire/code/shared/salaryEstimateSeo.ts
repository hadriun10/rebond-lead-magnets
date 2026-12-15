/** Textes publics partagés : FAQ visible, HTML pour les robots et JSON-LD restent alignés. */
export const SALARY_ESTIMATE_PATH = "/estimation-salaire";
export const SALARY_ESTIMATE_CANONICAL = "https://rebond.pro/estimation-salaire";
export const SALARY_ESTIMATE_TITLE = "Simulateur de salaire gratuit sur les données Apec 2026 | Rebond";
export const SALARY_ESTIMATE_DESCRIPTION =
  "Simulateur de salaire gratuit : estimez votre salaire à partir de votre CV ou LinkedIn, selon métier, expérience et région, sur les données Apec 2026. En moins d'une minute.";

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
    question: "Ce simulateur de salaire utilise-t-il les données de l'Apec ?",
    answer: "Oui. Pour les métiers cadres, notre grille repose sur l'étude Apec 2026 « Les rémunérations des cadres dans 111 familles de métiers », menée auprès de 19 000 cadres en poste. Rebond n'est pas l'Apec. Nous appliquons ses chiffres publics à votre parcours.",
  },
  {
    question: "Quel est le salaire d'un cadre débutant ?",
    answer: "Il dépend surtout du métier. En région, la plupart des postes cadres débutent entre 33 000 et 45 000 € brut fixe par an, et environ 12 % de plus en Île-de-France. Le simulateur vous donne le chiffre pour votre métier et votre ville.",
  },
  {
    question: "Quelles prétentions salariales annoncer ?",
    answer: "Une fourchette en brut annuel fixe, dont le bas correspond à votre cible. Par exemple « Je vise entre 60 et 65 000 € brut annuel fixe, selon le package. Quelle est la fourchette prévue pour le poste ? ». Votre estimation vous donne votre cible et votre plancher.",
  },
  {
    question: "Comment négocier son salaire en entretien ?",
    answer: "Fixez d'abord votre cible, votre plancher et votre seuil de refus. Annoncez une fourchette en brut annuel fixe. Si on vous demande votre salaire actuel, recentrez sur vos attentes pour ce poste. Demandez toujours l'offre complète par écrit avant de répondre. Notre masterclass « Négocier son salaire » détaille la méthode.",
  },
  {
    question: "Comment demander une augmentation de salaire ?",
    answer: "Arrivez avec le salaire du marché pour votre poste et votre expérience. Si vous êtes en dessous, l'écart chiffré est votre meilleur argument. Le simulateur vous donne ce repère en moins d'une minute.",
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
