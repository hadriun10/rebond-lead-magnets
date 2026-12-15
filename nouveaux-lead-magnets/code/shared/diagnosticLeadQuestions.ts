/**
 * Les 15 questions du diagnostic de recherche d'emploi, une par écran.
 * Questions 1 à 14 reprises mot pour mot de la maquette validée (section « Les questions »).
 * La question 15 (processus en cours) remplace celle de la maquette sur le profil en ligne.
 */

export const DIAGNOSTIC_QUESTIONNAIRE_VERSION = 2;

/** Échelle d'accord des questions 4, 5 et 14 (1 = pas du tout, 5 = tout à fait). */
export const LIKERT_OPTIONS = [
  { value: 1, label: "Pas du tout d'accord" },
  { value: 2, label: "Plutôt pas d'accord" },
  { value: 3, label: "Neutre" },
  { value: 4, label: "Plutôt d'accord" },
  { value: 5, label: "Tout à fait d'accord" },
] as const;

export const ANCIENNETE = { moins_1_mois: "Moins d'un mois", "1_3_mois": "1 à 3 mois", "3_6_mois": "3 à 6 mois", plus_6_mois: "Plus de 6 mois" } as const;
export const SITUATION = { en_poste: "En poste", preavis: "En préavis", sans_emploi: "Sans emploi" } as const;
export const TEMPS = { moins_2h: "Moins de 2 h", "2_5h": "2 à 5 h", "5_10h": "5 à 10 h", plus_10h: "Plus de 10 h" } as const;
export const CANDIDATURES = { "0_5": "0 à 5", "6_15": "6 à 15", "16_30": "16 à 30", plus_30: "Plus de 30" } as const;
export const SOURCES = { annonces: "Annonces", spontanees: "Candidatures spontanées", recommandations: "Recommandations", chasseurs: "Chasseurs de têtes" } as const;
export const CONTACTS = { aucune: "Aucune", "1_3": "1 à 3", "4_10": "4 à 10", plus_10: "Plus de 10" } as const;
export const REPONSES = { aucune: "Aucune", "1_2": "1 ou 2", "3_5": "3 à 5", plus_5: "Plus de 5" } as const;
export const TOUR_SUIVANT = { pas_encore: "Pas encore eu d'entretien", jamais: "Jamais", parfois: "Parfois", plupart: "La plupart du temps" } as const;
export const FINALES = { pas_encore: "Pas encore été en finale", jamais: "Jamais", une: "Une fois", deux_plus: "Deux fois ou plus" } as const;
export const DEJA_FAIT = { cv: "CV adapté à chaque offre", entretiens: "Entretiens préparés", retour: "Demandé un retour après un refus" } as const;
export const PROCESSUS = { aucun: "Aucun", un: "Un", deux_plus: "Deux ou plus" } as const;

export type Likert = 1 | 2 | 3 | 4 | 5;
export interface DiagnosticAnswers {
  q1: keyof typeof ANCIENNETE;
  q2: keyof typeof SITUATION;
  q3: string;
  q4: Likert;
  q5: Likert;
  q6: keyof typeof TEMPS;
  q7: keyof typeof CANDIDATURES;
  q8: (keyof typeof SOURCES)[];
  q9: keyof typeof CONTACTS;
  q10: keyof typeof REPONSES;
  q11: keyof typeof TOUR_SUIVANT;
  q12: keyof typeof FINALES;
  q13: (keyof typeof DEJA_FAIT)[];
  q14: Likert;
  q15: keyof typeof PROCESSUS;
}
export type QuestionId = keyof DiagnosticAnswers;

export type DiagnosticQuestion =
  | { id: QuestionId; part: 1 | 2 | 3; kind: "single"; text: string; options: Record<string, string> }
  | { id: QuestionId; part: 1 | 2 | 3; kind: "multi"; text: string; options: Record<string, string> }
  | { id: QuestionId; part: 1 | 2 | 3; kind: "likert"; text: string }
  | { id: QuestionId; part: 1 | 2 | 3; kind: "text"; text: string; placeholder: string; maxLength: number };

export const DIAGNOSTIC_PARTS = {
  1: "Votre recherche",
  2: "Ce qui se passe",
  3: "Ce que vous avez déjà fait",
} as const;

