/**
 * Lead magnet « Diagnostic de votre recherche d'emploi » : le calcul.
 *
 * 100 % déterministe, sans IA. À partir des 15 réponses :
 * 1. l'arbre de décision suit le chemin d'une candidature (cible, volume,
 *    réponses, entretiens, finale) et s'arrête à la première étape qui bloque ;
 * 2. le délai jusqu'à la première offre est estimé ;
 * 3. le rapport est assemblé : entonnoir, explications, plan, modules, encart.
 *
 * Les phrases de l'entonnoir et des explications reprennent la maquette validée
 * par Hadrien ; seuls les chiffres de l'exemple (« 22 candidatures ») sont
 * remplacés par les fourchettes que la personne a choisies (« 16 à 30 »).
 */
import {
  BLOCAGE_KEYS,
  DIAGNOSTIC_BLOCAGES,
  DIAGNOSTIC_MASTERCLASSES,
  DIAGNOSTIC_MODULES,
  DIAGNOSTIC_STAGES,
  type BlocageCta,
  type BlocageKey,
  type CoachKey,
  type MasterclassKey,
  type ModuleKey,
} from "./diagnosticLeadContent";
import { LIKERT_OPTIONS, TEMPS, type DiagnosticAnswers } from "./diagnosticLeadQuestions";

export const DIAGNOSTIC_REPORT_VERSION = 1;

// ── Seuils de l'arbre ─────────────────────────────────────────────────────────
// Ordres de grandeur de la maquette : à valider par Valérie.

/** À valider par Valérie : une cible est claire à partir de « Plutôt d'accord » (question 4). */
export const SEUIL_CIBLE_CLAIRE = 4;
/** À valider par Valérie : avec « Neutre » à la question 4, la cible est floue si les postes visés
 * ne ressemblent pas à ce que la personne a déjà fait (question 5 ≤ « Plutôt pas d'accord »). */
export const SEUIL_POSTES_ELOIGNES = 2;
/** À valider par Valérie : candidatures par mois qui suffisent à créer assez d'opportunités. */
export const SEUIL_CANDIDATURES_MOIS = 16;
/** À valider par Valérie : contacts réseau par mois qui suffisent, à défaut de candidatures. */
export const SEUIL_CONTACTS_MOIS = 4;
/** À valider par Valérie : au moins 1 réponse positive pour 10 candidatures. */
export const TAUX_REPONSE_MIN = 1 / 10;
/** À valider par Valérie : finales perdues en un mois à partir desquelles la finale bloque
 * (une finale sur deux se transforme en offre, en perdre une est normal). */
export const SEUIL_FINALES_PERDUES = 2;

/**
 * À valider par Valérie : valeur retenue pour chaque fourchette de réponse, afin de
 * comparer le taux de réponse au seuil. On prend le milieu de la fourchette (et une
 * valeur plausible pour la fourchette ouverte).
 */
export const VALEUR_CANDIDATURES: Record<DiagnosticAnswers["q7"], { min: number; milieu: number }> = {
  "0_5": { min: 0, milieu: 3 }, "6_15": { min: 6, milieu: 10 }, "16_30": { min: 16, milieu: 22 }, plus_30: { min: 31, milieu: 40 },
};
/** Finales perdues le mois dernier, selon la réponse à la question 12. */
export const FINALES_PERDUES: Record<DiagnosticAnswers["q12"], number> = { pas_encore: 0, jamais: 0, une: 1, deux_plus: 2 };
export const VALEUR_CONTACTS: Record<DiagnosticAnswers["q9"], { min: number }> = {
  aucune: { min: 0 }, "1_3": { min: 1 }, "4_10": { min: 4 }, plus_10: { min: 11 },
};
export const VALEUR_REPONSES: Record<DiagnosticAnswers["q10"], { milieu: number }> = {
  aucune: { milieu: 0 }, "1_2": { milieu: 1.5 }, "3_5": { milieu: 4 }, plus_5: { milieu: 7 },
};

