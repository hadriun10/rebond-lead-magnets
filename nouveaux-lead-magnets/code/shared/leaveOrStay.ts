/**
 * Diagnostic « Est-ce le bon moment pour quitter votre entreprise ? » (lead magnet /partir-ou-rester).
 *
 * 26 questions, un arbre de décision à 6 étapes qui s'arrête à la première étape qui tranche,
 * 7 verdicts, et le texte du rapport généré à partir des réponses. Le serveur enregistre les réponses
 * et calcule le rapport : sans compte, il n'envoie que l'aperçu (`publicLeaveOrStayPreview`).
 * Ce fichier ne dépend ni de React ni du navigateur, sauf la petite section « Stockage local » en bas.
 */

export const LEAVE_OR_STAY_VERSION = 1;
export const LEAVE_OR_STAY_PATH = "/partir-ou-rester";
export const LEAVE_OR_STAY_QUIZ_PATH = "/partir-ou-rester/questions";
export const LEAVE_OR_STAY_LOADING_PATH = "/partir-ou-rester/chargement";
export const LEAVE_OR_STAY_RESULT_ROUTE = "/partir-ou-rester/resultat/:id";
export const leaveOrStayResultPath = (id: string) => `/partir-ou-rester/resultat/${encodeURIComponent(id)}`;

// ---------------------------------------------------------------------------------------------
// Valeurs, familles, questions
// ---------------------------------------------------------------------------------------------

export type ValueKey =
  | "autonomie" | "securite" | "creativite" | "accomplissement"
  | "relations" | "equilibre" | "impact" | "croissance";
export type Family = "metier" | "poste" | "entreprise";
export type MagicWand = "salaire" | "poste" | "metier" | "entreprise" | "manager" | "rythme";
export type Verdict = "protect" | "stay" | "change-job" | "negotiate" | "leave" | "step-up" | "wait";
export type StepId = "urgency" | "gaps" | "job" | "fixable" | "ambition" | "market";

/** Une expression nominale et ce qu'il faut pour l'accorder dans une phrase. */
interface Noun { text: string; fem: boolean }

interface ValueCopy {
  /** Nom de la valeur dans le test des valeurs de Rebond. */
  name: string;
  family: Family;
  /** Libellé en phrase, première colonne du tableau. */
  label: string;
  /** Après « Vous avez besoin ». */
  need: string;
  /** Ce que la valeur désigne dans le poste : « votre équipe vous convient », « votre équipe vous manque ». */
  noun: Noun;
  /** Après « Ce qui vous pèse, c'est ». */
  pain: string;
  /** À la première personne, dans la phrase à dire au manager. */
  painFirst: string;
  /** Ce qu'on peut demander à un manager. */
  ask: string;
  /** La même demande, à la première personne, après « J'aimerais ». */
  askFirst: string;
  /** Ce qu'on cherche dans une autre entreprise. */
  where: Noun;
}

export const LEAVE_OR_STAY_VALUES: Record<ValueKey, ValueCopy> = {
  autonomie: {
    name: "Autonomie", family: "poste", label: "Décider par vous-même",
    need: "de décider par vous-même", noun: { text: "votre autonomie", fem: true },
    pain: "de ne pas décider par vous-même", painFirst: "j'ai besoin de plus de latitude",
    ask: "plus de latitude sur vos dossiers", askFirst: "décider moi-même sur certains dossiers",
    where: { text: "l'autonomie", fem: true },
  },
  securite: {
    name: "Sécurité", family: "entreprise", label: "Avoir un emploi et un salaire stables",
    need: "d'un emploi et d'un salaire stables", noun: { text: "la stabilité de votre emploi", fem: true },
    pain: "de ne pas vous sentir en sécurité dans votre emploi", painFirst: "j'ai besoin de visibilité sur mon avenir ici",
    ask: "de la visibilité sur votre avenir dans l'entreprise", askFirst: "savoir où va mon poste dans les 2 prochaines années",
    where: { text: "la stabilité", fem: true },
  },
  creativite: {
    name: "Créativité", family: "metier", label: "Proposer vos propres idées",
    need: "de proposer vos propres idées", noun: { text: "la place laissée à vos idées", fem: true },
    pain: "de ne pas pouvoir proposer vos idées", painFirst: "j'aimerais pouvoir proposer davantage d'idées",
    ask: "un projet où tester vos idées", askFirst: "tester une de mes idées sur un projet concret",
    where: { text: "la place laissée aux idées", fem: true },
  },
  accomplissement: {
    name: "Accomplissement", family: "poste", label: "La reconnaissance de votre travail",
    need: "de reconnaissance pour ce que vous faites", noun: { text: "la reconnaissance de votre travail", fem: true },
    pain: "de manquer de reconnaissance pour votre travail", painFirst: "j'ai le sentiment que mon travail passe inaperçu",
    ask: "un projet à piloter", askFirst: "piloter un projet de bout en bout",
    where: { text: "la reconnaissance", fem: true },
  },
  relations: {
    name: "Relations", family: "entreprise", label: "Bien vous entendre avec votre équipe",
    need: "de bien vous entendre avec votre équipe", noun: { text: "votre équipe", fem: true },
    pain: "de mal vous entendre avec votre équipe", painFirst: "je ne trouve plus ma place dans l'équipe",
    ask: "un changement d'équipe", askFirst: "rejoindre une autre équipe",
    where: { text: "l'équipe", fem: true },
  },
  equilibre: {
    name: "Équilibre", family: "entreprise", label: "Garder du temps pour votre vie perso",
    need: "de garder du temps pour votre vie perso", noun: { text: "votre équilibre de vie", fem: false },
    pain: "de manquer de temps pour votre vie perso", painFirst: "mon rythme ne me laisse plus assez de temps pour moi",
    ask: "un aménagement de vos horaires", askFirst: "aménager mes horaires",
    where: { text: "le rythme", fem: false },
  },
  impact: {
    name: "Impact", family: "metier", label: "Être utile aux autres",
    need: "d'être utile aux autres", noun: { text: "le sens de votre travail", fem: false },
    pain: "de ne pas trouver de sens à votre travail", painFirst: "j'ai besoin de plus de sens dans ce que je fais",
    ask: "un dossier plus utile aux autres", askFirst: "travailler sur un dossier plus utile aux autres",
    where: { text: "le sens du travail", fem: false },
  },
  croissance: {
    name: "Croissance", family: "poste", label: "Apprendre de nouvelles choses",
    need: "d'apprendre de nouvelles choses", noun: { text: "ce que vous apprenez", fem: false },
    pain: "de ne plus rien apprendre", painFirst: "j'ai le sentiment de ne plus progresser",
    ask: "une formation", askFirst: "suivre une formation",
    where: { text: "l'apprentissage", fem: true },
  },
};

/** Ordre des questions 1 à 8 (et de leurs miroirs 9 à 16). */
export const VALUE_QUESTION_ORDER: ValueKey[] = [
  "autonomie", "securite", "creativite", "accomplissement", "relations", "equilibre", "impact", "croissance",
];
/** Départage l'ordre d'affichage du tableau quand deux valeurs ont la même importance. */
const VALUE_DISPLAY_ORDER: ValueKey[] = [
  "croissance", "accomplissement", "relations", "equilibre", "autonomie", "impact", "securite", "creativite",
];

export const LEAVE_OR_STAY_PARTS = [
  "1 · Ce qui compte pour vous",
  "2 · Ce que votre poste vous apporte",
  "3 · Votre situation",
  "4 · Ce que vous voulez",
] as const;

export const SCALE_OPTIONS = [
  { value: 1, label: "Pas du tout d'accord" },
  { value: 2, label: "Plutôt pas d'accord" },
  { value: 3, label: "Neutre" },
  { value: 4, label: "Plutôt d'accord" },
  { value: 5, label: "Tout à fait d'accord" },
] as const;

