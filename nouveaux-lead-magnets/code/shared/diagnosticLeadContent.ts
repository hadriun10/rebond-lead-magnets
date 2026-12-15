/**
 * Lead magnet « Diagnostic de votre recherche d'emploi » : contenus fixes.
 *
 * Tout ce fichier reprend mot pour mot la maquette validée par Hadrien
 * (artefact « lead magnets v6 », section « plan 60 jours ») : coachs, catalogue
 * des modules de masterclass (CMS Rebond), étapes de l'entonnoir et, pour chacun
 * des 7 blocages, titre, sous-titre, actions, modules et encart Rebond.
 * Les textes qui dépendent des réponses (entonnoir, explications) sont des
 * modèles construits dans `diagnosticLead.ts`.
 */

export type CoachKey = "valerie" | "vincent" | "laurent" | "herve" | "natacha" | "christian" | "sabine";

export interface DiagnosticCoach {
  name: string;
  role: string;
  photo: string;
  /** Cadrage de la photo paysage dans un cercle : `object-position`, puis zoom centré sur le visage. */
  position: string;
  zoomOrigin: string;
}

/** Photos du CMS Rebond (même origine que l'application). */
export const DIAGNOSTIC_COACHES: Record<CoachKey, DiagnosticCoach> = {
  valerie: { name: "Valérie", role: "Coach carrière, fondatrice de Rebond", photo: "/public-objects/cms/uxgT2UO.jpeg", position: "17% 50%", zoomOrigin: "50% 36%" },
  vincent: { name: "Vincent", role: "Recruteur, fondateur de Rebond", photo: "/public-objects/cms/Hdlvto4.jpeg", position: "17% 50%", zoomOrigin: "50% 34%" },
  laurent: { name: "Laurent", role: "Coach carrière, chasseur de têtes", photo: "/public-objects/cms/Ir0HDm5.jpeg", position: "3% 50%", zoomOrigin: "50% 39%" },
  herve: { name: "Hervé", role: "Consultant en outplacement", photo: "/public-objects/cms/qZ1EX0l.png", position: "14% 50%", zoomOrigin: "50% 42%" },
  natacha: { name: "Natacha", role: "Certifiée en bilan de compétences", photo: "/public-objects/cms/W4f1VXW.jpeg", position: "19% 50%", zoomOrigin: "50% 37%" },
  christian: { name: "Christian", role: "Psychanalyste et thérapeute", photo: "/public-objects/cms/sGtM5VE.jpeg", position: "70% 50%", zoomOrigin: "50% 42%" },
  sabine: { name: "Sabine", role: "Coach en leadership émotionnel", photo: "/public-objects/cms/Nb1SPv4.jpeg", position: "76% 50%", zoomOrigin: "50% 40%" },
};

export type MasterclassKey = "strategie" | "projet-pro" | "outils" | "generer-opp" | "entretien" | "decouvrir-mon-ikigai" | "motivation" | "rebondir-avec-sabine";

/** Masterclass → coach qui l'anime et titre affiché. */
export const DIAGNOSTIC_MASTERCLASSES: Record<MasterclassKey, { coach: CoachKey; title: string }> = {
  strategie: { coach: "valerie", title: "Bâtir sa stratégie de recherche" },
  "projet-pro": { coach: "valerie", title: "Définir son projet professionnel" },
  outils: { coach: "laurent", title: "Créer ses outils de recherche" },
  "generer-opp": { coach: "herve", title: "Générer des opportunités" },
  entretien: { coach: "vincent", title: "Réussir ses entretiens" },
  "decouvrir-mon-ikigai": { coach: "natacha", title: "Bilan professionnel façon Ikigaï" },
  motivation: { coach: "christian", title: "Trouver la motivation" },
  "rebondir-avec-sabine": { coach: "sabine", title: "Se reconnecter pour avancer" },
};

export interface DiagnosticModule {
  masterclass: MasterclassKey;
  /** Slug du module (classe) dans le CMS. */
  module: string;
  /** Slug de la première page du module. */
  page: string;
  title: string;
  pages: number;
}

