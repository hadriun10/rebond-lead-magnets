import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, X } from "lucide-react";
import SEO from "@/components/SEO";
import { capture } from "@/lib/posthog";
import logo from "@/assets/rebond-logo-h96.webp";
import { LeaveLeadPartIntro, LeaveLeadTutorial } from "@/components/LeaveLeadIntro";
import { LeaveLeadLinkedin } from "@/components/LeaveLeadLinkedin";
import { LeaveLeadError, newLeaveLeadId, submitLeaveOrStay } from "@/lib/leaveLeadApi";
import {
  answeredCount,
  clearLeaveOrStayProgress,
  diagnoseLeaveOrStay,
  LEAVE_OR_STAY_PARTS,
  LEAVE_OR_STAY_LOADING_PATH,
  LEAVE_OR_STAY_PATH,
  LEAVE_OR_STAY_QUESTION_COUNT,
  LEAVE_OR_STAY_QUESTIONS,
  leaveOrStayDemo,
  leaveOrStayResultPath,
  MAGIC_OPTIONS,
  readLeaveOrStayProgress,
  SCALE_OPTIONS,
  startLeaveOrStayLoading,
  writeLeaveOrStayProgress,
  type LeaveOrStayAnswers,
  type LeaveOrStayLinkedin,
  type LeaveOrStayProgress,
  type MagicWand,
} from "@shared/leaveOrStay";

type Screen =
  | { kind: "time" }
  | { kind: "later" }
  | { kind: "tutorial"; step: 0 | 1 | 2 }
  | { kind: "part"; part: number }
  | { kind: "question" };
const ADVANCE_MS = 180;

const EMPTY: LeaveOrStayProgress = { index: 0, scale: {}, magic: null };
/** Index de la première question de chaque partie : c'est là qu'on affiche l'écran d'entrée de la partie. */
const firstIndexOfPart = (part: number) => LEAVE_OR_STAY_QUESTIONS.findIndex(item => item.part === part);