export const MAGIC_OPTIONS: { value: MagicWand; label: string; mine: string }[] = [
  { value: "salaire", label: "Mon salaire", mine: "votre salaire" },
  { value: "poste", label: "Mon poste", mine: "votre poste" },
  { value: "metier", label: "Mon métier", mine: "votre métier" },
  { value: "entreprise", label: "Mon entreprise", mine: "votre entreprise" },
  { value: "manager", label: "Mon manager", mine: "votre manager" },
  { value: "rythme", label: "Mon rythme de vie", mine: "votre rythme de vie" },
];

export const IMPORTANCE_LABELS = ["", "Pas important", "Secondaire", "Moyen", "Important", "Essentiel"] as const;
export const APPORT_LABELS = ["", "Pas du tout", "Peu", "En partie", "Bien", "Pleinement"] as const;

export type LeaveOrStayQuestion =
  | { n: number; part: 0 | 1 | 2; kind: "scale"; text: string; value?: ValueKey }
  | { n: 25; part: 3; kind: "magic"; text: string; hint: string }
  | { n: 26; part: 3; kind: "linkedin"; text: string; hint: string };

const SCALE_TEXTS: string[] = [
  // 1 · Ce qui compte pour vous (repris du test des valeurs de Rebond)
  "Prendre mes propres décisions au travail est essentiel pour moi.",
  "J'ai besoin de savoir que mon emploi est stable et sécurisé.",
  "Je m'épanouis quand je peux exprimer ma créativité dans mon travail.",
  "Atteindre des objectifs ambitieux me motive profondément.",
  "Les relations avec mes collègues sont très importantes pour moi.",
  "L'équilibre entre ma vie professionnelle et personnelle est une priorité.",
  "Je veux que mon travail ait un impact positif sur la société.",
  "Apprendre de nouvelles compétences est essentiel pour moi.",
  // 2 · Ce que votre poste vous apporte (miroir des questions 1 à 8)
  "Dans mon poste actuel, je prends mes propres décisions.",
  "Mon emploi actuel me paraît stable et sécurisé.",
  "Dans mon poste actuel, je peux proposer et tester mes idées.",
  "On reconnaît ce que j'accomplis dans mon poste actuel.",
  "Je m'entends bien avec mes collègues et mon manager.",
  "Mon poste actuel me laisse du temps pour ma vie personnelle.",
  "Mon travail actuel a du sens pour moi.",
  "J'apprends encore des choses nouvelles dans mon poste actuel.",
  // 3 · Votre situation
  "Mon travail abîme ma santé ou mon moral.",
  "J'aime toujours mon métier, quelle que soit l'entreprise.",
  "J'ai déjà dit à mon manager ce qui ne me convient pas.",
  "Je pense que les choses peuvent changer dans mon entreprise.",
  "Mon entreprise est en bonne santé et a de l'avenir.",
  "Mon entreprise me permet de rester à jour, notamment sur l'IA.",
  "Je me sens capable de prendre un poste plus élevé.",
  "L'idée de chercher un emploi me décourage.",
];

export const LEAVE_OR_STAY_QUESTIONS: LeaveOrStayQuestion[] = [
  ...SCALE_TEXTS.map((text, i): LeaveOrStayQuestion => ({
    n: i + 1,
    part: i < 8 ? 0 : i < 16 ? 1 : 2,
    kind: "scale",
    text,
    value: i < 16 ? VALUE_QUESTION_ORDER[i % 8] : undefined,
  })),
  {
    n: 25, part: 3, kind: "magic",
    text: "Si vous aviez une baguette magique, que changeriez-vous en premier ?",
    hint: "Choisissez ce qui changerait le plus votre quotidien.",
  },
  {
    n: 26, part: 3, kind: "linkedin",
    text: "Votre profil LinkedIn",
    hint: "Facultatif. Avec lui, on vous compare au marché, du salaire aux offres et aux entreprises qui recrutent.",
  },
];
export const LEAVE_OR_STAY_QUESTION_COUNT = LEAVE_OR_STAY_QUESTIONS.length;

// ---------------------------------------------------------------------------------------------
// Réponses et calcul
// ---------------------------------------------------------------------------------------------

export interface LeaveOrStayAnswers {
  /** Réponses 1 à 5 aux questions 1 à 24 (index 0 = question 1). */
  scale: number[];
  magic: MagicWand;
  /** Q26 : profil LinkedIn donné ou non. L'identifiant du profil choisi est envoyé à part (`LeaveOrStayLinkedin`). */
  linkedin: boolean;
}

/** Expérience simulée quand le LinkedIn est donné, tant que la lecture du profil n'est pas branchée. */
export const SIMULATED_LINKEDIN_YEARS = 6;

export interface ValueRow {
  key: ValueKey;
  importance: number;
  apport: number;
  gap: number;
  status: "weak" | "strong" | null;
}

export interface LeaveOrStayDiagnosis {
  verdict: Verdict;
  /** Étapes franchies, dans l'ordre. La dernière est celle qui a donné le verdict. */
  steps: StepId[];
  /** Les 8 valeurs triées par importance. */
  rows: ValueRow[];
  /** Points faibles du poste (écart ≥ 2), du plus important au moins important. */
  gaps: ValueKey[];
  /** Points forts du poste (importance ≥ 4 et apport ≥ importance). */
  strengths: ValueKey[];
  /** Les valeurs les plus importantes (les 3 premières, ex aequo compris). */
  topValues: ValueKey[];
  familyTotals: Record<Family, number>;
  family: Family | null;
  /** Q24 ≥ 4 : on ajoute l'encart « Chercher un emploi s'apprend ». */
  support: boolean;
}

const q = (answers: LeaveOrStayAnswers, n: number) => answers.scale[n - 1];
const MAGIC_FAMILY: Record<MagicWand, Family> = {
  salaire: "poste", poste: "poste", metier: "metier", entreprise: "entreprise", manager: "entreprise", rythme: "entreprise",
};
const FAMILY_FALLBACK: Family[] = ["poste", "entreprise", "metier"];

export function isFixableInHouse(answers: LeaveOrStayAnswers) {
  return (q(answers, 19) + q(answers, 20)) / 2 >= 3.5 && (q(answers, 21) + q(answers, 22)) / 2 >= 3;
}

export function diagnoseLeaveOrStay(answers: LeaveOrStayAnswers): LeaveOrStayDiagnosis {
  const rows: ValueRow[] = VALUE_QUESTION_ORDER.map((key, i) => {
    const importance = answers.scale[i];
    const apport = answers.scale[i + 8];
    const gap = importance - apport;
    const status = gap >= 2 ? "weak" : importance >= 4 && apport >= importance ? "strong" : null;
    return { key, importance, apport, gap, status };
  });
  const statusRank = (row: ValueRow) => row.status === "weak" ? 0 : row.status === "strong" ? 1 : 2;
  rows.sort((a, b) => b.importance - a.importance || statusRank(a) - statusRank(b) || b.gap - a.gap
    || VALUE_DISPLAY_ORDER.indexOf(a.key) - VALUE_DISPLAY_ORDER.indexOf(b.key));

  const gaps = rows.filter(row => row.status === "weak").map(row => row.key);
  const strengths = rows.filter(row => row.status === "strong").map(row => row.key);
  const threshold = rows[2].importance;
  const topValues = rows.filter(row => row.importance >= threshold).map(row => row.key);
  const familyTotals: Record<Family, number> = { metier: 0, poste: 0, entreprise: 0 };
  for (const row of rows) familyTotals[LEAVE_OR_STAY_VALUES[row.key].family] += Math.max(0, row.gap);
  const support = q(answers, 24) >= 4;
  const base = { rows, gaps, strengths, topValues, familyTotals, support };
  const steps: StepId[] = ["urgency"];
  const done = (verdict: Verdict, family: Family | null = null): LeaveOrStayDiagnosis =>
    ({ ...base, verdict, steps, family });

  // 1 · L'urgence
  if (q(answers, 17) >= 4) return done("protect");

  // 2 · Les écarts sur les valeurs les plus importantes
  steps.push("gaps");
  if (!rows.some(row => topValues.includes(row.key) && row.gap >= 2)) return done("stay");

  // La famille au plus gros total d'écart choisit la branche. La baguette magique départage.
  const max = Math.max(...Object.values(familyTotals));
  const tied = FAMILY_FALLBACK.filter(family => familyTotals[family] === max);
  const wished = MAGIC_FAMILY[answers.magic];
  const family = tied.includes(wished) ? wished : tied[0];

  // 3 · Le métier
  steps.push("job");
  if (family === "metier" && q(answers, 18) <= 2) return done("change-job", family);
  if (family === "entreprise") return done("leave", family);

  // 4 · Réglable là où vous êtes
  steps.push("fixable");
  if (isFixableInHouse(answers)) return done("negotiate", family);

  // 5 · Monter d'un cran
  steps.push("ambition");
  if (q(answers, 23) <= 2 && answers.magic !== "poste" && answers.magic !== "salaire") return done("leave", family);

  // 6 · Le marché
  steps.push("market");
  return done(answers.linkedin ? "step-up" : "wait", family);
}