// ── Délai estimé ──────────────────────────────────────────────────────────────
/**
 * Formule du délai jusqu'à la première offre (à valider par Valérie) :
 *
 *   délai = base du blocage + ajustement temps (Q6) + ajustement ancienneté (Q1),
 *   borné entre DELAI_MIN et DELAI_MAX jours.
 *
 * - La base dépend du blocage : plus il arrive tôt dans le chemin d'une candidature,
 *   plus il reste d'étapes à franchir, donc plus c'est long (la cible floue est la plus
 *   longue, la finale la plus courte). « Rythme » est entre les entretiens et la finale.
 * - Le temps disponible chaque semaine accélère ou ralentit le plan : moins de 2 h
 *   ajoute 10 jours, 5 à 10 h est la référence de la maquette (6 h), plus de 10 h
 *   retire 5 jours.
 * - Une recherche déjà longue (plus de 3 mois) signale souvent un marché ou une cible
 *   difficiles : 3 jours de plus entre 3 et 6 mois, 6 jours au-delà.
 */
export const DELAI_BASE: Record<BlocageKey, number> = {
  cible: 58, lancer: 55, tri: 52, opportunites: 49, entretiens: 43, rythme: 38, finale: 31,
};
export const AJUSTEMENT_TEMPS: Record<DiagnosticAnswers["q6"], number> = {
  moins_2h: 10, "2_5h": 4, "5_10h": 0, plus_10h: -5,
};
export const AJUSTEMENT_ANCIENNETE: Record<DiagnosticAnswers["q1"], number> = {
  moins_1_mois: 0, "1_3_mois": 0, "3_6_mois": 3, plus_6_mois: 6,
};
export const DELAI_MIN = 21;
export const DELAI_MAX = 60;

export function estimateDays(blocage: BlocageKey, answers: Pick<DiagnosticAnswers, "q1" | "q6">): number {
  const raw = DELAI_BASE[blocage] + AJUSTEMENT_TEMPS[answers.q6] + AJUSTEMENT_ANCIENNETE[answers.q1];
  return Math.min(DELAI_MAX, Math.max(DELAI_MIN, raw));
}

// ── L'arbre de décision ───────────────────────────────────────────────────────
export function cibleClaire(a: Pick<DiagnosticAnswers, "q4" | "q5">): boolean {
  if (a.q4 >= SEUIL_CIBLE_CLAIRE) return true;
  if (a.q4 < 3) return false;
  return a.q5 > SEUIL_POSTES_ELOIGNES;
}
export function assezOpportunites(a: Pick<DiagnosticAnswers, "q7" | "q9">): boolean {
  return VALEUR_CANDIDATURES[a.q7].min >= SEUIL_CANDIDATURES_MOIS || VALEUR_CONTACTS[a.q9].min >= SEUIL_CONTACTS_MOIS;
}
export function tauxReponse(a: Pick<DiagnosticAnswers, "q7" | "q10">): number {
  return VALEUR_REPONSES[a.q10].milieu / VALEUR_CANDIDATURES[a.q7].milieu;
}

/** Suit le chemin d'une candidature et renvoie la première étape qui bloque. */
export function findBlocage(a: DiagnosticAnswers): BlocageKey {
  if (a.q1 === "moins_1_mois") return "lancer";
  if (!cibleClaire(a)) return "cible";
  if (!assezOpportunites(a)) return "opportunites";
  if (tauxReponse(a) < TAUX_REPONSE_MIN) return "tri";
  // « Pas encore eu d'entretien » ne prouve pas un échec à l'oral : on passe à la suite.
  if (a.q11 === "jamais") return "entretiens";
  if (FINALES_PERDUES[a.q12] >= SEUIL_FINALES_PERDUES) return "finale";
  return "rythme";
}

// ── Le rapport ────────────────────────────────────────────────────────────────
export type FunnelStatus = "ok" | "block" | "wait";
export interface DiagnosticFunnelStep { stage: string; status: FunnelStatus; phrase: string }
/** Une explication : la première phrase en gras, puis le texte. */
export interface DiagnosticWhy { lead: string; text: string }
export interface DiagnosticAction { title: string; modules: ModuleKey[]; freq?: string }
export interface DiagnosticCoachGroup { coach: CoachKey; masterclass: MasterclassKey; modules: ModuleKey[] }