/** Catalogue des modules de masterclass, repris du CMS (slugs réels). */
export const DIAGNOSTIC_MODULES = {
  fondamentaux: { masterclass: "strategie", module: "fondamentaux", page: "intro-fondamentaux", title: "Poser les fondamentaux de sa recherche", pages: 8 },
  rythme: { masterclass: "strategie", module: "objectifs", page: "intro-2-objectif", title: "Fixer son objectif et son rythme de recherche", pages: 2 },
  objActions: { masterclass: "strategie", module: "objectifs-actions", page: "intro-objectif-action", title: "Fixer ses objectifs d'actions concrètes", pages: 7 },
  planAction: { masterclass: "strategie", module: "plan", page: "intro-plan", title: "Le plan d'action", pages: 11 },
  piloter: { masterclass: "strategie", module: "piloter_sa_recherche", page: "pourquoi_piloter_sa_recherche", title: "Piloter sa recherche", pages: 5 },
  bilanHebdo: { masterclass: "strategie", module: "bilan-hebdo", page: "intro-bilan-hebdo", title: "Le bilan hebdomadaire constructif", pages: 11 },
  bilanMensuel: { masterclass: "strategie", module: "bilan-mensuel", page: "intro-bilan-mensuel", title: "Le bilan mensuel", pages: 14 },
  dilemme: { masterclass: "projet-pro", module: "dilemme_cible", page: "Une cible unique pour  viser. Une exploration pour rester agile.", title: "Le dilemme de la cible : une seule ou plusieurs ?", pages: 5 },
  cible: { masterclass: "projet-pro", module: "cible", page: "intro-cible", title: "Définir sa cible clairement", pages: 7 },
  realisme: { masterclass: "projet-pro", module: "realisme", page: "objectif_realisme", title: "Valider le réalisme de sa cible", pages: 6 },
  options: { masterclass: "projet-pro", module: "options", page: "intro-mobility", title: "Les options de mobilité à explorer", pages: 11 },
  listeEnt: { masterclass: "projet-pro", module: "liste_entreprises_cible", page: "votre_liste_d_entreprises_cible", title: "La liste d'entreprises cible", pages: 7 },
  annonces: { masterclass: "generer-opp", module: "annonces", page: "candidature_annonce", title: "Candidatures aux annonces", pages: 6 },
  spontanee: { masterclass: "generer-opp", module: "candidature-spontanee", page: "candidature_spontanée1", title: "Les candidatures spontanées", pages: 6 },
  cabinets: { masterclass: "generer-opp", module: "cabinets", page: "cabinet_recrutement", title: "Les candidatures aux cabinets de recrutement", pages: 9 },
  cartoReseau: { masterclass: "generer-opp", module: "cart-reseau", page: "pourquoi_cartographier", title: "La valeur du réseau : cartographie et stratégie", pages: 9 },
  contactReseau: { masterclass: "generer-opp", module: "contact-reseau", page: "contacter_reseau", title: "Contacter son réseau", pages: 9 },
  cv: { masterclass: "outils", module: "cv_decrocher_un_entretien", page: "cv_decrocher1", title: "Le CV qui décroche un entretien", pages: 12 },
  // Le slug de page contient un « с » cyrillique : c'est celui du CMS, à ne pas corriger.
  cvExp: { masterclass: "outils", module: "experiences_qui_convainquent_le_recruteur", page: "experiences_convainсantes1", title: "CV : des expériences qui convainquent", pages: 7 },
  liRecruteurs: { masterclass: "outils", module: "comment_les_recruteurs_vous_trouvent", page: "recruteurs_linkedin1", title: "LinkedIn : comment les recruteurs vous trouvent", pages: 5 },
  liClic: { masterclass: "outils", module: "linkedin_etre_clique_en_5_secondes", page: "linkedin_etre_clique_en_5_secondes1", title: "LinkedIn : être cliqué en 5 à 7 secondes", pages: 5 },
  references: { masterclass: "outils", module: "references", page: "maintenant_references", title: "Préparer ses références", pages: 9 },
  prepa: { masterclass: "entretien", module: "preparation-entretien", page: "entretien_prepare", title: "Préparer son entretien", pages: 9 },
  pitch: { masterclass: "entretien", module: "presentez-vous", page: "repondre-a-la-question-presentez-vous", title: "Votre pitch : « Présentez-vous ! »", pages: 11 },
  competences: { masterclass: "entretien", module: "valeur-compétences-entretien", page: "intro-show-skills", title: "Mettre en valeur ses compétences", pages: 6 },
  questions: { masterclass: "entretien", module: "questions-preparer", page: "diffficult-questions-intro", title: "Répondre aux questions difficiles", pages: 14 },
  types: { masterclass: "entretien", module: "entretiens-types", page: "les_types_d_entretiens", title: "Les types d'entretiens", pages: 8 },
  bilanEntretien: { masterclass: "entretien", module: "suivi-entretien", page: "intro-bilan-entretien", title: "Faire un bilan factuel de son entretien", pages: 11 },
  feedback: { masterclass: "entretien", module: "feedbacks-recruteurs", page: "comment_obtenir_des_feedbacks_du_recruteur", title: "Obtenir des feedbacks du recruteur", pages: 14 },
  nego: { masterclass: "entretien", module: "negociation", page: "nego-intro", title: "Négocier son salaire", pages: 13 },
  valoriser: { masterclass: "decouvrir-mon-ikigai", module: "remarkable", page: "intro-value", title: "Savoir se valoriser", pages: 11 },
  remotiver: { masterclass: "motivation", module: "motivation-no", page: "intro-remotiver", title: "Se remotiver après un NON important", pages: 11 },
  mouvement: { masterclass: "rebondir-avec-sabine", module: "reussir_a_se_mettre_en_mouvement", page: "comment_se_remettre_en_mouvement_quand_on_n_y_arrive_plus", title: "Réussir à se mettre en mouvement", pages: 8 },
} as const satisfies Record<string, DiagnosticModule>;

