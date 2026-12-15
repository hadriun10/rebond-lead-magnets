import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import SEO from "@/components/SEO";
import { OceanQuestionnaire } from "@/components/OceanQuestionnaire";
import { OceanLeadIntro } from "@/components/OceanLeadIntro";
import { capture } from "@/lib/posthog";
import { clearOceanProgress, readOceanProgress, oceanResultPath, oceanSubmissionState, OceanLeadUnavailable, submitOceanLead } from "@/lib/oceanLeadJourney";
import { OCEAN_QUESTION_COUNT, type OceanAnswers, type OceanLocale } from "@shared/ocean";
import { OceanAppFrame } from "@/components/OceanAppFrame";

const HALFWAY = OCEAN_QUESTION_COUNT / 2;

export default function OceanLeadQuiz({ inApp = false }: { inApp?: boolean }) {
  const [, setLocation] = useLocation();
  const { i18n } = useTranslation();
  const locale: OceanLocale = i18n.language.toLowerCase().startsWith("en") ? "en" : "fr";
  const initial = useMemo(() => readOceanProgress() || { answers: {}, index: 0 }, []);
  const initialSubmission = useMemo(() => Object.keys(initial.answers).length === OCEAN_QUESTION_COUNT
    ? oceanSubmissionState(initial.answers, locale) : null, []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const [retryAt, setRetryAt] = useState(initialSubmission?.retryAt || 0);
  const submission = useRef<ReturnType<typeof oceanSubmissionState> | null>(initialSubmission);
  const [showIntro, setShowIntro] = useState(Object.keys(initial.answers).length === 0);
  const savedIds = useRef(new Set(Object.keys(initial.answers)));
  const halfwaySent = useRef(savedIds.current.size >= HALFWAY);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const saveAnswer = useCallback(async (questionId: string, _value: number) => {
    setError("");
    savedIds.current.add(questionId);
    if (savedIds.current.size === HALFWAY && !halfwaySent.current) {
      halfwaySent.current = true;
      capture("ocean_lead_halfway");
    }
  }, []);
  const complete = async (finalAnswers: OceanAnswers) => {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    const startedAt = performance.now();
    capture("ocean_lead_questions_completed");
    controller.current?.abort();
    controller.current = new AbortController();
    try {
      const next = oceanSubmissionState(finalAnswers, locale);
      const current = submission.current?.fingerprint === next.fingerprint ? submission.current : next;
      submission.current = current;
      const saved = await submitOceanLead(finalAnswers, locale, controller.current.signal, current);
      if (controller.current.signal.aborted) return;
      await new Promise(resolve => window.setTimeout(resolve, Math.max(0, 2500 - (performance.now() - startedAt))));
      if (controller.current.signal.aborted) return;
      clearOceanProgress();
      capture("ocean_lead_completed", { locked: Boolean(saved.report.locked), ai_written: Boolean(saved.report.aiWritten) });
      setLocation(`${oceanResultPath(saved.id)}${locale === "en" ? "?lng=en" : ""}`, { replace: true });
    } catch (cause) {
      if (controller.current?.signal.aborted) return;
      setBusy(false);
      setRetryAt(cause instanceof OceanLeadUnavailable ? cause.retryAt : 0);
      setError(locale === "fr"
        ? "Le rapport n’est pas disponible pour le moment. Vos 44 réponses sont conservées dans cet onglet. Réessayez sans refaire le test."
        : "The report is temporarily unavailable. Your 44 answers are kept in this tab. Retry without taking the test again.");
      capture("ocean_lead_failed");
    } finally { active.current = false; }
  };
  const leaveIntro = () => setLocation(`/test-ocean${locale === "en" ? "?lng=en" : ""}`);
  const content = <>
    <SEO title={locale === "fr" ? "Test OCEAN en cours" : "OCEAN test in progress"} noindex />
    {showIntro
      ? <OceanLeadIntro locale={locale} onStart={() => { capture("ocean_lead_questions_started"); setShowIntro(false); }} onLater={leaveIntro} embedded={inApp} />
      : <OceanQuestionnaire locale={locale} initialAnswers={initial.answers} initialIndex={initial.index}
        onAnswer={saveAnswer} onComplete={complete} onExit={`/test-ocean${locale === "en" ? "?lng=en" : ""}`} busy={busy} error={error} retryAt={retryAt} persistProgress embedded={inApp} />}
  </>;
  return inApp ? <OceanAppFrame
    title={locale === "fr" ? "Test OCEAN" : "OCEAN test"}
    subtitle={locale === "fr" ? "Répondez à votre rythme. Votre progression est conservée dans cet onglet." : "Answer at your own pace. Your progress is saved in this tab."}
  >{content}</OceanAppFrame> : content;
}