interface ReportBase {
  version: typeof DIAGNOSTIC_REPORT_VERSION;
  blocage: BlocageKey;
  poste: string;
  days: number;
  title: string;
  sub: string;
  /** Temps hebdomadaire déclaré, en minuscules (« 2 à 5 h »). */
  temps: string;
  funnel: DiagnosticFunnelStep[];
  cta: BlocageCta | null;
  actionsCount: number;
}
export interface DiagnosticReport extends ReportBase {
  locked: false;
  why: DiagnosticWhy[];
  once: DiagnosticAction[];
  routine: DiagnosticAction[];
  coaches: DiagnosticCoachGroup[];
}
/** Version sans compte : seule la première explication et la première action de chaque période partent au navigateur. */
export interface DiagnosticPreview extends ReportBase {
  locked: true;
  why: DiagnosticWhy[];
  hiddenWhy: number;
  once: DiagnosticAction[];
  hiddenOnce: number;
  routine: DiagnosticAction[];
  hiddenRoutine: number;
  coaches: { coach: CoachKey; masterclass: MasterclassKey; moduleCount: number }[];
}
export type DiagnosticAnyReport = DiagnosticReport | DiagnosticPreview;

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const CANDIDATURES_TXT: Record<DiagnosticAnswers["q7"], string> = {
  "0_5": "0 à 5 candidatures", "6_15": "6 à 15 candidatures", "16_30": "16 à 30 candidatures", plus_30: "plus de 30 candidatures",
};
const CONTACTS_TXT: Record<DiagnosticAnswers["q9"], string> = {
  aucune: "aucun contact", "1_3": "1 à 3 contacts", "4_10": "4 à 10 contacts", plus_10: "plus de 10 contacts",
};
const PERSONNES_TXT: Record<DiagnosticAnswers["q9"], string> = {
  aucune: "aucune personne", "1_3": "1 à 3 personnes", "4_10": "4 à 10 personnes", plus_10: "plus de 10 personnes",
};
const REPONSES_TXT: Record<DiagnosticAnswers["q10"], string> = {
  aucune: "aucune réponse", "1_2": "1 ou 2 réponses", "3_5": "3 à 5 réponses", plus_5: "plus de 5 réponses",
};
const NOMBRE_TXT: Record<DiagnosticAnswers["q10"], string> = { aucune: "aucun", "1_2": "1 ou 2", "3_5": "3 à 5", plus_5: "plus de 5" };
const TOUR_TXT: Record<DiagnosticAnswers["q11"], string> = {
  pas_encore: "Vous n'avez pas encore passé d'entretien.",
  jamais: "Aucun de vos entretiens n'a mené au tour suivant.",
  parfois: "Vous êtes parfois passé au tour suivant.",
  plupart: "Vous êtes passé la plupart du temps au tour suivant.",
};
const FINALE_TXT: Record<DiagnosticAnswers["q12"], string> = {
  pas_encore: "Vous n'avez pas encore atteint cette étape.",
  jamais: "Une finale est en cours.",
  une: "Une finale perdue en un mois.",
  deux_plus: "Deux finales ou plus perdues en un mois.",
};
const MOYENNE_FINALE = "En moyenne, une finale sur deux se transforme en offre.";
/** Processus de recrutement en cours aujourd'hui (question 15). */
const PROCESSUS_TXT: Record<DiagnosticAnswers["q15"], string | null> = {
  aucun: null, un: "Un processus est en cours.", deux_plus: "Plusieurs processus sont en cours.",
};
/** Pour « Lancer la recherche » avec au moins un processus en cours : remplace la dernière action de la routine, placée en tête. */
export const ACTION_RELANCE = { title: "Relancer vos processus en cours", freq: "sous 5 jours", modules: ["feedback"] as ModuleKey[] };

/** Candidatures, et contacts quand ce sont eux qui font le volume. */
function volumeTxt(a: DiagnosticAnswers): string {
  return VALEUR_CANDIDATURES[a.q7].min >= SEUIL_CANDIDATURES_MOIS
    ? CANDIDATURES_TXT[a.q7] : `${CANDIDATURES_TXT[a.q7]} et ${CONTACTS_TXT[a.q9]}`;
}

/** Statut de chaque étape, comme dans la maquette. */
export function stageStatus(block: number, index: number): FunnelStatus {
  if (block === -2) return index < 5 ? "ok" : "wait";
  if (block === -1) return "wait";
  return index < block ? "ok" : index === block ? "block" : "wait";
}