export type ModuleKey = keyof typeof DIAGNOSTIC_MODULES;

/** Lien vers la première page d'un module, dans l'espace membre. */
export function diagnosticModuleUrl(key: ModuleKey): string {
  const m: DiagnosticModule = DIAGNOSTIC_MODULES[key];
  return `/app/learn/${m.masterclass}/${encodeURIComponent(m.module)}/${encodeURIComponent(m.page)}`;
}

/** Les 6 étapes du chemin d'une candidature, de la cible jusqu'à l'offre. */
export const DIAGNOSTIC_STAGES = ["Votre cible", "Candidatures et contacts", "Réponses positives", "Tour suivant", "Finale", "Offre"] as const;

export type BlocageKey = "lancer" | "cible" | "opportunites" | "tri" | "entretiens" | "finale" | "rythme";
export const BLOCAGE_KEYS: readonly BlocageKey[] = ["lancer", "cible", "opportunites", "tri", "entretiens", "finale", "rythme"];

/** Ce que la personne a déjà fait (question 13). */
export type DoneKey = "cv" | "entretiens" | "retour";

export interface ActionTemplate {
  title: string;
  modules: ModuleKey[];
}
export interface RoutineTemplate extends ActionTemplate { freq: string }

export interface BlocageCta {
  name: string;
  title: string;
  text: string;
  href: string;
  button: string;
  value: string;
  valueLabel: string;
}

export interface BlocageContent {
  label: string;
  title: string;
  sub: string;
  /** Étape de l'entonnoir qui bloque (−1 : trop tôt pour le dire, −2 : rien ne bloque). */
  block: number;
  once: ActionTemplate[];
  routine: RoutineTemplate[];
  /** Modules mis en avant dans « Vos masterclasses », dans l'ordre. */
  resources: ModuleKey[];
  cta: BlocageCta | null;
}

