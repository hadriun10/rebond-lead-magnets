import type { DiagnosticAnyReport, DiagnosticPreview } from "@shared/diagnosticLead";
import { isDiagnosticReport } from "@shared/diagnosticLead";
import { DIAGNOSTIC_QUESTIONNAIRE_VERSION, DIAGNOSTIC_QUESTIONS, type DiagnosticAnswers } from "@shared/diagnosticLeadQuestions";
import { hasCompletedMemberSignup } from "@shared/signupJourney";
import { capture } from "@/lib/posthog";

/**
 * Parcours du diagnostic de recherche d'emploi :
 * landing → questions (une par écran) → chargement (envoi des réponses) → résultat.
 * Les réponses restent dans l'onglet (sessionStorage) jusqu'au résultat.
 */

export const DIAGNOSTIC_LEAD_PATH = "/diagnostic-recherche-emploi";
export const DIAGNOSTIC_LEAD_QUESTIONS_PATH = "/diagnostic-recherche-emploi/questions";
export const DIAGNOSTIC_LEAD_LOADING_PATH = "/diagnostic-recherche-emploi/chargement";
export const DIAGNOSTIC_LEAD_RESULT_ROUTE = "/diagnostic-recherche-emploi/resultat/:id";
export const DIAGNOSTIC_LEAD_PENDING_KEY = "pendingDiagnosticLeadId";
const PROGRESS_KEY = "diagnosticLeadProgress";
const SUBMISSION_KEY = "diagnosticLeadSubmission";
const ERROR_KEY = "diagnosticLeadError";
const UNLOCK_CONTEXT_KEY = "diagnosticLeadUnlockContext";

export function diagnosticResultPath(id: string): string {
  return `/diagnostic-recherche-emploi/resultat/${encodeURIComponent(id)}`;
}

export type DiagnosticLeadResult = { id: string; expiresAt: string; unlocked: boolean; report: DiagnosticAnyReport };
export function isLockedDiagnostic(report: DiagnosticAnyReport): report is DiagnosticPreview {
  return report.locked === true;
}
export function isUsableDiagnosticResult(value: any): value is DiagnosticLeadResult {
  return typeof value?.id === "string" && /^[0-9a-f-]{36}$/i.test(value.id) &&
    typeof value.unlocked === "boolean" && isDiagnosticReport(value.report);
}

// ── Progression du questionnaire ────────────────────────────────────────────
export type DiagnosticProgress = { answers: Partial<DiagnosticAnswers>; index: number };

export function readDiagnosticProgress(): DiagnosticProgress | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) || "null");
    if (!value || value.version !== DIAGNOSTIC_QUESTIONNAIRE_VERSION || typeof value.answers !== "object" ||
      !Number.isInteger(value.index) || value.index < 0 || value.index >= DIAGNOSTIC_QUESTIONS.length) return null;
    return { answers: value.answers, index: value.index };
  } catch { return null; }
}
export function writeDiagnosticProgress(progress: DiagnosticProgress) {
  try { sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, version: DIAGNOSTIC_QUESTIONNAIRE_VERSION })); } catch { /* stockage facultatif */ }
}
export function clearDiagnosticProgress() {
  try { sessionStorage.removeItem(PROGRESS_KEY); sessionStorage.removeItem(SUBMISSION_KEY); } catch { /* stockage facultatif */ }
}
export function answeredCount(answers: Partial<DiagnosticAnswers>): number {
  return DIAGNOSTIC_QUESTIONS.filter((question) => answers[question.id] !== undefined).length;
}