export default function LeaveLeadQuiz() {
  const [, setLocation] = useLocation();
  const demo = useMemo(() => leaveOrStayDemo(new URLSearchParams(window.location.search).get("demo")), []);
  const initial = useMemo(() => readLeaveOrStayProgress() ?? EMPTY, []);
  const [progress, setProgress] = useState<LeaveOrStayProgress>(initial);
  // Une progression déjà commencée reprend directement à sa question, sans repasser par l'introduction.
  const [screen, setScreen] = useState<Screen>(answeredCount(initial) ? { kind: "question" } : { kind: "time" });
  const [picked, setPicked] = useState<number | string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const timer = useRef<number | null>(null);
  // Un seul identifiant par diagnostic : un nouvel essai après une erreur ne crée pas de doublon.
  const submissionId = useRef<string | undefined>(undefined);

  // Raccourci d'aperçu : ?demo=1 ou ?demo=<verdict> enregistre un profil type et ouvre directement le rapport.
  useEffect(() => {
    if (!demo) return;
    let cancelled = false;
    submitLeaveOrStay(demo, null)
      .then(result => { if (!cancelled) setLocation(leaveOrStayResultPath(result.id), { replace: true }); })
      .catch(cause => { if (!cancelled) setSubmitError(cause instanceof Error ? cause.message : "Le diagnostic de démonstration n’a pas pu s’ouvrir."); });
    return () => { cancelled = true; };
  }, [demo, setLocation]);

  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  const inQuestions = screen.kind === "question" || screen.kind === "part";
  useEffect(() => {
    if (inQuestions) writeLeaveOrStayProgress(progress);
  }, [inQuestions, progress]);
  const introStep = screen.kind === "tutorial" ? `tuto${screen.step + 1}` : screen.kind === "part" ? `part${screen.part + 1}` : screen.kind;
  useEffect(() => {
    if (screen.kind !== "question") capture("leave_lead_intro", { step: introStep });
  }, [introStep]);

  const question = LEAVE_OR_STAY_QUESTIONS[progress.index];
  const answered = answeredCount(progress);
  const locked = picked !== null;

  const goTo = (index: number) => {
    setProgress(current => ({ ...current, index }));
    setScreen({ kind: "question" });
  };
  const back = () => {
    if (locked) return;
    switch (screen.kind) {
      case "later": setScreen({ kind: "time" }); return;
      case "tutorial": setScreen(screen.step === 0 ? { kind: "time" } : { kind: "tutorial", step: (screen.step - 1) as 0 | 1 }); return;
      case "part":
        if (screen.part === 0) setScreen({ kind: "tutorial", step: 2 });
        else goTo(firstIndexOfPart(screen.part) - 1);
        return;
      case "question":
        if (progress.index === firstIndexOfPart(question.part)) setScreen({ kind: "part", part: question.part });
        else goTo(progress.index - 1);
        return;
    }
  };
  const advance = (next: LeaveOrStayProgress) => {
    writeLeaveOrStayProgress(next);
    setProgress({ ...next, index: progress.index });
    const nextIndex = Math.min(progress.index + 1, LEAVE_OR_STAY_QUESTION_COUNT - 1);
    const nextPart = LEAVE_OR_STAY_QUESTIONS[nextIndex].part;
    timer.current = window.setTimeout(() => {
      setPicked(null);
      setProgress(current => ({ ...current, index: nextIndex }));
      if (nextPart !== question.part) setScreen({ kind: "part", part: nextPart });
    }, ADVANCE_MS);
  };
  const chooseScale = (value: number) => {
    if (locked || question.kind !== "scale") return;
    setPicked(value);
    advance({ ...progress, scale: { ...progress.scale, [question.n]: value } });
  };
  const chooseMagic = (value: MagicWand) => {
    if (locked || question.kind !== "magic") return;
    setPicked(value);
    advance({ ...progress, magic: value });
  };
  const nextTutorial = () => {
    if (screen.kind !== "tutorial") return;
    if (screen.step < 2) { setScreen({ kind: "tutorial", step: (screen.step + 1) as 1 | 2 }); return; }
    capture("leave_lead_questions_started");
    setProgress(current => ({ ...current, index: 0 }));
    setScreen({ kind: "part", part: 0 });
  };

  const complete = async (linkedin: LeaveOrStayLinkedin | null) => {
    if (submitting) return;
    const scale = LEAVE_OR_STAY_QUESTIONS.slice(0, 24).map(item => progress.scale[item.n]);
    const firstMissing = scale.findIndex(value => value === undefined);
    if (firstMissing >= 0) { goTo(firstMissing); return; }
    if (!progress.magic) { goTo(24); return; }
    const answers: LeaveOrStayAnswers = { scale, magic: progress.magic, linkedin: linkedin !== null };
    setSubmitting(true);
    setSubmitError("");
    try {
      submissionId.current ??= newLeaveLeadId();
      const result = await submitLeaveOrStay(answers, linkedin, submissionId.current);
      capture("leave_lead_completed", { verdict: diagnoseLeaveOrStay(answers).verdict, linkedin: linkedin !== null });
      clearLeaveOrStayProgress();
      setLocation(startLeaveOrStayLoading(result.id) ? LEAVE_OR_STAY_LOADING_PATH : leaveOrStayResultPath(result.id), { replace: true });
    } catch (cause) {
      setSubmitting(false);
      setSubmitError(cause instanceof LeaveLeadError ? cause.message : "Votre diagnostic n’a pas pu être enregistré. Vos réponses sont gardées, réessayez dans un instant.");
      capture("leave_lead_submit_failed", { status: cause instanceof LeaveLeadError ? cause.status : 0 });
    }
  };

  useEffect(() => {
    if (screen.kind === "time") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowLeft") { back(); return; }
      if (screen.kind !== "question") return;
      const value = Number(event.key);
      if (question.kind === "scale" && value >= 1 && value <= 5) chooseScale(value);
      if (question.kind === "magic" && value >= 1 && value <= MAGIC_OPTIONS.length) chooseMagic(MAGIC_OPTIONS[value - 1].value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (demo) return submitError ? <main className="llq-page"><style>{CSS}</style><section className="llq-center" role="alert">
    <h1 className="llq-title">{submitError}</h1>
  </section></main> : null;

  const quit = <Link href={LEAVE_OR_STAY_PATH} className="llq-icon" aria-label="Quitter le diagnostic (vos réponses sont gardées)"><X size={18} /></Link>;
  const backButton = (label: string, disabled = false) => <button type="button" className="llq-icon" onClick={back} disabled={disabled}
    aria-label={label} data-testid="leave-back"><ArrowLeft size={18} /></button>;
  const track = <div className="llq-track" role="progressbar" aria-valuemin={0} aria-valuemax={LEAVE_OR_STAY_QUESTION_COUNT} aria-valuenow={answered}
    aria-label={`${answered} réponses sur ${LEAVE_OR_STAY_QUESTION_COUNT}`}>
    <div className="llq-fill" style={{ width: `${Math.round(answered / LEAVE_OR_STAY_QUESTION_COUNT * 100)}%` }} />
  </div>;

  return <main className="llq-page">
    <SEO title="Diagnostic en cours | Rebond" noindex />
    <style>{CSS}</style>
    {screen.kind === "time" || screen.kind === "later" || screen.kind === "tutorial" ? <>
      <div className="llq-bar">
        {backButton("Retour", screen.kind === "time")}
        <div className="llq-dots" aria-label="Progression de l'introduction">
          {screen.kind === "tutorial" && [0, 1, 2].map(i => <span key={i} className={screen.step === i ? "on" : ""} />)}
        </div>
        {quit}
      </div>
      <img className="llq-logo" src={logo} alt="Rebond" width={132} height={32} />
      {screen.kind === "time" ? <section className="llq-center" key="intro">
        <h1 className="llq-title">Avez-vous 5 minutes devant vous ?</h1>
        <p className="llq-sub">Votre diagnostic sera plus juste si vous répondez d'une traite, au calme.</p>
        <div className="llq-options llq-narrow">
          <button type="button" className="llq-option" data-testid="leave-intro-yes" onClick={() => setScreen({ kind: "tutorial", step: 0 })}>
            <span className="llq-key">1</span>Oui, j'ai 5 minutes
          </button>
          <button type="button" className="llq-option" data-testid="leave-intro-no" onClick={() => setScreen({ kind: "later" })}>
            <span className="llq-key">2</span>Non, pas maintenant
          </button>
        </div>
      </section> : screen.kind === "later" ? <section className="llq-center" key="later">
        <h1 className="llq-title">Pas de souci, revenez quand vous aurez 5 minutes</h1>
        <p className="llq-sub">Gardez cette page en favori. Le diagnostic vous attend, toujours gratuit.</p>
        <Link className="llq-cta" href={LEAVE_OR_STAY_PATH}>Revenir à la présentation du diagnostic</Link>
      </section> : <LeaveLeadTutorial step={screen.step} onNext={nextTutorial} />}
    </> : screen.kind === "part" ? <>
      <header className="llq-bar">
        {backButton("Retour")}
        {track}
        <span className="llq-count" />
        {quit}
      </header>
      <img className="llq-logo" src={logo} alt="Rebond" width={132} height={32} />
      <LeaveLeadPartIntro part={screen.part} onContinue={() => setScreen({ kind: "question" })} />
    </> : <>
      <header className="llq-bar">
        {backButton("Question précédente", locked)}
        {track}
        <span className="llq-count" data-testid="leave-count">{question.n} / {LEAVE_OR_STAY_QUESTION_COUNT}</span>
        {quit}
      </header>
      <img className="llq-logo" src={logo} alt="Rebond" width={132} height={32} />
      <section className="llq-body">
        <p className="llq-part" data-testid="leave-part">{LEAVE_OR_STAY_PARTS[question.part]}</p>
        <h1 key={question.n} className="llq-question" data-testid="leave-question">{question.text}</h1>
        {question.kind === "scale" && <>
          <div role="radiogroup" aria-label="Votre réponse" className="llq-options">
            {SCALE_OPTIONS.map(option => {
              const on = (picked ?? progress.scale[question.n]) === option.value;
              return <button type="button" key={option.value} role="radio" aria-checked={on} disabled={locked}
                onClick={() => chooseScale(option.value)} className={`llq-option${on ? " on" : ""}`} data-testid={`leave-option-${option.value}`}>
                <span className="llq-key" aria-hidden="true">{option.value}</span>{option.label}
              </button>;
            })}
          </div>
          <p className="llq-hint">Répondez à l'instinct. Touches 1 à 5 pour aller plus vite.</p>
        </>}
        {question.kind === "magic" && <>
          <p className="llq-sub">{question.hint}</p>
          <div role="radiogroup" aria-label="Votre réponse" className="llq-options llq-options--grid">
            {MAGIC_OPTIONS.map((option, i) => {
              const on = (picked ?? progress.magic) === option.value;
              return <button type="button" key={option.value} role="radio" aria-checked={on} disabled={locked}
                onClick={() => chooseMagic(option.value)} className={`llq-option${on ? " on" : ""}`} data-testid={`leave-magic-${option.value}`}>
                <span className="llq-key" aria-hidden="true">{i + 1}</span>{option.label}
              </button>;
            })}
          </div>
        </>}
        {question.kind === "linkedin" && <>
          <p className="llq-sub">{question.hint}</p>
          <LeaveLeadLinkedin onSubmit={linkedin => void complete(linkedin)} onSkip={() => void complete(null)}
            submitting={submitting} error={submitError} />
        </>}
      </section>
    </>}
  </main>;
}

const CSS = `
  .llq-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--line:#dbe3d5;--soft:#526a59;min-height:100dvh;background:#fbf8f1;color:var(--ink);font-family:Figtree,sans-serif;display:flex;flex-direction:column}
  .llq-page *{box-sizing:border-box}
  .llq-bar{display:flex;align-items:center;gap:16px;max-width:760px;width:100%;margin:0 auto;padding:20px 24px 0}
  .llq-dots{flex:1;display:flex;justify-content:center;gap:8px}.llq-dots span{width:8px;height:8px;border-radius:999px;background:var(--line);transition:width .3s,background-color .3s}.llq-dots span.on{width:26px;background:var(--green)}
  .llq-icon{display:inline-grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}
  .llq-icon:disabled{opacity:.35;cursor:default}
  .llq-track{flex:1;height:8px;border-radius:999px;background:#e4ebdf;overflow:hidden}
  .llq-fill{height:100%;background:var(--green);border-radius:inherit;transition:width .3s ease}
  .llq-count{min-width:52px;text-align:right;font-size:14px;font-variant-numeric:tabular-nums;color:var(--soft)}
  .llq-logo{display:block;height:32px;width:auto;margin:22px auto 0}
  .llq-center,.llq-body{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:640px;width:100%;margin:0 auto;padding:40px 24px 60px;text-align:center;animation:llq-in .3s ease both}
  .llq-title{margin:0 0 8px;color:var(--deep);font-size:clamp(24px,3.4vw,34px);line-height:1.12;letter-spacing:-.04em}
  .llq-sub{margin:0 auto 22px;max-width:520px;color:var(--soft);font-size:16px;line-height:1.5}
  .llq-part{margin:0 0 10px;color:var(--green);font-size:15px;font-weight:700}
  .llq-question{display:flex;min-height:2.3em;align-items:center;justify-content:center;margin:0 0 32px;color:var(--deep);font-size:clamp(26px,4vw,38px);line-height:1.15;letter-spacing:-.035em;animation:llq-in .3s ease both}
  @keyframes llq-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .llq-options{display:grid;gap:10px}
  .llq-options--grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .llq-narrow{width:100%;max-width:520px;margin:0 auto}
  .llq-option{display:flex;align-items:center;gap:14px;width:100%;padding:16px 18px;border:1.5px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:17px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,transform .12s}
  @media(hover:hover){.llq-option:hover:not(:disabled){border-color:#9fc792;background:#f6fbf2}}
  .llq-option:disabled{cursor:default}
  .llq-option.on{border-color:var(--green);background:#eaf6e2;transform:scale(1.01)}
  .llq-option:focus-visible,.llq-icon:focus-visible,.llq-cta:focus-visible{outline:3px solid var(--green);outline-offset:2px}
  .llq-key{display:grid;place-items:center;flex:0 0 auto;width:28px;height:28px;border-radius:8px;background:#eef3ea;color:var(--soft);font-size:13px;font-weight:700}
  .llq-option.on .llq-key{background:var(--green);color:#fff}
  .llq-hint{margin:22px 0 0;color:#8a998c;font-size:13px}
  .llq-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:440px;height:54px;margin:12px auto 0;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:18px;font-weight:700;text-decoration:none;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.28)}
  .llq-cta:disabled{opacity:.45;cursor:default;box-shadow:none}
  @media(max-width:520px){
    .llq-bar{gap:10px;padding:16px 16px 0}
    .llq-center,.llq-body{padding:28px 16px 40px;justify-content:flex-start}
    .llq-question{margin-bottom:24px}
    .llq-option{padding:14px;font-size:16px}
    .llq-options--grid{grid-template-columns:1fr}
    .llq-hint{display:none}
  }
  @media(prefers-reduced-motion:reduce){.llq-center,.llq-body,.llq-question{animation:none}.llq-fill,.llq-option,.llq-dots span{transition:none}}
`;