/** L'entonnoir en phrases : une par étape, écrite à partir des réponses. */
function funnelPhrases(key: BlocageKey, a: DiagnosticAnswers, days: number): string[] {
  const claire = cibleClaire(a);
  const stage0 = key === "cible"
    ? "Vous ne savez pas encore dire en une phrase le poste et l'entreprise que vous visez. C'est là que tout commence."
    : key === "lancer" && !claire ? "Vous êtes encore en train de préciser le poste que vous visez."
      : "Vous savez dire en une phrase le poste que vous visez.";

  const stage1 = key === "lancer" ? `Vous avez envoyé ${CANDIDATURES_TXT[a.q7]}. C'est normal au démarrage.`
    : key === "cible" ? `Vos ${CANDIDATURES_TXT[a.q7]} partent dans plusieurs directions.`
      : key === "opportunites"
        ? `Seulement ${CANDIDATURES_TXT[a.q7]} et ${CONTACTS_TXT[a.q9]} le mois dernier. Il en faudrait au moins ${SEUIL_CANDIDATURES_MOIS}, ou ${SEUIL_CONTACTS_MOIS} contacts réseau.`
        : `${cap(volumeTxt(a))} le mois dernier. Votre rythme est bon.`;

  const reponses = cap(REPONSES_TXT[a.q10]);
  const stage2 = key === "lancer" ? "Trop tôt pour mesurer le taux de réponse."
    : key === "cible" ? (a.q10 === "aucune" || a.q10 === "1_2"
      ? `${reponses} le mois dernier, une conséquence directe d'une cible floue.` : `${reponses} le mois dernier.`)
      : key === "opportunites" ? `${reponses}, faute de volume.`
        : key === "tri" ? `${reponses} sur ${CANDIDATURES_TXT[a.q7]}. Les candidats qui avancent en obtiennent au moins une sur dix.`
          : key === "entretiens" ? `${cap(NOMBRE_TXT[a.q10])} recruteurs vous ont proposé un entretien. Votre CV fait son travail.`
            : `${cap(NOMBRE_TXT[a.q10])} entretiens obtenus. Votre dossier convainc.`;

  const stage3 = key === "entretiens" ? "Aucun de ces entretiens n'a mené au tour suivant. En moyenne, un sur trois y mène."
    : key === "finale" ? `${TOUR_TXT[a.q11]} Votre préparation fonctionne.`
      : TOUR_TXT[a.q11];

  const stage4 = key === "finale" ? `${FINALE_TXT[a.q12]} ${MOYENNE_FINALE}`
    : key === "rythme" && PROCESSUS_TXT[a.q15] ? PROCESSUS_TXT[a.q15]!
    : key === "rythme" && a.q12 === "une" ? `${FINALE_TXT.une} ${MOYENNE_FINALE}`
      : FINALE_TXT[a.q12];

  const stage5 = key === "rythme" ? `Elle peut arriver d'ici ${days} jours si vous gardez le rythme.`
    : `C'est l'objectif de votre plan, d'ici ${days} jours.`;
  return [stage0, stage1, stage2, stage3, stage4, stage5];
}

const likertLabel = (value: number) => LIKERT_OPTIONS.find((option) => option.value === value)!.label.toLowerCase();

