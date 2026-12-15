import { OCEAN_ORDER, OCEAN_QUESTION_COUNT, OCEAN_QUESTIONS, OCEAN_VERSION, readOceanScores, type OceanAnswers, type OceanLocale, type OceanResult } from "@shared/ocean";
import { apiRequest } from "@/lib/queryClient";

export const OCEAN_LEAD_PATH = "/test-ocean";
export const OCEAN_LEAD_QUIZ_PATH = "/test-ocean/questions";
export const OCEAN_LEAD_RESULT_ROUTE = "/test-ocean/resultat/:id";
export const OCEAN_LEAD_PENDING_KEY = "pendingOceanLeadId";
const PENDING_IDENTITY_KEY = "pendingOceanLeadIdentity";
export const OCEAN_PROFILE_KEY = "/api/me/psychometric-tests/ocean";
export function rememberOceanUnlock(id: string, identity: string) {
  try {
    sessionStorage.setItem(OCEAN_LEAD_PENDING_KEY, id);
    sessionStorage.setItem(PENDING_IDENTITY_KEY, identity);
  } catch { /* The OAuth return URL also retains the opaque ID. */ }
}
export function pendingOceanUnlock(identity: string) {
  try {
    const bound = sessionStorage.getItem(PENDING_IDENTITY_KEY);
    return !bound || bound === "anonymous" || bound === identity
      ? sessionStorage.getItem(OCEAN_LEAD_PENDING_KEY) : null;
  } catch { return null; }
}
export function clearOceanUnlock(id: string) {
  try {
    if (sessionStorage.getItem(OCEAN_LEAD_PENDING_KEY) !== id) return;
    sessionStorage.removeItem(OCEAN_LEAD_PENDING_KEY);
    sessionStorage.removeItem(PENDING_IDENTITY_KEY);
  } catch { /* optional storage */ }
}
export function isCompleteMemberOcean(value: unknown, id?: string): value is OceanResult {
  return isUsableOceanResult(value) && (!id || value.id === id) &&
    value.unlocked === true && !value.report.locked &&
    value.report.version === 1 && ["fr", "en"].includes(value.report.locale) &&
    OCEAN_ORDER.every(d => typeof value.report.scores[d] === "number") &&
    new Set(value.report.code).size === 2 &&
    value.report.letters === value.report.code.map(d => "OCEAN"[OCEAN_ORDER.indexOf(d)]).join("") &&
    value.report.jobs.every(job => typeof job?.title === "string" && job.title.length > 0 && typeof job?.why === "string") &&
    [value.report.environments, value.report.advice, value.report.cvKeywords].every(items => items.every(item => typeof item === "string")) &&
    (value.origin === "public" || value.origin === "masterclass") &&
    typeof value.completedAt === "string" && Number.isFinite(Date.parse(value.completedAt));
}
export function oceanFailureMessage(error: unknown, locale: "fr" | "en") {
  const status = error instanceof OceanReadFailure ? error.status
    : Number((error instanceof Error ? error.message : "").match(/^(\d{3}):/)?.[1] || 0);
  const en = locale === "en";
  if (status === 401) return en ? "Your session has expired. Sign in to Rebond to retrieve your report."
    : "Votre session a expiré. Connectez-vous à Rebond pour retrouver votre rapport.";
  if ([400, 404, 410].includes(status)) return en ? "This result has expired or is not accessible to this account."
    : "Ce résultat a expiré ou n’est pas accessible à ce compte.";
  if (status === 403) return en ? "This request was refused. Refresh the page before trying again."
    : "Cette demande a été refusée. Rechargez la page avant de réessayer.";
  return en ? "Your report is temporarily unavailable. Try again; you do not need to retake the test."
    : "Votre rapport est temporairement indisponible. Réessayez : vous n’avez pas à repasser le test.";
}
export class OceanReadFailure extends Error {
  constructor(readonly status: number) { super("OCEAN read unavailable"); }
}
const PROGRESS_KEY = "oceanLeadProgress";
const SUBMISSION_KEY = "oceanLeadSubmission";

export class OceanLeadUnavailable extends Error {
  constructor(public retryAt = 0) { super("OCEAN unavailable"); }
}

