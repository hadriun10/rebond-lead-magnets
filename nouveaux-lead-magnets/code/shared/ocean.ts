/**
 * Canonical OCEAN (Big Five) contract for the public lead magnet.
 * Same 44 statements, scale and scoring as the app's Big Five quiz
 * (`server/data/big-five-44.json`, generic `calculateScores` in quizService):
 * a public score and a masterclass score are therefore comparable.
 * Stable question IDs are the original order (1–44); the order is not shuffled.
 */
import data from "../server/data/big-five-44.json";

export const OCEAN_VERSION = "rebond-big-five-44-v1";
export const OCEAN_REPORT_VERSION = 1;
export const OCEAN_QUESTION_COUNT = 44;
export const OCEAN_ORDER = ["openness", "conscientiousness", "extraversion", "agreeableness", "neuroticism"] as const;
export type OceanDimension = typeof OCEAN_ORDER[number];
export type OceanScores = Record<OceanDimension, number>;
export type OceanAnswers = Record<string, number>;
export type OceanLocale = "fr" | "en";
export const OCEAN_QUESTIONS = data.questions.map(q => ({
  ...q, id: String(q.order), text: q.textFr, dimension: q.scoringWeights[0].dimensionId as OceanDimension,
}));
export const OCEAN_OPTIONS = data.likertOptions.map(o => ({ ...o, label: o.textFr }));
/** « neuroticism » is scored as emotional stability (its anxiety items are reversed),
 * hence the label « Stabilité émotionnelle » with the acronym letter N. */
export const OCEAN_DIMENSIONS = Object.fromEntries(data.blueprint.dimensions.map((d, i) => [
  d.id, { ...d, label: d.labelFr, letter: "OCEAN"[i] },
])) as Record<OceanDimension, typeof data.blueprint.dimensions[number] & { label: string; letter: string }>;

export interface OceanReport {
  version: number;
  questionnaireVersion: string;
  locale: OceanLocale;
  scores: OceanScores;
  /** The two dominant traits, strongest first. */
  code: OceanDimension[];
  letters: string;
  flat: boolean;
  summary: string;
  jobs: Array<{ title: string; why: string }>;
  environments: string[];
  advice: string[];
  cvKeywords: string[];
  aiWritten: boolean;
  historicalInterpretation?: string;
  reconstructed?: boolean;
  locked?: boolean;
}
export interface OceanResult {
  id: string;
  completedAt: string;
  origin: "public" | "masterclass";
  report: OceanReport;
  expiresAt?: string;
  unlocked: boolean;
}

export function isCompleteOcean(answers: unknown): answers is OceanAnswers {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return false;
  const values = answers as Record<string, unknown>;
  return Object.keys(values).length === OCEAN_QUESTION_COUNT && OCEAN_QUESTIONS.every(q =>
    Number.isInteger(values[q.id]) && Number(values[q.id]) >= 1 && Number(values[q.id]) <= 5);
}

/** Same arithmetic as quizService.calculateScores for Likert tests (reversed = 6 - answer). */
export function calculateOcean(answers: OceanAnswers) {
  if (!isCompleteOcean(answers)) throw new Error("OCEAN requires exactly 44 valid answers");
  const scores = Object.fromEntries(OCEAN_ORDER.map(d => [d, { raw: 0, maxPossible: 0, questionsCount: 0, normalized: 0 }]));
  for (const q of OCEAN_QUESTIONS) for (const w of q.scoringWeights) {
    const s = scores[w.dimensionId];
    s.raw += (w.reversed ? 6 - answers[q.id] : answers[q.id]) * w.weight;
    s.maxPossible += 5 * w.weight;
    s.questionsCount++;
  }
  for (const s of Object.values(scores)) s.normalized = Math.round(s.raw / s.maxPossible * 100);
  return scores;
}
export function scoreOcean(answers: OceanAnswers): OceanScores {
  return Object.fromEntries(Object.entries(calculateOcean(answers)).map(([d, s]) => [d, s.normalized])) as OceanScores;
}
/** Live preview while answering: unanswered statements count as « Neutre ». */
export function previewOceanScores(answers: OceanAnswers): OceanScores {
  return scoreOcean(Object.fromEntries(OCEAN_QUESTIONS.map(q => [q.id, answers[q.id] ?? 3])));
}
export function readOceanScores(value: unknown): OceanScores {
  const source = value as Record<string, any>;
  if (!source || !OCEAN_ORDER.every(d => {
    const v = typeof source[d] === "number" ? source[d] : source[d]?.normalized;
    return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100;
  })) throw new Error("Invalid OCEAN scores");
  return Object.fromEntries(OCEAN_ORDER.map(d => [d, typeof source[d] === "number" ? source[d] : source[d].normalized])) as OceanScores;
}
export function sortedTraits(scores: OceanScores): OceanDimension[] {
  return [...OCEAN_ORDER].sort((a, b) => scores[b] - scores[a] || OCEAN_ORDER.indexOf(a) - OCEAN_ORDER.indexOf(b));
}
/** The Big Five has no three-letter code: a profile is read through its two strongest traits. */
export function dominantTraits(scores: OceanScores): OceanDimension[] {
  return sortedTraits(scores).slice(0, 2);
}
export function oceanLetters(code: OceanDimension[]) {
  return code.map(d => OCEAN_DIMENSIONS[d].letter).join("");
}
export function isFlatProfile(scores: OceanScores) {
  const values = OCEAN_ORDER.map(d => scores[d]);
  return Math.max(...values) - Math.min(...values) < 15;
}
/** Unordered pair key, in canonical OCEAN order (e.g. "openness+conscientiousness"). */
export function oceanPairKey(a: OceanDimension, b: OceanDimension) {
  return [a, b].sort((x, y) => OCEAN_ORDER.indexOf(x) - OCEAN_ORDER.indexOf(y)).join("+") as OceanPairKey;
}
export type OceanPairKey =
  | "openness+conscientiousness" | "openness+extraversion" | "openness+agreeableness" | "openness+neuroticism"
  | "conscientiousness+extraversion" | "conscientiousness+agreeableness" | "conscientiousness+neuroticism"
  | "extraversion+agreeableness" | "extraversion+neuroticism" | "agreeableness+neuroticism";