// ---------------------------------------------------------------------------------------------
// Texte du rapport
// ---------------------------------------------------------------------------------------------

/** Texte avec des passages en gras. */
export type Rich = Array<string | { b: string }>;

export interface LeaveOrStayReport {
  /** Nom court du verdict, dans l'arbre. */
  name: string;
  headline: string;
  summary: string;
  valuesLead: Rich;
  reasoning: Rich[];
  actions: { intro: string; steps: { title: string; text: string }[]; sayLabel: string; say: string };
  salary: { title: string; kicker: string; bullets: string[]; button: string };
  ifNothing: { title: string; paragraphs: string[] };
  masterclass: { question: string; answer: string };
  finalCta: string;
  /** Date de refaire le point, en toutes lettres (« 14 mars »). */
  deadline: string;
}

export const VERDICT_NAMES: Record<Verdict, string> = {
  protect: "Prenez soin de vous en premier",
  stay: "Restez, votre poste vous va",
  "change-job": "Explorez un autre métier",
  negotiate: "Restez et négociez, avec une date limite",
  leave: "Regardez ce qui se fait ailleurs",
  "step-up": "Visez une évolution de carrière",
  wait: "Attendez, préparez le cran au-dessus",
};

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** Aujourd'hui + 3 mois, en restant dans le bon mois (30 novembre → 28 ou 29 février). */
export function leaveOrStayDeadline(from: Date) {
  const target = new Date(from.getFullYear(), from.getMonth() + 3, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(from.getDate(), lastDay));
  return target;
}
export function formatFrenchDay(date: Date) {
  const day = date.getDate();
  return `${day === 1 ? "1er" : day} ${MONTHS[date.getMonth()]}`;
}

