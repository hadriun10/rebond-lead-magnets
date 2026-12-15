import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Link } from "wouter";
import { OCEAN_OPTIONS, OCEAN_QUESTION_COUNT, OCEAN_QUESTIONS, OCEAN_VERSION, previewOceanScores, type OceanAnswers } from "@shared/ocean";
import { writeOceanProgress } from "@/lib/oceanLeadJourney";
import { OCEAN_MASTERCLASSES } from "@/lib/oceanPresentation";
import { capture } from "@/lib/posthog";
import { OceanPentagon } from "@/components/OceanPentagon";
import logo from "@/assets/rebond-logo-h96.webp";

/** Copie de l'écran de questions du test d'orientation. Les 44 affirmations Big Five gardent leur ordre validé. */
export function OceanQuestionnaire({ locale, initialAnswers = {}, initialIndex = 0, onAnswer, onComplete, onExit, busy = false, error, retryAt = 0, persistProgress = false, embedded = false }: {
  locale: "fr" | "en"; initialAnswers?: OceanAnswers; initialIndex?: number;
  onAnswer: (questionId: string, value: number) => Promise<void>;
  onComplete: (answers: OceanAnswers) => Promise<void>;
  onExit?: string; busy?: boolean; error?: string; retryAt?: number; persistProgress?: boolean;
  embedded?: boolean;
}) {
  const order = useMemo(() => OCEAN_QUESTIONS, []);
  const [answers, setAnswers] = useState<OceanAnswers>(initialAnswers);
  const initialPosition = Object.keys(initialAnswers).length
    ? (order.findIndex(question => !initialAnswers[question.id]) < 0 ? order.length - 1
      : order.findIndex(question => !initialAnswers[question.id]))
    : Math.min(initialIndex, order.length - 1);
  const [index, setIndex] = useState(initialPosition);
  const [picked, setPicked] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const [failedValue, setFailedValue] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (retryAt <= Date.now()) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [retryAt]);
  const retrySeconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  const timer = useRef<number | null>(null);
  const mounted = useRef(false);
  const answered = Object.keys(answers).length;
  const question = order[index];

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (persistProgress) writeOceanProgress({ answers, index });
  }, [answers, index, persistProgress]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (saving || busy || answered === OCEAN_QUESTION_COUNT) return;
      if (event.key === "ArrowLeft" && index > 0) setIndex(i => i - 1);
      const value = Number(event.key);
      if (value >= 1 && value <= 5) void choose(value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const choose = async (value: number) => {
    if (!question || saving || busy || answered === OCEAN_QUESTION_COUNT) return;
    setPicked(value);
    setAnswerError("");
    setFailedValue(null);
    setSaving(true);
    const next = { ...answers, [question.id]: value };
    try {
      await onAnswer(question.id, value);
      if (!mounted.current) return;
      // Persist synchronously before the last-answer timer can submit/navigate.
      if (persistProgress) writeOceanProgress({ answers: next, index });
      setAnswers(next);
      timer.current = window.setTimeout(() => {
        if (!mounted.current) return;
        setPicked(null);
        if (Object.keys(next).length === OCEAN_QUESTIONS.length) void onComplete(next);
        else {
          const missingIndex = order.findIndex(q => !next[q.id]);
          setIndex(missingIndex < 0 ? 0 : missingIndex);
        }
        setSaving(false);
      }, 180);
    } catch {
      if (!mounted.current) return;
      setSaving(false);
      setFailedValue(value);
      setAnswerError(locale === "fr" ? "Cette réponse n’a pas été enregistrée." : "This answer could not be saved.");
    }
  };
  const progress = Math.round(answered / order.length * 100);
  const liveScores = previewOceanScores(picked !== null && question ? { ...answers, [question.id]: picked } : answers);
  const reportPhase = busy || Boolean(error && answered === OCEAN_QUESTION_COUNT);
  const retryReport = <button type="button" disabled={retrySeconds > 0}
    onClick={() => void onComplete(answers)} className="olq-retry">
    {retrySeconds > 0 ? (locale === "fr" ? `Réessayer dans ${retrySeconds} s` : `Retry in ${retrySeconds} s`)
      : error ? (locale === "fr" ? "Réessayer le calcul" : "Retry calculation")
        : (locale === "fr" ? "Afficher mon rapport" : "Show my report")}</button>;
  return <main className={`olq-page${embedded ? " olq-page--embedded" : ""}`}>
    <style>{QUESTIONNAIRE_CSS}</style>
    {!reportPhase && <><header className="olq-bar olq-question-bar">
      <button type="button" className="olq-icon" onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0 || busy || saving}
        aria-label={locale === "fr" ? "Question précédente" : "Previous question"}><ArrowLeft size={18} /></button>
      <div className="olq-track" role="progressbar" aria-valuemin={0} aria-valuemax={OCEAN_QUESTION_COUNT} aria-valuenow={answered}
        aria-label={`${answered} ${locale === "fr" ? "réponses sur" : "answers out of"} ${OCEAN_QUESTION_COUNT}`}>
        <div className="olq-fill" style={{ width: `${progress}%` }} />
      </div>
      <span className="olq-count">{index + 1} / {OCEAN_QUESTION_COUNT}</span>
      {onExit && <Link href={onExit} className="olq-icon" aria-label={locale === "fr" ? "Quitter le test (vos réponses sont gardées)" : "Leave the test (your answers are saved)"}><X size={18} /></Link>}
    </header>
    <img className="olq-logo" src={logo} alt="Rebond" width={132} height={32} /></>}
    {reportPhase ? <section className="olq-done" aria-live="polite">
      <OceanPentagon scores={liveScores} animate size={260} locale={locale} />
      <h1>{busy ? locale === "fr" ? "Nous dessinons votre profil" : "We are drawing your profile"
        : locale === "fr" ? "Le calcul n’a pas abouti" : "The calculation did not complete"}</h1>
      <p>{busy ? locale === "fr" ? "Vos 5 scores, vos 2 traits dominants et les pistes de métiers qui vont avec." : "Your 5 scores, your 2 dominant traits and matching career ideas."
        : locale === "fr" ? "Vos 44 réponses sont gardées." : "Your 44 answers are saved."}</p>
      {!busy && <><p className="olq-error" role="alert">{error}</p>{retryReport}</>}
    </section> : <section className="olq-body">
      <span className="sr-only">{answered} {locale === "fr" ? "réponses enregistrées" : "answers saved"}</span>
      <p className="olq-num">{locale === "fr" ? "Affirmation" : "Statement"} {index + 1}</p>
      <h1 key={question.id} className="olq-question" data-testid="ocean-question">{locale === "fr" ? question.textFr : question.textEn}</h1>
      <div role="radiogroup" aria-label={locale === "fr" ? "Votre réponse" : "Your answer"} className="olq-options">
        {OCEAN_OPTIONS.map(option => {
          const on = (picked ?? answers[question.id]) === option.value;
          return <button type="button" key={option.value} role="radio" aria-checked={on}
            disabled={saving || busy || answered === OCEAN_QUESTION_COUNT} onClick={() => void choose(option.value)}
            className={`olq-option ${on ? "on" : ""}`} data-testid={`ocean-option-${option.value}`}>
            <span className="olq-key" aria-hidden="true">{option.value}</span>{locale === "fr" ? option.textFr : option.textEn}
          </button>;
        })}
      </div>
      <p className="olq-hint">{locale === "fr" ? "Répondez à l'instinct. Touches 1 à 5 pour aller plus vite." : "Go with your instinct. Use keys 1 to 5 to answer faster."}</p>
      {(error || answerError) && <p className="olq-error" role="alert">{answerError || error}</p>}
      {failedValue !== null && <button type="button" onClick={() => void choose(failedValue)} className="olq-retry">
        {locale === "fr" ? "Réessayer l’enregistrement" : "Retry saving this answer"}</button>}
      {answered === OCEAN_QUESTIONS.length && retryReport}
      <p className="olq-masterclass">{locale === "fr" ? "Mettez des mots sur vos qualités avec la masterclass " : "Put words to your qualities with the masterclass "}
        <a href={OCEAN_MASTERCLASSES.duringTest.href} target="_blank" rel="noopener noreferrer" data-testid="ocean-test-masterclass"
          onClick={() => capture("ocean_lead_masterclass_clicked", { step: "questions", href: OCEAN_MASTERCLASSES.duringTest.href })}>
          {OCEAN_MASTERCLASSES.duringTest[locale]}</a></p>
    </section>}
    <span className="sr-only">{OCEAN_VERSION}</span>
  </main>;
}