/** « Pourquoi on en arrive là » : les explications du blocage, tirées des réponses. */
function whyFor(key: BlocageKey, a: DiagnosticAnswers): DiagnosticWhy[] {
  const done = new Set(a.q13);
  const temps = TEMPS[a.q6].toLowerCase();
  switch (key) {
    case "lancer":
      return [
        { lead: "Vous démarrez.", text: "Vous cherchez depuis moins d'un mois. Votre recherche n'a pas encore produit assez de résultats pour mesurer ce qui marche." },
        { lead: "Les premières semaines décident du rythme.", text: `Une cible floue ou des candidatures envoyées au hasard coûtent des mois. Vous avez ${temps} par semaine. Elles suffisent si elles sont bien placées.` },
      ];
    case "cible":
      return [
        { lead: "Votre cible n'est pas assez précise.", text: `À « Je peux dire en une phrase le poste et le type d'entreprise que je vise », vous avez répondu « ${likertLabel(a.q4)} ».` },
        ...(a.q5 <= SEUIL_POSTES_ELOIGNES ? [{ lead: "Vos candidatures partent dans plusieurs directions.", text: "Vous visez des postes assez éloignés de ce que vous avez fait. Chaque candidature demande plus d'efforts, pour moins de réponses." }] : []),
        { lead: "C'est la première chose à régler.", text: "Envoyer plus de candidatures sans cible claire multiplierait les refus." },
      ];
    case "opportunites": {
      const why: DiagnosticWhy[] = [
        { lead: "Votre cible est claire.", text: "Vous pouvez dire en une phrase ce que vous visez. La base est posée." },
        { lead: "Vous ne créez pas assez d'opportunités.", text: `Vous avez envoyé ${CANDIDATURES_TXT[a.q7]} le mois dernier et contacté ${PERSONNES_TXT[a.q9]} de votre réseau. Les candidats qui trouvent en 60 jours en envoient au moins ${SEUIL_CANDIDATURES_MOIS} par mois, ou activent au moins ${SEUIL_CONTACTS_MOIS} contacts.` },
      ];
      if (!a.q8.includes("recommandations")) {
        const onlyAds = a.q8.length === 1 && a.q8[0] === "annonces";
        why.push({ lead: "Le réseau vous manque le plus.", text: `${onlyAds ? "Toutes vos candidatures passent par des annonces. " : ""}Une recommandation interne vaut des dizaines de candidatures envoyées à froid.` });
      }
      return why;
    }
    case "tri":
      return [
        { lead: "Vous créez assez d'opportunités.", text: `${cap(volumeTxt(a))} le mois dernier, c'est le bon rythme.` },
        { lead: "Votre dossier ne passe pas le premier tri.", text: `${cap(REPONSES_TXT[a.q10])} pour ${CANDIDATURES_TXT[a.q7]}, c'est moins de 1 sur 10. Le problème se trouve avant l'entretien. Votre CV, votre LinkedIn ou des offres trop éloignées de votre profil.` },
        ...(done.has("cv") ? [] : [{ lead: "Vous n'adaptez pas votre CV à chaque offre.", text: "Vous l'avez dit à la question 13. Les logiciels de tri des recruteurs cherchent les mots de l'offre dans votre CV." }]),
      ];
    case "entretiens": {
      const why: DiagnosticWhy[] = [
        { lead: "Votre dossier passe le tri.", text: `${cap(REPONSES_TXT[a.q10])} pour ${CANDIDATURES_TXT[a.q7]}, c'est au-dessus de la moyenne. Votre CV et votre cible fonctionnent.` },
        { lead: "Vous perdez au premier entretien.", text: "Vous n'êtes passé au tour suivant dans aucun de vos entretiens. C'est l'étape où votre recherche bloque." },
      ];
      const prepared = done.has("entretiens"), asked = done.has("retour");
      if (!prepared && !asked) why.push({ lead: "Vous ne préparez pas vos entretiens.", text: "Vous l'avez dit à la question 13, et vous n'avez jamais demandé de retour après un refus. Ce sont les deux leviers les plus rapides." });
      else if (!prepared) why.push({ lead: "Vous ne préparez pas vos entretiens.", text: "Vous l'avez dit à la question 13. C'est le levier le plus rapide." });
      else if (!asked) why.push({ lead: "Vous n'avez jamais demandé de retour après un refus.", text: "Vous l'avez dit à la question 13. C'est le levier le plus rapide." });
      return why;
    }
    case "finale":
      return [
        { lead: "Vous passez les premiers entretiens.", text: `${a.q11 === "plupart" ? "Vous allez souvent au tour suivant." : "Vous allez parfois au tour suivant."} Votre préparation fonctionne.` },
        { lead: "Vous perdez en finale.", text: `${a.q12 === "une" ? "Une fois" : "Deux fois ou plus"} en un mois. À ce stade, le recruteur hésite entre deux profils proches. Un détail fait la différence.` },
        { lead: "Les détails à travailler.", text: "Le dernier entretien n'a pas la même intention que le premier. Vos références et votre réponse sur le salaire pèsent souvent plus que vous ne le pensez." },
      ];
    case "rythme":
      return [
        { lead: "Rien ne bloque.", text: "Votre cible est claire, vous créez assez d'opportunités, vous obtenez des réponses et vous passez les entretiens." },
        { lead: "Le risque, c'est de ralentir.", text: "Les recherches qui marchent s'arrêtent souvent trop tôt, au premier process qui avance. Gardez votre rythme jusqu'à la signature." },
      ];
  }
}

/** Regroupe les modules par coach, dans l'ordre de la maquette (un bloc par coach). */
function coachGroups(resources: readonly ModuleKey[]): DiagnosticCoachGroup[] {
  const groups: DiagnosticCoachGroup[] = [];
  for (const key of resources) {
    const masterclass = DIAGNOSTIC_MODULES[key].masterclass;
    const coach = DIAGNOSTIC_MASTERCLASSES[masterclass].coach;
    const group = groups.find((item) => item.coach === coach);
    if (group) group.modules.push(key);
    else groups.push({ coach, masterclass, modules: [key] });
  }
  return groups;
}