const COUNT_WORDS = ["Aucune", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit"];
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export function joinFr(items: string[], last = "et") {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${last} ${items[items.length - 1]}`;
}
const scaleAnswer = (value: number) => SCALE_OPTIONS[value - 1].label.toLowerCase();
const magicMine = (magic: MagicWand) => MAGIC_OPTIONS.find(option => option.value === magic)!.mine;
const nouns = (keys: ValueKey[]) => keys.map(key => LEAVE_OR_STAY_VALUES[key].noun.text);
/** « vous convient » / « vous conviennent ». */
const plural = (count: number, one: string, many: string) => count > 1 ? many : one;
/** « Ne le perdez pas », « Ne la perdez pas », « Ne les perdez pas ». */
const pronoun = (keys: ValueKey[]) => keys.length > 1 ? "les" : LEAVE_OR_STAY_VALUES[keys[0]].noun.fem ? "la" : "le";

function gapAdjective(rows: ValueRow[], count: number) {
  if (rows.every(row => row.importance === 5)) return plural(count, "essentielle pour vous", "essentielles pour vous");
  if (rows.every(row => row.importance >= 4)) return plural(count, "importante pour vous", "importantes pour vous");
  return plural(count, "qui compte pour vous", "qui comptent pour vous");
}

function gapLevel(rows: ValueRow[], count: number) {
  const them = count > 1 ? "les" : "l'";
  const sep = count > 1 ? " " : "";
  const level = rows.every(row => row.apport === rows[0].apport) ? rows[0].apport : 0;
  if (level === 1) return `ne vous ${them}${sep}apporte pas du tout`;
  if (level === 2) return `ne vous ${them}${sep}apporte que peu`;
  if (level === 3) return `ne vous ${them}${sep}apporte qu'en partie`;
  return `ne vous ${them}${sep}apporte pas assez`;
}

function gapJudgement(rows: ValueRow[], count: number) {
  const one = count === 1;
  if (rows.every(row => row.importance === 5)) return one ? "Vous la jugez essentielle" : "Vous les jugez essentielles";
  if (rows.every(row => row.importance >= 4)) return one ? "Vous la jugez importante" : "Vous les jugez importantes";
  return one ? "Elle compte pour vous" : "Elles comptent pour vous";
}

/** « Deux choses essentielles pour vous manquent dans votre poste ». */
function gapHeadline(d: LeaveOrStayDiagnosis) {
  const rows = d.rows.filter(row => row.status === "weak");
  const count = rows.length;
  return `${COUNT_WORDS[count] ?? count} ${plural(count, "chose", "choses")} ${gapAdjective(rows, count)} ${plural(count, "manque", "manquent")} dans votre poste`;
}

function asks(d: LeaveOrStayDiagnosis) {
  return d.gaps.slice(0, 2).map(key => LEAVE_OR_STAY_VALUES[key]);
}

function buildValuesLead(d: LeaveOrStayDiagnosis): Rich {
  const lead: Rich = [];
  const strengths = nouns(d.strengths);
  if (d.gaps.length) {
    lead.push(`${gapHeadline(d)}. Vous avez besoin `);
    d.gaps.forEach((key, i) => {
      const need = LEAVE_OR_STAY_VALUES[key].need;
      const head = need.startsWith("d'") ? "d'" : "de ";
      if (i > 0) lead.push(i === d.gaps.length - 1 ? " et " : ", ");
      lead.push(head, { b: need.slice(head.length) });
    });
    lead.push(".");
    if (strengths.length) {
      lead.push(` En revanche, ${joinFr(strengths)} ${plural(strengths.length, "vous convient", "vous conviennent")}. Ne ${pronoun(d.strengths)} perdez pas.`);
    }
  } else {
    lead.push("Votre poste vous apporte l'essentiel de ce qui compte pour vous.");
    if (strengths.length) lead.push(` ${cap(joinFr(strengths))} ${plural(strengths.length, "vous convient", "vous conviennent")} particulièrement. Ne ${pronoun(d.strengths)} perdez pas.`);
  }
  return lead;
}

function buildReasoning(d: LeaveOrStayDiagnosis, a: LeaveOrStayAnswers, deadline: string): Rich[] {
  const paragraphs: Rich[] = [];
  const decisive = (step: StepId) => d.steps[d.steps.length - 1] === step;
  const gapRows = d.rows.filter(row => row.status === "weak");
  const gapNouns = nouns(d.gaps);
  const lovesJob = q(a, 18) >= 3;

  for (const step of d.steps) {
    if (step === "urgency") {
      const answer = scaleAnswer(q(a, 17));
      paragraphs.push(decisive(step)
        ? [{ b: "Votre travail vous abîme." }, ` Vous avez répondu « ${answer} » à « mon travail abîme ma santé ou mon moral ». Votre santé passe avant le reste de ce diagnostic.`]
        : [{ b: "Votre travail ne vous abîme pas." }, ` À « mon travail abîme ma santé ou mon moral », vous avez répondu « ${answer} ». Rien ne vous oblige donc à partir vite. Vous pouvez prendre le temps de bien décider.`]);
    }
    if (step === "gaps") {
      if (decisive(step)) {
        const top = nouns(d.topValues);
        const which = top.length <= 3
          ? `Sur vos ${top.length} valeurs les plus importantes, ${joinFr(top)},`
          : `Sur les valeurs qui comptent le plus pour vous, comme ${joinFr(top.slice(0, 3))},`;
        paragraphs.push([{ b: "Votre poste vous apporte ce qui compte pour vous." },
          ` ${which} votre poste vous apporte ce que vous en attendez. Votre malaise ne vient pas de là.`]);
      } else {
        const count = d.gaps.length;
        const needs = joinFr(d.gaps.map(key => LEAVE_OR_STAY_VALUES[key].need));
        const rest = nouns(d.strengths);
        paragraphs.push([{ b: `${gapHeadline(d)}.` },
          ` Vous avez besoin ${needs}. ${gapJudgement(gapRows, count)}, et votre poste ${gapLevel(gapRows, count)}.`
          + (rest.length ? ` Le reste tient. ${cap(joinFr(rest))} ${plural(rest.length, "vous convient", "vous conviennent")}.` : "")]);
      }
    }
    if (step === "job") {
      const they = plural(gapNouns.length, "dépend", "dépendent");
      if (d.verdict === "change-job") {
        paragraphs.push([{ b: "Ce qui vous manque, c'est votre métier qui ne l'offre pas." },
          ` ${cap(joinFr(gapNouns))} ${plural(gapNouns.length, "vous manque", "vous manquent")}, et vous doutez d'aimer encore votre métier. Changer d'entreprise pour le même poste ne réglerait rien.`]);
      } else if (d.family === "entreprise") {
        paragraphs.push([{ b: "Ces manques tiennent à votre entreprise, pas à votre métier." },
          (lovesJob ? " Vous aimez toujours votre métier, quelle que soit l'entreprise." : "")
          + ` ${cap(joinFr(gapNouns))} ${they} de l'entreprise où vous travaillez. Un autre employeur peut vous ${plural(gapNouns.length, "l'apporter", "les apporter")} dans le même métier.`]);
      } else if (d.family === "metier") {
        paragraphs.push([{ b: "Ces manques ne remettent pas en cause votre métier." },
          " Vous aimez toujours votre métier, quelle que soit l'entreprise. Changer de métier ne réglerait donc rien. Reste à savoir si votre poste peut vous apporter ce qui manque."]);
      } else {
        paragraphs.push([{ b: "Ces manques tiennent à votre poste, pas à votre métier." }, lovesJob
          ? " Vous aimez toujours votre métier, quelle que soit l'entreprise. Changer de métier ne réglerait donc rien."
          : " Vous doutez d'aimer encore votre métier, mais ce qui vous manque dépend surtout de votre poste. Changer de métier ne réglerait donc pas l'essentiel."]);
      }
    }
    if (step === "fixable") {
      if (decisive(step)) {
        const who = q(a, 20) >= 4
          ? "les choses peuvent changer dans votre entreprise, et qu'elle a de l'avenir"
          : "votre manager peut agir, et que votre entreprise a de l'avenir";
        paragraphs.push([{ b: "Ils peuvent se régler là où vous êtes." },
          ` Vous pensez que ${who}. ${cap(joinFr(asks(d).map(value => value.ask)))}, c'est ce qu'un manager peut accorder sans bouleverser l'organisation.`]);
      } else {
        const reasons: string[] = [];
        if (q(a, 19) <= 2) reasons.push("votre manager ne sait pas ce qui vous manque");
        if (q(a, 20) <= 2) reasons.push("vous ne croyez pas que ça changera");
        if (q(a, 21) <= 2) reasons.push("votre entreprise traverse une période difficile");
        if (q(a, 22) <= 2) reasons.push(q(a, 21) <= 2
          ? "elle ne vous permet pas de rester à jour, notamment sur l'IA"
          : "votre entreprise ne vous permet pas de rester à jour, notamment sur l'IA");
        paragraphs.push([{ b: "Difficile de régler ça là où vous êtes." }, reasons.length
          ? ` ${cap(joinFr(reasons.slice(0, 3)))}.`
          : " Vous doutez que votre manager puisse agir, ou que votre entreprise vous en donne les moyens."]);
      }
    }
    if (step === "ambition") {
      if (decisive(step)) {
        paragraphs.push([{ b: "Vous ne cherchez pas à monter, mais à être mieux ailleurs." },
          ` Votre baguette magique change ${magicMine(a.magic)}. Le même métier, dans une entreprise qui vous convient mieux, réglera l'essentiel.`]);
      } else {
        const ready = q(a, 23) >= 3;
        const wand = a.magic === "poste" || a.magic === "salaire";
        const body = ready && wand
          ? ` Vous vous sentez capable de prendre un poste plus élevé, et votre baguette magique change ${magicMine(a.magic)}.`
          : ready ? " Vous vous sentez capable de prendre un poste plus élevé."
            : ` Votre baguette magique change ${magicMine(a.magic)}, même si vous hésitez encore à viser plus haut.`;
        paragraphs.push([{ b: "Vous avez envie de monter d'un cran." }, body]);
      }
    }
    if (step === "market") {
      paragraphs.push(a.linkedin
        ? [{ b: "Le marché vous suit." }, ` Avec vos ${SIMULATED_LINKEDIN_YEARS} ans d'expérience, votre expérience correspond à ce que demandent les offres du poste au-dessus du vôtre.`]
        : [{ b: "Le marché ne vous suit pas encore." }, " Sans votre profil LinkedIn, on ne peut pas vérifier que vous avez ce que demandent les offres du poste au-dessus. Ces offres demandent souvent une expérience d'encadrement, qu'il vaut mieux acquérir avant de partir."]);
    }
  }
  paragraphs.push(conclusion(d, deadline));
  return paragraphs;
}

function conclusion(d: LeaveOrStayDiagnosis, deadline: string): Rich {
  switch (d.verdict) {
    case "protect":
      return [{ b: "Rester sans rien changer vous exposerait davantage." }, ` Aucun poste ne vaut votre santé. Parlez-en à votre médecin cette semaine, puis refaites ce diagnostic le ${deadline}, une fois la pression retombée.`];
    case "stay": {
      const top = nouns(d.topValues.slice(0, 3));
      return [{ b: "Partir maintenant vous ferait perdre ce qui vous convient." }, ` Un autre poste ne vous garantit pas ${joinFr(top)}. Refaites ce diagnostic le ${deadline} pour vérifier que rien n'a bougé.`];
    }
    case "change-job":
      return [{ b: "Changer seulement d'entreprise vous ferait perdre du temps." }, ` Vous retrouveriez le même manque dans le même métier. Commencez par trouver vers quel métier aller, puis refaites ce diagnostic le ${deadline}.`];
    case "negotiate": {
      const kept = d.strengths.length ? joinFr(nouns(d.strengths)) : "un poste qui vous convient en partie";
      return [{ b: "Partir maintenant serait prendre un risque inutile." }, ` Vous quitteriez ${kept} pour un problème qui a peut-être une solution sur place. Demandez d'abord, avec une date limite. Si rien ne bouge au ${deadline}, vous saurez que la porte est fermée.`];
    }
    case "leave":
      return [{ b: "Rester en espérant que ça change vous userait." }, ` Ce qui vous manque dépend de votre entreprise, et elle ne changera sans doute pas pour vous. Regardez dès maintenant ce qui se fait ailleurs, et faites le point le ${deadline}.`];
    case "step-up":
      return [{ b: "Attendre une promotion qui ne vient pas vous ferait perdre du temps." }, ` Vous semblez prêt pour une évolution de carrière, et votre entreprise ne vous la propose pas aujourd'hui. Regardez ce qui se fait ailleurs et faites le point le ${deadline}.`];
    case "wait":
      return [{ b: "Partir maintenant vous ferait viser trop tôt." }, ` Sans expérience d'encadrement, vous risquez de retrouver le même poste ailleurs. Profitez de votre poste actuel pour l'acquérir, et refaites ce diagnostic le ${deadline}.`];
  }
}

function headline(d: LeaveOrStayDiagnosis) {
  switch (d.verdict) {
    case "protect": return "On vous conseille de prendre soin de vous en premier, et d'en parler à votre médecin. Le reste pourra se décider ensuite.";
    case "stay": return "On vous conseille de rester dans votre entreprise, car votre poste vous apporte ce qui compte pour vous.";
    case "change-job": return "On vous conseille de regarder vers un autre métier, et de commencer par trouver lequel avec le test RIASEC.";
    case "negotiate": return `On vous conseille de rester dans votre entreprise, et de demander à votre manager ${joinFr(asks(d).map(value => value.ask))}.`;
    case "leave": {
      const where = d.gaps.slice(0, 2).map(key => LEAVE_OR_STAY_VALUES[key].where.text);
      return `On vous conseille de regarder ce qui se fait ailleurs pour votre métier. Dans une entreprise où ${joinFr(where)} ${plural(where.length, "vous convient", "vous conviennent")} mieux, vous évolueriez sans doute plus vite.`;
    }
    case "step-up": return "Vous semblez prêt pour une évolution de carrière. On vous conseille de regarder aussi ce que proposent d'autres entreprises, l'évolution y est souvent plus rapide.";
    case "wait": return "On vous conseille de rester encore 1 à 2 ans, le temps d'acquérir l'expérience d'encadrement qui vous manque pour le poste au-dessus.";
  }
}

function summary(d: LeaveOrStayDiagnosis, a: LeaveOrStayAnswers, deadline: string) {
  const pains = joinFr(d.gaps.slice(0, 3).map(key => LEAVE_OR_STAY_VALUES[key].pain));
  const strengths = nouns(d.strengths);
  switch (d.verdict) {
    case "protect":
      return "Votre travail pèse sur votre santé ou votre moral. Avant toute question de carrière, c'est votre priorité. Votre médecin peut vous aider à souffler, et le reste se décidera ensuite.";
    case "stay":
      return `Votre poste vous apporte ce qui compte le plus pour vous. Si un malaise persiste, il vient d'ailleurs, ou il passera. Gardez ce que vous avez, et refaites le point le ${deadline}.`;
    case "change-job":
      return "Ce qui vous manque tient à votre métier lui-même. Vous doutez de vouloir le continuer, et changer d'entreprise ne réglerait rien. Trouvez d'abord vers quel métier aller, puis préparez la transition.";
    case "negotiate": {
      const likes = q(a, 18) >= 3
        ? strengths.length ? `Vous aimez votre métier. ${cap(joinFr(strengths))} ${plural(strengths.length, "vous convient", "vous conviennent")}. ` : "Vous aimez votre métier. "
        : strengths.length ? `${cap(joinFr(strengths))} ${plural(strengths.length, "vous convient", "vous conviennent")}. ` : "";
      const count = Math.min(2, d.gaps.length);
      const after = a.linkedin ? "regardez le poste au-dessus dans d'autres entreprises" : "regardez ce qui se fait ailleurs";
      return `${likes}Ce qui vous pèse, c'est ${joinFr(d.gaps.slice(0, 2).map(key => LEAVE_OR_STAY_VALUES[key].pain))}. ${COUNT_WORDS[count]} ${plural(count, "chose", "choses")} que votre manager peut changer, et vous pensez qu'il le peut. Donnez-lui jusqu'au ${deadline}. Sans réponse concrète, ${after}.`;
    }
    case "leave": {
      const where = d.gaps.slice(0, 2).map(key => LEAVE_OR_STAY_VALUES[key].where.text);
      return `Ce qui vous pèse, c'est ${pains}. Le même métier, dans une entreprise où ${joinFr(where)} ${plural(where.length, "vous convient", "vous conviennent")} mieux, vous rendra ce qui vous manque.`;
    }
    case "step-up":
      return "Vous avez envie de monter, et votre expérience correspond à ce que demandent les offres du poste au-dessus. Votre entreprise ne semble pas vous proposer cette évolution pour l'instant. D'autres entreprises le feront peut-être plus vite.";
    case "wait":
      return "Vous avez envie de monter, mais votre entreprise ne vous offrira pas cette évolution de sitôt. Avant de la chercher ailleurs, prenez le temps d'acquérir l'expérience d'encadrement que demandent les offres du poste au-dessus.";
  }
}

function actions(d: LeaveOrStayDiagnosis, deadline: string): LeaveOrStayReport["actions"] {
  const inThreeMonths = `Dans trois mois, le ${deadline}`;
  switch (d.verdict) {
    case "protect":
      return {
        intro: "Votre santé passe avant votre carrière. Trois gestes suffisent pour reprendre la main dès cette semaine.",
        steps: [
          { title: "Cette semaine", text: "Prenez rendez-vous avec votre médecin traitant et dites-lui ce que vous vivez au travail." },
          { title: "Dans la foulée", text: "Demandez une visite à la médecine du travail. Elle est confidentielle, et votre employeur n'en connaît pas le contenu." },
          { title: inThreeMonths, text: "Refaites ce diagnostic, une fois la pression retombée, pour décider de la suite." },
        ],
        sayLabel: "Ce que vous pouvez dire à votre médecin.",
        say: "« Mon travail me pèse au point de m'empêcher de dormir et de profiter du reste. J'ai besoin de souffler avant de décider quoi que ce soit. »",
      };
    case "stay":
      return {
        intro: "Votre poste vous convient. Gardez-le, et continuez à progresser sans tout remettre en jeu.",
        steps: [
          { title: "Cette semaine", text: "Notez ce qui vous plaît dans votre poste, pour vous en souvenir les jours plus difficiles." },
          { title: "À votre prochain entretien annuel", text: "Demandez ce qui vous ferait progresser encore, sans changer de poste." },
          { title: inThreeMonths, text: "Refaites ce diagnostic pour vérifier que rien n'a bougé." },
        ],
        sayLabel: "Ce que vous pouvez dire à votre manager.",
        say: "« Je me sens bien dans mon poste et j'aimerais y rester. Qu'est-ce qui me ferait progresser encore, selon toi ? »",
      };
    case "change-job":
      return {
        intro: "Avant de changer quoi que ce soit, trouvez vers quel métier aller. Un changement de métier réussi se prépare depuis votre poste actuel.",
        steps: [
          { title: "Cette semaine", text: "Passez le test RIASEC pour repérer les métiers qui correspondent à vos intérêts." },
          { title: "Ce mois-ci", text: `Parlez à deux personnes qui exercent le métier qui vous attire, pour vérifier qu'il vous apporte ${joinFr(nouns(d.gaps.slice(0, 2)))}.` },
          { title: inThreeMonths, text: "Choisissez votre métier cible et la formation qui vous y mène." },
        ],
        sayLabel: "Ce que vous pouvez leur demander.",
        say: "« Qu'est-ce qui vous plaît le plus dans votre métier, et qu'est-ce qui vous a surpris en y arrivant ? »",
      };
    case "negotiate": {
      const wanted = asks(d);
      const count = wanted.length;
      const painFirst = LEAVE_OR_STAY_VALUES[d.gaps[0]].painFirst;
      return {
        intro: "Avant de regarder ailleurs, demandez à votre manager ce qui vous manque. Une demande vague n'obtient rien. Une demande précise, avec une date, obtient une réponse. Voici comment vous y prendre.",
        steps: [
          { title: "Cette semaine", text: "Demandez un rendez-vous à votre manager pour parler de vos 2 prochaines années." },
          { title: "Au rendez-vous", text: `Arrivez avec ${count > 1 ? "deux demandes précises" : "une demande précise"}, ${joinFr(wanted.map(value => value.ask))}. Évitez le « j'aimerais évoluer », trop vague pour obtenir quoi que ce soit.` },
          { title: inThreeMonths, text: "Faites le point sur ce que vous avez obtenu." },
        ],
        sayLabel: "Ce que vous pouvez lui dire.",
        say: `« J'aime mon poste, mais ${painFirst}. J'aimerais ${joinFr(wanted.map(value => value.askFirst))}. Qu'est-ce qui me manque pour ça, selon toi ? »`,
      };
    }
    case "leave": {
      const whereList = d.gaps.slice(0, 2).map(key => LEAVE_OR_STAY_VALUES[key].where.text);
      const where = joinFr(whereList);
      return {
        intro: `Votre métier n'est pas en cause. Regardez du côté des entreprises où ${where} ${plural(whereList.length, "vous convient", "vous conviennent")}, et vérifiez-le avant de signer.`,
        steps: [
          { title: "Cette semaine", text: "Mettez votre CV et votre LinkedIn à jour avec vos dernières réussites." },
          { title: "Ce mois-ci", text: "Repérez dix entreprises qui recrutent votre métier, et postulez aux offres qui vous correspondent." },
          { title: "En entretien", text: `Posez des questions sur ${where} pour vérifier que ce sera mieux qu'aujourd'hui.` },
        ],
        sayLabel: "Ce que vous pouvez demander en entretien.",
        say: "« À quoi ressemble une semaine type dans ce poste, et qu'est-ce qui donne envie aux gens de rester dans votre équipe ? »",
      };
    }
    case "step-up":
      return {
        intro: "Vous semblez prêt pour une évolution de carrière. Regardez les postes au-dessus du vôtre, chez vous comme ailleurs, sans attendre une promotion qui tarde.",
        steps: [
          { title: "Cette semaine", text: "Réécrivez votre CV autour de vos résultats et des responsabilités que vous avez déjà prises." },
          { title: "Ce mois-ci", text: "Postulez aux offres du poste au-dessus du vôtre, même si vous ne cochez pas toutes les cases." },
          { title: "En entretien", text: "Racontez un projet que vous avez mené de bout en bout, avec un chiffre à la clé." },
        ],
        sayLabel: "Ce que vous pouvez dire en entretien.",
        say: "« Dans mon poste actuel, je fais déjà une partie de ce travail. Je cherche aujourd'hui à le faire avec un périmètre et des responsabilités plus larges. »",
      };
    case "wait":
      return {
        intro: "Le poste au-dessus demande souvent une expérience d'encadrement. Acquérez-la dans votre poste actuel, puis regardez les postes au-dessus, chez vous comme ailleurs.",
        steps: [
          { title: "Cette semaine", text: "Demandez à votre manager d'encadrer un stagiaire, un nouvel arrivant ou un petit projet." },
          { title: "Dans les 6 prochains mois", text: "Prenez en charge une mission transverse qui vous fait travailler avec d'autres équipes." },
          { title: inThreeMonths, text: "Refaites ce diagnostic avec votre LinkedIn pour savoir si le marché vous suit." },
        ],
        sayLabel: "Ce que vous pouvez dire à votre manager.",
        say: "« J'aimerais prendre plus de responsabilités dans les mois qui viennent. Est-ce que je pourrais encadrer le prochain stagiaire, ou piloter un petit projet ? »",
      };
  }
}

const SALARY_TITLES: Record<Verdict, { title: string; kicker: string; button: string }> = {
  protect: { title: "Connaissez votre valeur sur le marché", kicker: "Un chiffre précis vous aide à y voir clair pour la suite.", button: "Estimer mon salaire" },
  stay: { title: "Vérifiez que votre salaire suit", kicker: "Un poste qui vous va mérite aussi un salaire à votre valeur.", button: "Estimer mon salaire" },
  "change-job": { title: "Sachez ce que vaut votre expérience", kicker: "Un changement de métier se prépare aussi avec un chiffre.", button: "Estimer mon salaire" },
  negotiate: { title: "La reconnaissance passe aussi par un salaire à votre valeur", kicker: "Au rendez-vous, un chiffre précis pèse plus qu'une impression.", button: "Estimer mon salaire avant le rendez-vous" },
  leave: { title: "Visez le bon salaire dans votre prochaine entreprise", kicker: "En entretien, un chiffre précis pèse plus qu'une impression.", button: "Estimer mon salaire avant mes entretiens" },
  "step-up": { title: "Visez le salaire du poste au-dessus", kicker: "Changer d'entreprise est le meilleur moment pour augmenter votre salaire.", button: "Estimer mon salaire avant mes entretiens" },
  wait: { title: "Suivez ce que vous valez pendant que vous progressez", kicker: "Chaque nouvelle responsabilité compte au moment de négocier.", button: "Estimer mon salaire" },
};

function ifNothing(d: LeaveOrStayDiagnosis, a: LeaveOrStayAnswers, deadline: string): LeaveOrStayReport["ifNothing"] {
  const lastResort = "Un seul cas doit vous faire regarder ailleurs sans attendre cette date. Si votre entreprise annonce un plan social ou un rachat, regardez tout de suite les offres pour votre poste.";
  switch (d.verdict) {
    case "negotiate":
      return {
        title: "Et si rien ne bouge ?",
        paragraphs: [
          `On vous conseille de vous donner trois mois, jusqu'au ${deadline}. C'est un délai raisonnable pour qu'un manager vous accorde ${joinFr(asks(d).map(value => value.ask), "ou")}. Au-delà, sans réponse concrète, la porte est sans doute fermée.`,
          a.linkedin
            ? `Dans ce cas, notre conseil change. Avec vos ${SIMULATED_LINKEDIN_YEARS} ans d'expérience, vous semblez prêt pour viser le poste au-dessus, dans une autre entreprise. Les offres de Rebond vous montrent qui recrute dès aujourd'hui.`
            : "Dans ce cas, notre conseil change. Visez le même poste, ou le poste au-dessus, dans une autre entreprise. Les offres de Rebond vous montrent qui recrute dès aujourd'hui.",
          lastResort,
        ],
      };
    case "wait":
      return {
        title: "Et si rien ne bouge ?",
        paragraphs: [
          `On vous conseille de vous donner jusqu'au ${deadline} pour obtenir une première expérience d'encadrement. Un stagiaire, un nouvel arrivant ou un petit projet suffisent pour commencer.`,
          "Si votre manager refuse ou repousse sans cesse, notre conseil change. Cherchez alors un poste équivalent dans une entreprise qui vous laissera monter.",
          lastResort,
        ],
      };
    case "protect":
      return {
        title: "Et ensuite ?",
        paragraphs: [
          "Une fois la pression retombée, refaites ce diagnostic. Vos réponses seront plus justes, et le verdict aussi.",
          "Si votre médecin vous arrête, ce temps vous appartient. Ne cherchez pas un nouveau poste dans l'urgence, au risque de retrouver la même situation.",
          "Si votre santé tient mais que rien ne change au travail, préparez votre départ sans précipitation. Un départ préparé vous laisse choisir votre prochain poste.",
        ],
      };
    case "stay":
      return {
        title: "Et si ça change ?",
        paragraphs: [
          `Un poste qui vous convient aujourd'hui peut changer avec un nouveau manager, une réorganisation ou un rachat. Refaites ce diagnostic le ${deadline}, ou dès que quelque chose bouge.`,
          "Si un point fort de votre poste disparaît, notre conseil peut changer. Le diagnostic vous dira alors s'il faut négocier ou regarder ailleurs.",
          "Un seul cas doit vous faire chercher sans attendre. Si votre entreprise annonce un plan social ou un rachat, préparez tout de suite un plan B.",
        ],
      };
    case "change-job":
      return {
        title: "Et si vous hésitez ?",
        paragraphs: [
          "Changer de métier fait peur. Vous n'avez pas à tout décider maintenant. Le test RIASEC vous donne une première piste en 10 minutes.",
          "Gardez votre poste le temps de préparer la suite. Une formation ou une première mission dans le nouveau métier se prépare mieux avec un salaire qui tombe chaque mois.",
          "Un seul cas doit vous faire avancer plus vite. Si votre entreprise annonce un plan social, renseignez-vous sur les aides à la reconversion auxquelles il vous donne droit.",
        ],
      };
    case "leave":
      return {
        title: "Et si vous ne trouvez pas tout de suite ?",
        paragraphs: [
          "Une recherche d'emploi prend souvent plusieurs mois. Restez en poste pendant ce temps. Vous négocierez en position de force.",
          `Si vous n'avez aucun entretien au ${deadline}, revoyez votre CV et les offres visées. Le blocage vient plus souvent de la façon de présenter votre parcours que du parcours lui-même.`,
          "Un seul cas doit vous faire changer de rythme. Si votre santé commence à en souffrir, parlez-en à votre médecin avant tout.",
        ],
      };
    case "step-up":
      return {
        title: "Et si le poste au-dessus tarde ?",
        paragraphs: [
          "Viser plus haut demande souvent plus de candidatures. Comptez quelques semaines avant les premiers entretiens.",
          `Si vous n'avez aucun entretien au ${deadline}, notre conseil change. Visez alors le même poste dans une entreprise plus grande, où l'évolution viendra plus vite.`,
          "Pendant ce temps, restez en poste. Vous négocierez votre prochain salaire en position de force.",
        ],
      };
  }
}

const MASTERCLASS: Record<Verdict, { question: string; answer: string }> = {
  protect: { question: "Préparez la suite à votre rythme", answer: "Quand vous irez mieux, Valérie vous aide à rebondir." },
  stay: { question: "Continuez à progresser dans votre poste", answer: "Valérie vous donne les codes pour évoluer sans partir." },
  "change-job": { question: "Préparez votre changement de métier", answer: "Valérie vous montre comment vous présenter dans un nouveau métier." },
  negotiate: { question: "Préparez ce rendez-vous avec Valérie", answer: "Obtenez une réponse concrète, pas une promesse." },
  leave: { question: "Trouvez la bonne entreprise plus vite", answer: "Valérie vous livre les codes du recrutement." },
  "step-up": { question: "Décrochez le poste au-dessus", answer: "Valérie vous prépare aux entretiens qui comptent." },
  wait: { question: "Préparez le cran au-dessus avec Valérie", answer: "Obtenez les responsabilités qui vous manquent." },
};

export function buildLeaveOrStayReport(answers: LeaveOrStayAnswers, completedAt: Date): { diagnosis: LeaveOrStayDiagnosis; report: LeaveOrStayReport } {
  const d = diagnoseLeaveOrStay(answers);
  const deadline = formatFrenchDay(leaveOrStayDeadline(completedAt));
  const salary = SALARY_TITLES[d.verdict];
  return {
    diagnosis: d,
    report: frenchSpacing({
      name: VERDICT_NAMES[d.verdict],
      headline: headline(d),
      summary: summary(d, answers, deadline),
      valuesLead: buildValuesLead(d),
      reasoning: buildReasoning(d, answers, deadline),
      actions: actions(d, deadline),
      salary: {
        ...salary,
        bullets: [
          "Une fourchette calculée sur votre métier et vos années d'expérience.",
          "Les atouts qui justifient une augmentation.",
          "Gratuit, à partir de votre CV ou de votre LinkedIn.",
        ],
      },
      ifNothing: ifNothing(d, answers, deadline),
      masterclass: MASTERCLASS[d.verdict],
      finalCta: `Gardez votre diagnostic, et refaites-le le ${deadline} pour voir ce qui a bougé`,
      deadline,
    }),
  };
}

/** Espaces insécables de la typographie française, pour qu'un « ou un ? ne finisse jamais seul en bout de ligne. */
function frenchSpacing<T>(value: T): T {
  if (typeof value === "string") return value.replace(/« /g, "«\u00a0").replace(/ ([»?!;])/g, "\u00a0$1") as T;
  if (Array.isArray(value)) return value.map(frenchSpacing) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, frenchSpacing(item)])) as T;
  }
  return value;
}