export function oceanSubmissionState(answers: OceanAnswers, locale: OceanLocale) {
  const fingerprint = JSON.stringify([locale, OCEAN_QUESTIONS.map(q => answers[q.id])]);
  try {
    const saved = JSON.parse(sessionStorage.getItem(SUBMISSION_KEY) || "null");
    if (saved?.fingerprint === fingerprint && typeof saved.id === "string" &&
      /^[0-9a-f-]{36}$/i.test(saved.id)) return saved as { id: string; fingerprint: string; retryAt: number };
  } catch { /* optional storage */ }
  return { id: crypto.randomUUID(), fingerprint, retryAt: 0 };
}
export function saveOceanSubmission(state: ReturnType<typeof oceanSubmissionState>) {
  try { sessionStorage.setItem(SUBMISSION_KEY, JSON.stringify(state)); } catch { /* optional storage */ }
}
export function isUsableOceanResult(value: any): value is OceanResult {
  try {
    return typeof value?.id === "string" && /^[0-9a-f-]{36}$/i.test(value.id) &&
      value.report?.questionnaireVersion === OCEAN_VERSION && typeof value.report.summary === "string" &&
      value.report.summary.length > 0 && OCEAN_ORDER.every(d => d in readOceanScores(value.report.scores)) &&
      typeof value.unlocked === "boolean" && typeof value.report.aiWritten === "boolean" &&
      Array.isArray(value.report.code) && value.report.code.length === 2 &&
      value.report.code.every((d: any) => OCEAN_ORDER.includes(d)) &&
      typeof value.report.letters === "string" &&
      Array.isArray(value.report.jobs) && Array.isArray(value.report.environments) &&
      Array.isArray(value.report.advice) && Array.isArray(value.report.cvKeywords);
  } catch { return false; }
}
async function oceanResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const header = response.headers.get("Retry-After");
    const seconds = header && /^\d+$/.test(header) ? Number(header) : Number(body?.retryAfter);
    const retryAt = Number.isFinite(seconds) && seconds > 0
      ? Date.now() + seconds * 1000 : 0;
    throw new OceanLeadUnavailable(retryAt);
  }
  if (!isUsableOceanResult(body)) throw new OceanLeadUnavailable();
  return body;
}
/** Public submission is CSRF-exempt. Keep response headers, unlike apiRequest's
 * generic error, and confirm the stored result is readable before clearing. */
export async function submitOceanLead(answers: OceanAnswers, locale: OceanLocale, signal: AbortSignal,
  submission: ReturnType<typeof oceanSubmissionState>) {
  saveOceanSubmission(submission);
  if (submission.retryAt > Date.now()) throw new OceanLeadUnavailable(submission.retryAt);
  try {
    const saved = await oceanResponse(await fetch("/api/public/ocean-lead/result", {
      method: "POST", credentials: "include", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, locale, questionnaireVersion: OCEAN_VERSION, submissionId: submission.id }),
    }));
    const result = await oceanResponse(await fetch(`/api/public/ocean-lead/${encodeURIComponent(saved.id)}`,
      { credentials: "include", cache: "no-store", signal,
        headers: { "X-OCEAN-Result-Verification": "1" } }));
    if (result.id !== saved.id) throw new OceanLeadUnavailable();
    return result;
  } catch (error) {
    if (error instanceof OceanLeadUnavailable) {
      submission.retryAt = error.retryAt;
      saveOceanSubmission(submission);
    }
    throw error;
  }
}

/** The Big Five keeps its validated statement order: no seed, unlike RIASEC. */
export type OceanProgress = { answers: OceanAnswers; index: number };
export function oceanResultPath(id: string) {
  return `/test-ocean/resultat/${encodeURIComponent(id)}`;
}
export function oceanUnlockUrl(id: string, locale: "fr" | "en" = "fr") {
  const path = oceanResultPath(id) + (locale === "en" ? "?lng=en" : "");
  return `/signup?${new URLSearchParams({ returnPath: path })}`;
}
export function oceanSigninUrl(id: string, locale: "fr" | "en" = "fr") {
  const path = oceanResultPath(id) + (locale === "en" ? "?lng=en" : "");
  return `/signin?${new URLSearchParams({ returnPath: path })}`;
}
export function readOceanProgress(): OceanProgress | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) || "null");
    if (!value || value.questionnaireVersion !== OCEAN_VERSION ||
      !value.answers || typeof value.answers !== "object" || Array.isArray(value.answers) ||
      !Number.isInteger(value.index) || value.index < 0 || value.index >= OCEAN_QUESTION_COUNT) return null;
    if (!Object.entries(value.answers).every(([id, answer]) => OCEAN_QUESTIONS.some(q => q.id === id) &&
      Number.isInteger(answer) && Number(answer) >= 1 && Number(answer) <= 5)) return null;
    return { answers: value.answers, index: value.index };
  } catch { return null; }
}
export function writeOceanProgress(progress: OceanProgress) {
  try { sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, questionnaireVersion: OCEAN_VERSION })); } catch { /* storage is optional */ }
}
export function clearOceanProgress() {
  try {
    sessionStorage.removeItem(PROGRESS_KEY);
    sessionStorage.removeItem(SUBMISSION_KEY);
  } catch { /* storage is optional */ }
}
export function oceanResumeIndex(answers: OceanAnswers) {
  const first = OCEAN_QUESTIONS.findIndex(question => !answers[question.id]);
  return first < 0 ? 0 : first;
}
export function oceanIdentityKey(userId?: string | number | null) {
  return userId === undefined || userId === null || userId === "" ? "anonymous" : `account:${String(userId)}`;
}
export function claimOceanResult(id: string, signal?: AbortSignal) {
  return apiRequest(`/api/ocean-lead/${encodeURIComponent(id)}/claim`, { method: "POST", signal });
}
/** Inclusive job titles (« Chef·fe ») stay readable; the job search gets the plain title. */
export function oceanJobSearchTitle(title: string) {
  return title.replace(/·\p{L}+/gu, "").replace(/\s+/g, " ").trim();
}