/** Construit le rapport complet à partir de réponses déjà validées. */
export function buildDiagnosticReport(a: DiagnosticAnswers): DiagnosticReport {
  const blocage = findBlocage(a);
  const content = DIAGNOSTIC_BLOCAGES[blocage];
  const days = estimateDays(blocage, a);
  const temps = TEMPS[a.q6].toLowerCase();
  const phrases = funnelPhrases(blocage, a, days);
  const once = content.once.map((action) => ({ title: action.title.replace("{temps}", temps), modules: [...action.modules] }));
  const routine = content.routine.map((action) => ({ title: action.title, freq: action.freq, modules: [...action.modules] }));
  // Recherche qui démarre mais déjà des processus en cours : les relancer passe en premier et
  // remplace la dernière action de la routine (« Faire le bilan de votre semaine »). Le plan garde 6 actions.
  if (blocage === "lancer" && a.q15 !== "aucun") {
    routine.pop();
    routine.unshift({ ...ACTION_RELANCE, modules: [...ACTION_RELANCE.modules] });
  }
  return {
    version: DIAGNOSTIC_REPORT_VERSION,
    locked: false,
    blocage,
    poste: a.q3,
    days,
    title: content.title,
    sub: content.sub,
    temps,
    funnel: DIAGNOSTIC_STAGES.map((stage, index) => ({ stage, status: stageStatus(content.block, index), phrase: phrases[index] })),
    why: whyFor(blocage, a),
    once,
    routine,
    coaches: coachGroups(content.resources),
    cta: content.cta,
    actionsCount: once.length + routine.length,
  };
}

/** Coupe côté serveur ce qu'un visiteur sans compte ne doit pas recevoir. */
export function publicDiagnosticPreview(report: DiagnosticReport): DiagnosticPreview {
  return {
    version: report.version,
    locked: true,
    blocage: report.blocage,
    poste: report.poste,
    days: report.days,
    title: report.title,
    sub: report.sub,
    temps: report.temps,
    funnel: report.funnel,
    cta: report.cta,
    actionsCount: report.actionsCount,
    why: report.why.slice(0, 1),
    hiddenWhy: Math.max(0, report.why.length - 1),
    once: report.once.slice(0, 1),
    hiddenOnce: Math.max(0, report.once.length - 1),
    routine: report.routine.slice(0, 1),
    hiddenRoutine: Math.max(0, report.routine.length - 1),
    coaches: report.coaches.map((group) => ({ coach: group.coach, masterclass: group.masterclass, moduleCount: group.modules.length })),
  };
}

/** Vérifie qu'un objet reçu (base ou API) a la forme d'un rapport, complet ou aperçu. */
export function isDiagnosticReport(value: unknown): value is DiagnosticAnyReport {
  const r = value as Partial<DiagnosticAnyReport> | null;
  return Boolean(r) && r!.version === DIAGNOSTIC_REPORT_VERSION && typeof r!.locked === "boolean" &&
    BLOCAGE_KEYS.includes(r!.blocage as BlocageKey) && typeof r!.days === "number" &&
    typeof r!.poste === "string" && Array.isArray(r!.funnel) && r!.funnel.length === DIAGNOSTIC_STAGES.length &&
    Array.isArray(r!.why) && Array.isArray(r!.once) && Array.isArray(r!.routine) && Array.isArray(r!.coaches);
}

/** Exemple de la landing (maquette, blocage « entretiens ») : chiffres d'exemple, pas des réponses. */
export const DIAGNOSTIC_LANDING_EXAMPLE: { days: number; funnel: DiagnosticFunnelStep[] } = {
  days: 43,
  funnel: DIAGNOSTIC_STAGES.map((stage, index) => ({
    stage,
    status: stageStatus(3, index),
    phrase: [
      "Vous savez dire en une phrase le poste que vous visez.",
      "18 candidatures le mois dernier. Votre rythme est bon.",
      "4 recruteurs vous ont proposé un entretien. Votre CV fait son travail.",
      "Aucun de ces 4 entretiens n'a mené au tour suivant. En moyenne, un sur trois y mène.",
      "Vous n'avez pas encore atteint cette étape.",
      "C'est l'objectif de votre plan, d'ici 43 jours.",
    ][index],
  })),
};