// ── Envoi des réponses (écran de chargement) ────────────────────────────────
/** Même identifiant tant que les réponses ne changent pas : un rechargement rejoue le même diagnostic. */
export function diagnosticSubmission(answers: DiagnosticAnswers): { id: string; fingerprint: string } {
  const fingerprint = JSON.stringify(DIAGNOSTIC_QUESTIONS.map((question) => answers[question.id]));
  try {
    const saved = JSON.parse(sessionStorage.getItem(SUBMISSION_KEY) || "null");
    if (saved?.fingerprint === fingerprint && typeof saved.id === "string" && /^[0-9a-f-]{36}$/i.test(saved.id)) return saved;
  } catch { /* stockage facultatif */ }
  const next = { id: crypto.randomUUID(), fingerprint };
  try { sessionStorage.setItem(SUBMISSION_KEY, JSON.stringify(next)); } catch { /* stockage facultatif */ }
  return next;
}

export class DiagnosticSubmitError extends Error {
  constructor(message: string, readonly status: number, readonly question?: string) { super(message); }
}

export async function submitDiagnostic(answers: DiagnosticAnswers, signal: AbortSignal): Promise<DiagnosticLeadResult> {
  const submission = diagnosticSubmission(answers);
  const response = await fetch("/api/public/diagnostic-lead/result", {
    method: "POST", credentials: "include", signal, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers, submissionId: submission.id, questionnaireVersion: DIAGNOSTIC_QUESTIONNAIRE_VERSION }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new DiagnosticSubmitError(typeof body.error === "string" ? body.error : "Le diagnostic n’a pas abouti. Réessayez dans quelques instants.",
      response.status, typeof body.question === "string" ? body.question : undefined);
  }
  if (!isUsableDiagnosticResult(body)) throw new DiagnosticSubmitError("Le diagnostic n’a pas abouti. Réessayez dans quelques instants.", 0);
  return body;
}

export function setDiagnosticError(message: string) {
  try { sessionStorage.setItem(ERROR_KEY, message); } catch { /* stockage facultatif */ }
}
export function takeDiagnosticError(): string {
  try {
    const message = sessionStorage.getItem(ERROR_KEY) || "";
    sessionStorage.removeItem(ERROR_KEY);
    return message;
  } catch { return ""; }
}

// ── Déblocage par le compte ─────────────────────────────────────────────────
export function setPendingDiagnosticLead(id: string) {
  try {
    sessionStorage.setItem(DIAGNOSTIC_LEAD_PENDING_KEY, id);
    sessionStorage.setItem("signupReturnTo", diagnosticResultPath(id));
    sessionStorage.setItem(UNLOCK_CONTEXT_KEY, JSON.stringify({ newAccount: false }));
  } catch { /* stockage facultatif */ }
}
export function getPendingDiagnosticLeadId(): string {
  try { return sessionStorage.getItem(DIAGNOSTIC_LEAD_PENDING_KEY) || ""; } catch { return ""; }
}
export function clearPendingDiagnosticLead() {
  try {
    const id = getPendingDiagnosticLeadId();
    sessionStorage.removeItem(DIAGNOSTIC_LEAD_PENDING_KEY);
    sessionStorage.removeItem(UNLOCK_CONTEXT_KEY);
    if (id && sessionStorage.getItem("signupReturnTo") === diagnosticResultPath(id)) sessionStorage.removeItem("signupReturnTo");
  } catch { /* stockage facultatif */ }
}
/** Un nouveau compte répond d'abord à la question d'inscription ; on rattache ensuite le diagnostic. */
export function diagnosticClaimReady(account: unknown): boolean {
  if (hasCompletedMemberSignup(account)) return true;
  const params = new URLSearchParams(window.location.search);
  return sessionStorage.getItem("signupPersonaPending") !== "true" &&
    sessionStorage.getItem("newlyRegistered") !== "true" &&
    params.get("signupPersona") !== "1" && params.get("new") !== "1";
}

/** Un événement par onglet et par clé (résultat vu, déblocage), même après rechargement. */
export function diagnosticCaptureOnce(event: string, key: string, properties: Record<string, unknown> = {}) {
  try {
    const storageKey = `diagnosticLeadEvent:${event}:${key}`;
    if (sessionStorage.getItem(storageKey)) return;
    sessionStorage.setItem(storageKey, "1");
  } catch { /* l'analytique reste facultative */ }
  capture(event, properties);
}

export const pluralize = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;