// ---------------------------------------------------------------------------------------------
// Ce que le serveur renvoie : le rapport complet avec un compte, un aperçu sans compte
// ---------------------------------------------------------------------------------------------

export interface LeaveOrStayViewRow { key: ValueKey; importance: number; apport: number; status: ValueRow["status"] }

/** Rapport tel qu'affiché. Les détails du calcul (écarts, familles, étapes) ne quittent pas le serveur. */
export interface LeaveOrStayView {
  verdict: Verdict;
  support: boolean;
  /** Aperçu sans compte : seuls le verdict et la première entrée de chaque section sont vrais. */
  locked: boolean;
  rows: LeaveOrStayViewRow[];
  report: LeaveOrStayReport;
}

/** Profil LinkedIn choisi à la question 26 (facultatif). */
export interface LeaveOrStayLinkedin { publicIdentifier: string; name: string }

export interface LeaveOrStayResult {
  id: string;
  completedAt: string;
  expiresAt: string | null;
  unlocked: boolean;
  view: LeaveOrStayView;
}

/** Ce qui reste lisible sans compte, section par section. */
export const LEAVE_OR_STAY_FREE = { rows: 1, reasoning: 1, steps: 1, ifNothing: 1 } as const;

export function leaveOrStayView(answers: LeaveOrStayAnswers, completedAt: Date): LeaveOrStayView {
  const { diagnosis, report } = buildLeaveOrStayReport(answers, completedAt);
  return {
    verdict: diagnosis.verdict,
    support: diagnosis.support,
    locked: false,
    rows: diagnosis.rows.map(({ key, importance, apport, status }) => ({ key, importance, apport, status })),
    report,
  };
}