const QUESTIONNAIRE_CSS = `
  .olq-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--line:#dbe3d5;min-height:100dvh;background:#fbf8f1;color:var(--ink);font-family:Figtree,sans-serif;display:flex;flex-direction:column}
  .olq-page--embedded{min-height:min(850px,calc(100dvh - 190px));border:1px solid var(--line);border-radius:18px;overflow:hidden}
  .olq-question-bar{display:flex;align-items:center;gap:16px;max-width:760px;width:100%;margin:0 auto;padding:20px 24px 0}
  .olq-track{flex:1;height:8px;border-radius:999px;background:#e4ebdf;overflow:hidden}.olq-fill{height:100%;background:var(--green);border-radius:inherit;transition:width .3s ease}
  .olq-count{font-size:14px;font-variant-numeric:tabular-nums;color:#526a59;min-width:52px;text-align:right}
  .olq-icon{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}.olq-icon:disabled{opacity:.35;cursor:default}
  .olq-logo{display:block;height:32px;width:auto;margin:22px auto 0}
  .olq-body{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:640px;width:100%;margin:0 auto;padding:40px 24px 60px;text-align:center}
  .olq-num{margin:0 0 10px;font-size:15px;font-weight:600;color:var(--green)}
  .olq-question{display:flex;min-height:2.3em;align-items:center;justify-content:center;margin:0 0 36px;color:var(--deep);font-size:clamp(26px,4vw,38px);line-height:1.15;letter-spacing:-.035em;animation:olq-in .3s ease both}
  @keyframes olq-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .olq-options{display:grid;gap:10px}
  .olq-option{display:flex;align-items:center;gap:14px;width:100%;padding:16px 18px;border:1.5px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:17px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,transform .12s}
  @media(hover:hover){.olq-option:hover{border-color:#9fc792;background:#f6fbf2}}
  .olq-option.on{border-color:var(--green);background:#eaf6e2;transform:scale(1.01)}
  .olq-key{width:28px;height:28px;flex:0 0 auto;border-radius:8px;display:grid;place-items:center;background:#eef3ea;color:#526a59;font-size:13px;font-weight:700}.olq-option.on .olq-key{background:var(--green);color:#fff}
  .olq-hint{margin-top:22px;color:#8a998c;font-size:13px}.olq-masterclass{margin:18px 0 0;color:#8a998c;font-size:13px;line-height:1.5}.olq-masterclass a{color:var(--ink);text-decoration:underline;text-underline-offset:3px}.olq-error{margin:14px 0 0;color:#a5432a}.olq-retry{margin:16px auto 0;min-height:48px;padding:0 24px;border:0;border-radius:14px;background:var(--green);color:#fff;font:inherit;font-weight:600;cursor:pointer}.olq-retry:disabled{opacity:.5;cursor:wait}
  .olq-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;text-align:center}.olq-done h1{margin:14px 0 8px;color:var(--deep);font-size:30px;letter-spacing:-.04em}.olq-done p{margin:0;color:#526a59;font-size:17px}
  @media(max-width:520px){.olq-body{padding:28px 16px 40px;justify-content:flex-start}.olq-question{margin-bottom:26px}.olq-option{padding:14px;font-size:16px}.olq-hint{display:none}.olq-page--embedded{min-height:calc(100dvh - 260px);margin-bottom:88px}}
  @media(prefers-reduced-motion:reduce){.olq-question{animation:none}.olq-fill,.olq-option{transition:none}}
`;