export const POSTE_MAX_LENGTH = 120;

export const DIAGNOSTIC_QUESTIONS: readonly DiagnosticQuestion[] = [
  { id: "q1", part: 1, kind: "single", text: "Depuis combien de temps cherchez-vous ?", options: ANCIENNETE },
  { id: "q2", part: 1, kind: "single", text: "Votre situation aujourd'hui", options: SITUATION },
  { id: "q3", part: 1, kind: "text", text: "Le poste que vous visez", placeholder: "Chef de projet digital", maxLength: POSTE_MAX_LENGTH },
  { id: "q4", part: 1, kind: "likert", text: "Je peux dire en une phrase le poste et le type d'entreprise que je vise." },
  { id: "q5", part: 1, kind: "likert", text: "Les postes que je vise ressemblent à ce que j'ai déjà fait." },
  { id: "q6", part: 1, kind: "single", text: "Le temps que vous pouvez y consacrer chaque semaine", options: TEMPS },
  { id: "q7", part: 2, kind: "single", text: "Combien de candidatures avez-vous envoyées le mois dernier ?", options: CANDIDATURES },
  { id: "q8", part: 2, kind: "multi", text: "D'où viennent vos candidatures ?", options: SOURCES },
  { id: "q9", part: 2, kind: "single", text: "Combien de personnes de votre réseau avez-vous contactées le mois dernier ?", options: CONTACTS },
  { id: "q10", part: 2, kind: "single", text: "Combien de réponses positives avez-vous eues (appel, entretien) ?", options: REPONSES },
  { id: "q11", part: 2, kind: "single", text: "Après un premier entretien, combien de fois êtes-vous passé au tour suivant ?", options: TOUR_SUIVANT },
  { id: "q12", part: 2, kind: "single", text: "Combien de fois avez-vous été en finale sans obtenir le poste ?", options: FINALES },
  { id: "q13", part: 3, kind: "multi", text: "Ce que vous avez déjà fait", options: DEJA_FAIT },
  { id: "q14", part: 3, kind: "likert", text: "Je ne comprends pas pourquoi ma recherche n'avance pas." },
  { id: "q15", part: 3, kind: "single", text: "Combien de processus de recrutement avez-vous en cours aujourd'hui ?", options: PROCESSUS },
];

export const DIAGNOSTIC_QUESTION_COUNT = DIAGNOSTIC_QUESTIONS.length;

/** Erreur de validation des réponses : le message reste générique, jamais la valeur reçue. */
export class DiagnosticAnswersError extends Error {
  constructor(readonly question: QuestionId | "answers") {
    super(`Réponse invalide (${question})`);
  }
}

const isLikert = (value: unknown): value is Likert => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5;

/**
 * Valide et normalise les 14 réponses reçues du navigateur. Lève
 * `DiagnosticAnswersError` à la première réponse absente ou hors liste.
 * Les choix multiples sont dédoublonnés et remis dans l'ordre des options.
 */
export function parseDiagnosticAnswers(input: unknown): DiagnosticAnswers {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new DiagnosticAnswersError("answers");
  const raw = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const question of DIAGNOSTIC_QUESTIONS) {
    const value = raw[question.id];
    if (question.kind === "single") {
      if (typeof value !== "string" || !Object.hasOwn(question.options, value)) throw new DiagnosticAnswersError(question.id);
      out[question.id] = value;
    } else if (question.kind === "multi") {
      if (!Array.isArray(value) || value.length > Object.keys(question.options).length * 2 ||
        !value.every((item) => typeof item === "string" && Object.hasOwn(question.options, item))) {
        throw new DiagnosticAnswersError(question.id);
      }
      out[question.id] = Object.keys(question.options).filter((key) => value.includes(key));
    } else if (question.kind === "likert") {
      if (!isLikert(value)) throw new DiagnosticAnswersError(question.id);
      out[question.id] = value;
    } else {
      const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
      if (text.length < 2 || text.length > question.maxLength) throw new DiagnosticAnswersError(question.id);
      out[question.id] = text;
    }
  }
  return out as unknown as DiagnosticAnswers;
}