const FILLER = "Ce passage de votre diagnostic s'affiche en entier dès que vous créez votre compte gratuit. ";
/** Texte de remplacement de même longueur : le vrai texte n'est jamais envoyé sans compte. */
function filler(text: string) {
  const length = Math.max(12, text.length);
  return FILLER.repeat(Math.ceil(length / FILLER.length)).slice(0, length).trim();
}
const richText = (parts: Rich) => parts.map(part => typeof part === "string" ? part : part.b).join("");

/**
 * Aperçu sans compte, calculé côté serveur. Restent vrais le verdict (phrase du haut et son
 * paragraphe), la première ligne du tableau, le premier paragraphe du raisonnement, le premier
 * conseil et le premier paragraphe de « Et si rien ne bouge ». Le reste est remplacé par du texte
 * de remplissage, en gardant le même nombre d'entrées pour que la mise en page reste la même.
 */
export function publicLeaveOrStayPreview(view: LeaveOrStayView): LeaveOrStayView {
  const { report } = view;
  const shownKeys = view.rows.slice(0, LEAVE_OR_STAY_FREE.rows).map(row => row.key);
  const placeholderKeys = VALUE_DISPLAY_ORDER.filter(key => !shownKeys.includes(key));
  return {
    verdict: view.verdict,
    support: view.support,
    locked: true,
    rows: [
      ...view.rows.slice(0, LEAVE_OR_STAY_FREE.rows),
      ...placeholderKeys.slice(0, view.rows.length - shownKeys.length)
        .map(key => ({ key, importance: 3, apport: 3, status: null })),
    ],
    report: {
      ...report,
      valuesLead: [filler(richText(report.valuesLead))],
      reasoning: report.reasoning.map((paragraph, i) =>
        i < LEAVE_OR_STAY_FREE.reasoning ? paragraph : [filler(richText(paragraph))]),
      actions: {
        intro: report.actions.intro,
        steps: report.actions.steps.map((step, i) => i < LEAVE_OR_STAY_FREE.steps ? step
          : { title: filler(step.title), text: filler(step.text) }),
        sayLabel: filler(report.actions.sayLabel),
        say: filler(report.actions.say),
      },
      ifNothing: {
        title: report.ifNothing.title,
        paragraphs: report.ifNothing.paragraphs.map((paragraph, i) =>
          i < LEAVE_OR_STAY_FREE.ifNothing ? paragraph : filler(paragraph)),
      },
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Profils de démonstration (?demo=1 ou ?demo=<verdict>)
// ---------------------------------------------------------------------------------------------

type ValueScores = Record<ValueKey, number>;
interface DemoInput {
  importance: ValueScores;
  apport: ValueScores;
  /** Questions 17 à 24, dans l'ordre. */
  situation: [number, number, number, number, number, number, number, number];
  magic: MagicWand;
  linkedin: boolean;
}
const demo = ({ importance, apport, situation, magic, linkedin }: DemoInput): LeaveOrStayAnswers => ({
  scale: [
    ...VALUE_QUESTION_ORDER.map(key => importance[key]),
    ...VALUE_QUESTION_ORDER.map(key => apport[key]),
    ...situation,
  ],
  magic,
  linkedin,
});

const NEGOTIATE_IMPORTANCE: ValueScores = { croissance: 5, accomplissement: 5, relations: 4, equilibre: 4, autonomie: 4, impact: 3, securite: 3, creativite: 2 };
const NEGOTIATE_APPORT: ValueScores = { croissance: 2, accomplissement: 2, relations: 4, equilibre: 4, autonomie: 3, impact: 3, securite: 4, creativite: 3 };
const FLAT: ValueScores = { croissance: 3, accomplissement: 3, relations: 3, equilibre: 3, autonomie: 3, impact: 3, securite: 3, creativite: 3 };

export const LEAVE_OR_STAY_DEMOS: Record<Verdict, LeaveOrStayAnswers> = {
  negotiate: demo({ importance: NEGOTIATE_IMPORTANCE, apport: NEGOTIATE_APPORT, situation: [2, 4, 4, 4, 4, 3, 3, 2], magic: "poste", linkedin: false }),
  protect: demo({ importance: NEGOTIATE_IMPORTANCE, apport: NEGOTIATE_APPORT, situation: [5, 4, 2, 2, 3, 3, 3, 4], magic: "rythme", linkedin: false }),
  stay: demo({ importance: NEGOTIATE_IMPORTANCE, apport: { ...NEGOTIATE_APPORT, croissance: 5, accomplissement: 4 }, situation: [2, 4, 3, 3, 4, 3, 3, 2], magic: "salaire", linkedin: false }),
  "change-job": demo({ importance: { ...FLAT, impact: 5, creativite: 5 }, apport: { ...FLAT, impact: 1, creativite: 2 }, situation: [2, 2, 3, 3, 4, 3, 3, 4], magic: "metier", linkedin: false }),
  leave: demo({ importance: { ...FLAT, relations: 5, equilibre: 5 }, apport: { ...FLAT, relations: 2, equilibre: 2 }, situation: [3, 4, 3, 2, 3, 3, 2, 2], magic: "manager", linkedin: false }),
  "step-up": demo({ importance: NEGOTIATE_IMPORTANCE, apport: NEGOTIATE_APPORT, situation: [2, 4, 2, 2, 3, 3, 5, 2], magic: "poste", linkedin: true }),
  wait: demo({ importance: NEGOTIATE_IMPORTANCE, apport: NEGOTIATE_APPORT, situation: [2, 4, 2, 2, 3, 3, 4, 2], magic: "poste", linkedin: false }),
};
export const LEAVE_OR_STAY_VERDICTS = Object.keys(VERDICT_NAMES) as Verdict[];

/** `?demo=1` donne « Restez et négociez », `?demo=<verdict>` le verdict demandé. */
export function leaveOrStayDemo(param: string | null): LeaveOrStayAnswers | null {
  if (!param) return null;
  if (param === "1") return LEAVE_OR_STAY_DEMOS.negotiate;
  return (LEAVE_OR_STAY_VERDICTS as string[]).includes(param) ? LEAVE_OR_STAY_DEMOS[param as Verdict] : null;
}

// ---------------------------------------------------------------------------------------------
// Stockage local : la progression du questionnaire et le passage par la page de chargement.
// Le résultat, lui, est enregistré par le serveur.
// ---------------------------------------------------------------------------------------------

const PROGRESS_KEY = "rebond.leaveOrStay.progress";
const LOADING_KEY = "rebond.leaveOrStay.loading";
const PENDING_CLAIM_KEY = "rebond.leaveOrStay.pendingClaim";

export interface LeaveOrStayProgress {
  index: number;
  /** Réponses aux questions 1 à 24, par numéro de question. */
  scale: Record<string, number>;
  magic: MagicWand | null;
}

const isScale = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5;
const isMagic = (value: unknown): value is MagicWand => MAGIC_OPTIONS.some(option => option.value === value);

export function isCompleteAnswers(value: unknown): value is LeaveOrStayAnswers {
  const answers = value as LeaveOrStayAnswers | null;
  return !!answers && Array.isArray(answers.scale) && answers.scale.length === 24 && answers.scale.every(isScale)
    && isMagic(answers.magic) && typeof answers.linkedin === "boolean";
}

export function readLeaveOrStayProgress(): LeaveOrStayProgress | null {
  try {
    const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
    if (!value || value.version !== LEAVE_OR_STAY_VERSION || !Number.isInteger(value.index)
      || value.index < 0 || value.index >= LEAVE_OR_STAY_QUESTION_COUNT || typeof value.scale !== "object" || !value.scale) return null;
    const scale = Object.fromEntries(Object.entries(value.scale)
      .filter(([n, answer]) => Number(n) >= 1 && Number(n) <= 24 && isScale(answer))) as Record<string, number>;
    return { index: value.index, scale, magic: isMagic(value.magic) ? value.magic : null };
  } catch { return null; }
}
export function writeLeaveOrStayProgress(progress: LeaveOrStayProgress) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, version: LEAVE_OR_STAY_VERSION })); } catch { /* stockage facultatif */ }
}
export function clearLeaveOrStayProgress() {
  try { localStorage.removeItem(PROGRESS_KEY); } catch { /* stockage facultatif */ }
}
export function answeredCount(progress: LeaveOrStayProgress | null) {
  return progress ? Object.keys(progress.scale).length + (progress.magic ? 1 : 0) : 0;
}