export const DIAGNOSTIC_BLOCAGES: Record<BlocageKey, BlocageContent> = {
  lancer: {
    label: "Lancer votre recherche",
    title: "Votre recherche démarre. C'est le bon moment pour poser une méthode",
    sub: "Vous cherchez depuis moins d'un mois. Il est trop tôt pour savoir ce qui bloque. Ce plan vous donne une méthode de départ, et dans 30 jours un nouveau diagnostic montrera où votre recherche ralentit.",
    block: -1,
    once: [
      { title: "Choisir une seule cible pour le mois", modules: ["planAction"] },
      // « 6 h » devient le temps déclaré à la question 6 (voir diagnosticLead.ts).
      { title: "Fixer votre rythme de {temps} par semaine", modules: ["rythme"] },
      { title: "Lister 10 entreprises cibles", modules: ["listeEnt"] },
    ],
    routine: [
      { title: "Envoyer 8 candidatures ciblées", freq: "chaque semaine", modules: ["annonces"] },
      { title: "Contacter 5 personnes de votre réseau", freq: "chaque semaine", modules: ["contactReseau"] },
      { title: "Faire le bilan de votre semaine", freq: "chaque vendredi", modules: ["bilanHebdo"] },
    ],
    resources: ["fondamentaux", "rythme", "planAction", "listeEnt"],
    cta: null,
  },
  cible: {
    label: "Préciser votre cible",
    title: "Votre blocage principal se situe au départ. Votre cible n'est pas encore assez claire",
    sub: "Quand on ne sait pas dire en une phrase le poste et l'entreprise visés, les recruteurs et le réseau ne savent pas comment aider. Ce plan commence par préciser votre cible, avant d'augmenter le nombre de candidatures.",
    block: 0,
    once: [
      { title: "Choisir une cible unique, et 2 options de secours", modules: ["dilemme", "options"] },
      { title: "Écrire votre cible en une phrase", modules: ["cible"] },
      { title: "Tester son réalisme sur 10 offres réelles", modules: ["realisme"] },
      { title: "Construire votre liste de 10 entreprises cibles", modules: ["listeEnt"] },
    ],
    routine: [
      { title: "Présenter votre cible à une personne de votre réseau", freq: "chaque semaine", modules: ["contactReseau"] },
      { title: "Envoyer 5 candidatures sur cette cible", freq: "chaque semaine", modules: ["annonces"] },
    ],
    resources: ["dilemme", "cible", "realisme", "options"],
    cta: {
      name: "Test RIASEC",
      title: "Vous hésitez entre plusieurs métiers ?",
      text: "Le test RIASEC vous dit vers quels métiers vos intérêts vous portent. 10 minutes, gratuit.",
      href: "/test-riasec",
      button: "Faire le test RIASEC",
      value: "RIASEC",
      valueLabel: "votre code d'intérêts",
    },
  },
  opportunites: {
    label: "Créer plus d'opportunités",
    title: "Votre blocage principal, c'est le nombre d'opportunités",
    sub: "Votre cible est claire, mais vous ne créez pas encore assez d'occasions d'être recruté, surtout par votre réseau. Ce plan installe un rythme de candidatures et de prises de contact que vous pouvez tenir.",
    block: 1,
    once: [
      { title: "Fixer vos objectifs d'actions", modules: ["objActions"] },
      { title: "Cartographier votre réseau", modules: ["cartoReseau"] },
      { title: "Approcher 3 cabinets de recrutement", modules: ["cabinets"] },
    ],
    routine: [
      { title: "Contacter 5 personnes de votre réseau", freq: "chaque semaine", modules: ["contactReseau"] },
      { title: "Envoyer 8 candidatures ciblées", freq: "chaque semaine", modules: ["annonces"] },
      { title: "Envoyer 2 candidatures spontanées", freq: "chaque semaine", modules: ["spontanee"] },
    ],
    resources: ["objActions", "cartoReseau", "contactReseau", "spontanee"],
    cta: {
      name: "Entreprises cibles",
      title: "Suivez vos entreprises et vos contacts au même endroit",
      text: "Les entreprises s'ajoutent en un clic. Vous notez qui contacter et quand relancer.",
      href: "/target-companies",
      button: "Ajouter mes entreprises cibles",
      value: "10",
      valueLabel: "entreprises à suivre",
    },
  },
  tri: {
    label: "Passer le tri des candidatures",
    title: "Votre blocage principal, c'est le tri de vos candidatures",
    sub: "Vous envoyez assez de candidatures, mais votre CV ou votre LinkedIn se font écarter avant d'arriver à un recruteur. Ce plan reprend d'abord votre dossier, puis la façon de choisir les offres.",
    block: 2,
    once: [
      { title: "Réécrire le résumé de votre CV", modules: ["cv"] },
      { title: "Réécrire vos 2 dernières expériences avec des résultats chiffrés", modules: ["cvExp"] },
      { title: "Changer votre titre LinkedIn", modules: ["liClic"] },
      { title: "Ajouter les mots-clés que cherchent les recruteurs", modules: ["liRecruteurs"] },
    ],
    routine: [
      { title: "Adapter votre CV à chaque offre", freq: "à chaque candidature", modules: ["annonces"] },
      { title: "Ne postuler qu'aux offres compatibles à plus de 80 %", freq: "chaque semaine", modules: ["annonces"] },
    ],
    resources: ["cv", "cvExp", "liClic", "liRecruteurs"],
    cta: {
      name: "Analyse de CV",
      title: "Votre CV passe-t-il le tri des recruteurs ?",
      text: "Une note sur 100, vos points faibles et les mots-clés qui manquent. Gratuit.",
      href: "/analyse-cv",
      button: "Analyser mon CV",
      value: "64/100",
      valueLabel: "votre CV aujourd'hui",
    },
  },
  entretiens: {
    label: "Réussir vos entretiens",
    title: "Votre blocage principal, ce sont les entretiens",
    sub: "Votre dossier convainc, puisque vous obtenez des entretiens. C'est à l'oral que les recruteurs ne vous retiennent pas encore. Ce plan se concentre sur la préparation et sur ce que vous dites en entretien.",
    block: 3,
    once: [
      { title: "Écrire et enregistrer votre pitch", modules: ["pitch"] },
      { title: "Préparer 3 réalisations avec la méthode Compétence, Preuve, Projection", modules: ["competences", "valoriser"] },
      { title: "Préparer vos réponses aux questions difficiles", modules: ["questions"] },
    ],
    routine: [
      { title: "Préparer l'entretien avec la méthode des 4 piliers", freq: "avant chaque entretien", modules: ["prepa"] },
      { title: "Faire le bilan de l'entretien le jour même", freq: "après chaque entretien", modules: ["bilanEntretien"] },
      { title: "Demander un retour au recruteur", freq: "après chaque refus", modules: ["feedback"] },
    ],
    resources: ["prepa", "pitch", "competences", "questions", "valoriser", "feedback"],
    cta: null,
  },
  finale: {
    label: "Transformer vos finales",
    title: "Votre blocage principal se joue en finale",
    sub: "Vous allez jusqu'au bout des processus, mais un autre candidat est retenu au dernier moment. Ce plan travaille ce qui fait la différence à ce stade, le dernier entretien, vos références et la discussion sur le salaire.",
    block: 4,
    once: [
      { title: "Préparer 3 références et les prévenir", modules: ["references"] },
      { title: "Connaître votre prix avant de parler salaire", modules: ["nego"] },
      { title: "Préparer votre réponse aux prétentions", modules: ["nego"] },
    ],
    routine: [
      { title: "Adapter votre discours au dernier entretien", freq: "avant chaque finale", modules: ["types"] },
      { title: "Demander un retour au recruteur", freq: "après chaque finale", modules: ["feedback"] },
      { title: "Rebondir vite après un non", freq: "après chaque refus", modules: ["remotiver"] },
    ],
    resources: ["types", "references", "nego", "feedback", "remotiver"],
    cta: {
      name: "Estimation de salaire",
      title: "Arrivez en finale avec le bon chiffre",
      text: "Votre fourchette sur les données Apec 2026, et trois conseils pour négocier. Gratuit.",
      href: "/estimation-salaire",
      button: "Estimer mon salaire",
      value: "79 k€",
      valueLabel: "brut fixe par an",
    },
  },
  rythme: {
    label: "Tenir le rythme",
    title: "Rien ne bloque. Votre méthode fonctionne",
    sub: "Chaque étape avance, de vos candidatures à une finale en cours. Il reste à tenir dans la durée, c'est normal que cela prenne quelques semaines. Ce plan vous aide à garder le rythme et à préparer la fin.",
    block: -2,
    once: [
      { title: "Suivre vos indicateurs dans Rebond", modules: ["piloter"] },
      { title: "Préparer votre négociation avant l'offre", modules: ["nego"] },
    ],
    routine: [
      { title: "Faire le bilan de votre semaine", freq: "chaque vendredi", modules: ["bilanHebdo"] },
      { title: "Envoyer 8 candidatures ciblées", freq: "chaque semaine", modules: ["annonces"] },
      { title: "Relancer chaque process en cours", freq: "sous 5 jours", modules: ["feedback"] },
      { title: "Garder votre énergie", freq: "chaque jour", modules: ["mouvement"] },
    ],
    resources: ["bilanHebdo", "piloter", "nego", "mouvement"],
    cta: null,
  },
};