/**
 * Passage par la page de chargement, entre la dernière réponse et le rapport. Le résultat est déjà
 * enregistré par le serveur ; la marque (sessionStorage) dit à la page de chargement lequel ouvrir ensuite.
 * Renvoie false si le stockage est indisponible : le questionnaire ouvre alors le rapport directement.
 */
export function startLeaveOrStayLoading(id: string): boolean {
  try { sessionStorage.setItem(LOADING_KEY, JSON.stringify({ id, startedAt: Date.now() })); return true; } catch { return false; }
}
export function readLeaveOrStayLoading(): { id: string; startedAt: number } | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(LOADING_KEY) || "null");
    return value && typeof value.id === "string" && value.id && typeof value.startedAt === "number" && value.startedAt > 0
      ? { id: value.id, startedAt: value.startedAt } : null;
  } catch { return null; }
}
export function clearLeaveOrStayLoading() {
  try { sessionStorage.removeItem(LOADING_KEY); } catch { /* stockage facultatif */ }
}

/** Diagnostic à rattacher au compte dès que la personne a fini de le créer. */
export function setPendingLeaveOrStayClaim(id: string) {
  try { sessionStorage.setItem(PENDING_CLAIM_KEY, id); } catch { /* stockage facultatif */ }
}
export function getPendingLeaveOrStayClaim(): string {
  try { return sessionStorage.getItem(PENDING_CLAIM_KEY) || ""; } catch { return ""; }
}
export function clearPendingLeaveOrStayClaim() {
  try { sessionStorage.removeItem(PENDING_CLAIM_KEY); } catch { /* stockage facultatif */ }
}
