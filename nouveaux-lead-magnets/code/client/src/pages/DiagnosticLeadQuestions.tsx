import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import SEO from "@/components/SEO";
import logo from "@/assets/rebond-logo-h96.webp";
import { DiagnosticLeadTutorial } from "@/components/DiagnosticLeadIntro";
import { capture } from "@/lib/posthog";
import {
  DIAGNOSTIC_PARTS, DIAGNOSTIC_QUESTIONS, LIKERT_OPTIONS, parseDiagnosticAnswers,
  type DiagnosticAnswers, type DiagnosticQuestion,
} from "@shared/diagnosticLeadQuestions";
import {
  answeredCount, DIAGNOSTIC_LEAD_LOADING_PATH, DIAGNOSTIC_LEAD_PATH, readDiagnosticProgress,
  takeDiagnosticError, writeDiagnosticProgress,
} from "@/lib/diagnosticLeadJourney";

/**
 * Les 15 questions du diagnostic, une par écran, au format des tests Rebond.
 * Avant la question 1 : « Avez-vous 5 minutes ? » puis un tutoriel en 3 étapes, repris du
 * lead magnet « Partir ou rester ». Une progression déjà commencée reprend directement à sa question.
 * Les réponses restent dans l'onglet : un rechargement reprend où la personne s'était arrêtée.
 */

type Screen = { kind: "time" } | { kind: "later" } | { kind: "tutorial"; step: 0 | 1 | 2 } | { kind: "question" };

const TOTAL = DIAGNOSTIC_QUESTIONS.length;
const HALFWAY = Math.ceil(TOTAL / 2);

export default function DiagnosticLeadQuestions() {
  const [, setLocation] = useLocation();
  const initial = useMemo(() => readDiagnosticProgress() ?? { answers: {}, index: 0 }, []);
  const [answers, setAnswers] = useState<Partial<DiagnosticAnswers>>(initial.answers);
  const [index, setIndex] = useState(initial.index);
  const [error, setError] = useState(() => takeDiagnosticError());
  const [picked, setPicked] = useState<string | number | null>(null);
  const timer = useRef<number | null>(null);
  const halfwaySent = useRef(answeredCount(initial.answers) >= HALFWAY);
  const question = DIAGNOSTIC_QUESTIONS[index];
  const [screen, setScreen] = useState<Screen>(answeredCount(initial.answers) ? { kind: "question" } : { kind: "time" });
  const introStep = screen.kind === "tutorial" ? `tuto${screen.step + 1}` : screen.kind;

  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (screen.kind !== "question") capture("diagnostic_lead_intro", { step: introStep });
  }, [introStep]);

  const backIntro = () => {
    if (screen.kind === "later") setScreen({ kind: "time" });
    else if (screen.kind === "tutorial") setScreen(screen.step === 0 ? { kind: "time" } : { kind: "tutorial", step: (screen.step - 1) as 0 | 1 });
  };
  const nextTutorial = () => {
    if (screen.kind !== "tutorial") return;
    if (screen.step < 2) { setScreen({ kind: "tutorial", step: (screen.step + 1) as 1 | 2 }); return; }
    capture("diagnostic_lead_questions_started");
    setIndex(0);
    setScreen({ kind: "question" });
  };
  /** Depuis la question 1, le retour ramène à la dernière étape du tutoriel. */
  const backQuestion = () => {
    if (index > 0) setIndex(index - 1);
    else setScreen({ kind: "tutorial", step: 2 });
  };
  useEffect(() => { writeDiagnosticProgress({ answers, index }); }, [answers, index]);

  /** Enregistre la réponse puis passe à la question suivante, ou au chargement après la dernière. */
  const commit = (value: DiagnosticAnswers[keyof DiagnosticAnswers]) => {
    const next = { ...answers, [question.id]: value } as Partial<DiagnosticAnswers>;
    setAnswers(next);
    setError("");
    writeDiagnosticProgress({ answers: next, index });
    if (!halfwaySent.current && answeredCount(next) >= HALFWAY) {
      halfwaySent.current = true;
      capture("diagnostic_lead_halfway");
    }
    if (index < TOTAL - 1) { setIndex(index + 1); return; }
    try {
      parseDiagnosticAnswers(next);
    } catch {
      // Une réponse manque (retour en arrière, stockage vidé) : on y retourne.
      const missing = DIAGNOSTIC_QUESTIONS.findIndex((item) => next[item.id] === undefined);
      setIndex(missing < 0 ? 0 : missing);
      setError("Il manque une réponse à cette question.");
      return;
    }
    capture("diagnostic_lead_questions_completed");
    setLocation(DIAGNOSTIC_LEAD_LOADING_PATH);
  };

  /** Choix unique : petite pause pour montrer la sélection, puis question suivante. */
  const choose = (value: string | number) => {
    if (picked !== null) return;
    setPicked(value);
    timer.current = window.setTimeout(() => {
      setPicked(null);
      commit(value as DiagnosticAnswers[keyof DiagnosticAnswers]);
    }, 180);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return;
      if (screen.kind !== "question") { if (event.key === "ArrowLeft") backIntro(); return; }
      if (event.key === "ArrowLeft") { backQuestion(); return; }
      if (question.kind !== "single" && question.kind !== "likert") return;
      const values = question.kind === "likert" ? LIKERT_OPTIONS.map((option) => option.value) : Object.keys(question.options);
      const position = Number(event.key);
      if (position >= 1 && position <= values.length) choose(values[position - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answered = answeredCount(answers);
  const progress = Math.round((answered / TOTAL) * 100);
  const quit = <Link href={DIAGNOSTIC_LEAD_PATH} className="dgq-icon" aria-label="Quitter le diagnostic (vos réponses sont gardées)"><X size={18} /></Link>;

  if (screen.kind !== "question") {
    return (
      <main className="dgq">
        <SEO title="Diagnostic de votre recherche d'emploi | Rebond" noindex languageOverride="fr" omitOgLocaleAlternate />
        <style>{CSS}</style>
        <div className="dgq-bar">
          <button type="button" className="dgq-icon" onClick={backIntro} disabled={screen.kind === "time"} aria-label="Retour" data-testid="diagnostic-back">
            <ArrowLeft size={18} />
          </button>
          <div className="dgq-dots" aria-label="Progression de l'introduction">
            {screen.kind === "tutorial" && [0, 1, 2].map((i) => <span key={i} className={screen.step === i ? "on" : ""} />)}
          </div>
          {quit}
        </div>
        <img className="dgq-logo" src={logo} alt="Rebond" width={132} height={32} />
        {screen.kind === "time" ? (
          <section className="dgq-center" key="intro">
            <h1 className="dgq-title">Avez-vous 5 minutes devant vous ?</h1>
            <p className="dgq-sub">Votre plan sera plus juste si vous répondez d'une traite, au calme.</p>
            <div className="dgq-options dgq-narrow">
              <button type="button" className="dgq-option" data-testid="diagnostic-intro-yes" onClick={() => setScreen({ kind: "tutorial", step: 0 })}>
                <span className="dgq-key">1</span>Oui, j'ai 5 minutes
              </button>
              <button type="button" className="dgq-option" data-testid="diagnostic-intro-no" onClick={() => setScreen({ kind: "later" })}>
                <span className="dgq-key">2</span>Non, pas maintenant
              </button>
            </div>
          </section>
        ) : screen.kind === "later" ? (
          <section className="dgq-center" key="later">
            <h1 className="dgq-title">Pas de souci, revenez quand vous aurez 5 minutes</h1>
            <p className="dgq-sub">Gardez cette page en favori. Le diagnostic vous attend, toujours gratuit.</p>
            <Link className="dgq-cta" href={DIAGNOSTIC_LEAD_PATH}>Revenir à la présentation du diagnostic</Link>
          </section>
        ) : <DiagnosticLeadTutorial step={screen.step} onNext={nextTutorial} />}
      </main>
    );
  }

  return (
    <main className="dgq replay-mask">
      <SEO title="Diagnostic de votre recherche d'emploi en cours | Rebond" noindex languageOverride="fr" omitOgLocaleAlternate />
      <style>{CSS}</style>
      <header className="dgq-bar">
        <button type="button" className="dgq-icon" onClick={backQuestion} aria-label="Question précédente" data-testid="diagnostic-back">
          <ArrowLeft size={18} />
        </button>
        <div className="dgq-track" role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={answered} aria-label={`${answered} réponses sur ${TOTAL}`}>
          <div className="dgq-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="dgq-count">{index + 1} / {TOTAL}</span>
        {quit}
      </header>
      <img className="dgq-logo" src={logo} alt="Rebond" width={132} height={32} />
      <section className="dgq-body">
        <p className="dgq-part">{DIAGNOSTIC_PARTS[question.part]}</p>
        <h1 key={question.id} className="dgq-question" data-testid="diagnostic-question">{question.text}</h1>
        <Answer key={`answer-${question.id}`} question={question} value={answers[question.id]} picked={picked} onChoose={choose} onCommit={commit} />
        {error && <p className="dgq-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}

function Answer({ question, value, picked, onChoose, onCommit }: {
  question: DiagnosticQuestion;
  value: unknown;
  picked: string | number | null;
  onChoose: (value: string | number) => void;
  onCommit: (value: any) => void;
}) {
  const [selection, setSelection] = useState<string[]>(Array.isArray(value) ? value : []);
  const [text, setText] = useState(typeof value === "string" ? value : "");

  if (question.kind === "single" || question.kind === "likert") {
    const options = question.kind === "likert"
      ? LIKERT_OPTIONS.map((option) => ({ value: option.value as string | number, label: option.label }))
      : Object.entries(question.options).map(([key, label]) => ({ value: key as string | number, label }));
    return (
      <div role="radiogroup" aria-label="Votre réponse" className="dgq-options">
        {options.map((option, position) => {
          const on = (picked ?? value) === option.value;
          return (
            <button type="button" key={String(option.value)} role="radio" aria-checked={on} className={`dgq-option${on ? " on" : ""}`}
              disabled={picked !== null} onClick={() => onChoose(option.value)} data-testid={`diagnostic-option-${option.value}`}>
              <span className="dgq-key" aria-hidden="true">{position + 1}</span>{option.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.kind === "multi") {
    const toggle = (key: string) => setSelection((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
    return (
      <>
        <div role="group" aria-label="Vos réponses" className="dgq-options">
          {Object.entries(question.options).map(([key, label]) => {
            const on = selection.includes(key);
            return (
              <button type="button" key={key} role="checkbox" aria-checked={on} className={`dgq-option${on ? " on" : ""}`} onClick={() => toggle(key)} data-testid={`diagnostic-option-${key}`}>
                <span className="dgq-key dgq-box" aria-hidden="true">{on && <Check size={15} />}</span>{label}
              </button>
            );
          })}
        </div>
        <button type="button" className="dgq-next" onClick={() => onCommit(selection)} data-testid="diagnostic-next">
          {selection.length ? "Continuer" : "Aucune de ces réponses"} <ArrowRight size={17} aria-hidden="true" />
        </button>
      </>
    );
  }

  const valid = text.replace(/\s+/g, " ").trim().length >= 2;
  return (
    <form className="dgq-form" onSubmit={(event) => { event.preventDefault(); if (valid) onCommit(text.replace(/\s+/g, " ").trim()); }}>
      <input className="dgq-input" value={text} onChange={(event) => setText(event.target.value)} placeholder={question.placeholder}
        maxLength={question.maxLength} aria-label={question.text} autoFocus autoComplete="organization-title" data-testid="diagnostic-text" />
      <button type="submit" className="dgq-next" disabled={!valid} data-testid="diagnostic-next">Continuer <ArrowRight size={17} aria-hidden="true" /></button>
    </form>
  );
}

const CSS = `
  .dgq{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--line:#dbe3d5;--soft:#526a59;min-height:100dvh;background:#fbf8f1;color:var(--ink);font-family:Figtree,sans-serif;display:flex;flex-direction:column}
  .dgq *{box-sizing:border-box}
  .dgq-bar{display:flex;align-items:center;gap:16px;max-width:760px;width:100%;margin:0 auto;padding:20px 24px 0}
  .dgq-track{flex:1;height:8px;border-radius:999px;background:#e4ebdf;overflow:hidden}
  .dgq-fill{height:100%;background:var(--green);border-radius:inherit;transition:width .3s ease}
  .dgq-count{font-size:14px;font-variant-numeric:tabular-nums;color:#526a59;min-width:52px;text-align:right}
  .dgq-icon{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}
  .dgq-icon:disabled{opacity:.35;cursor:default}
  .dgq-dots{flex:1;display:flex;justify-content:center;gap:8px}.dgq-dots span{width:8px;height:8px;border-radius:999px;background:var(--line);transition:width .3s,background-color .3s}.dgq-dots span.on{width:26px;background:var(--green)}
  .dgq-center{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:640px;width:100%;margin:0 auto;padding:40px 24px 60px;text-align:center;animation:dgq-in .3s ease both}
  .dgq-title{margin:0 0 8px;color:var(--deep);font-size:clamp(24px,3.4vw,34px);line-height:1.12;letter-spacing:-.04em}
  .dgq-sub{margin:0 auto 22px;max-width:520px;color:var(--soft);font-size:16px;line-height:1.5}
  .dgq-narrow{width:100%;max-width:520px;margin:0 auto}
  .dgq-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:440px;height:54px;margin:12px auto 0;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:18px;font-weight:700;text-decoration:none;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.28)}
  .dgq-cta:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .dgq-logo{display:block;height:32px;width:auto;margin:22px auto 0}
  .dgq-body{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:640px;width:100%;margin:0 auto;padding:40px 24px 60px;text-align:center}
  .dgq-part{margin:0 0 10px;font-size:15px;font-weight:600;color:var(--green)}
  .dgq-question{display:flex;min-height:2.3em;align-items:center;justify-content:center;margin:0 0 36px;color:var(--deep);font-size:clamp(24px,3.6vw,34px);line-height:1.18;letter-spacing:-.03em;animation:dgq-in .3s ease both}
  @keyframes dgq-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .dgq-options{display:grid;gap:10px}
  .dgq-option{display:flex;align-items:center;gap:14px;width:100%;padding:16px 18px;border:1.5px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:17px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,transform .12s}
  @media(hover:hover){.dgq-option:hover{border-color:#9fc792;background:#f6fbf2}}
  .dgq-option:focus-visible,.dgq-next:focus-visible,.dgq-icon:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .dgq-option.on{border-color:var(--green);background:#eaf6e2;transform:scale(1.01)}
  .dgq-key{width:28px;height:28px;flex:0 0 auto;border-radius:8px;display:grid;place-items:center;background:#eef3ea;color:#526a59;font-size:13px;font-weight:700}
  .dgq-option.on .dgq-key{background:var(--green);color:#fff}
  .dgq-form{display:grid;gap:14px}
  .dgq-input{width:100%;border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:16px 18px;font:inherit;font-size:18px;color:var(--ink)}
  .dgq-input:focus{outline:none;border-color:var(--green);box-shadow:0 0 0 3px rgba(45,147,38,.15)}
  .dgq-next{justify-self:center;margin:18px auto 0;display:inline-flex;align-items:center;gap:8px;min-height:50px;padding:0 26px;border:0;border-radius:14px;background:var(--green);color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
  .dgq-form .dgq-next{margin-top:4px}
  .dgq-next:disabled{opacity:.45;cursor:default}
  .dgq-error{margin:16px 0 0;color:#a5432a}
  @media(max-width:520px){.dgq-bar{gap:10px;padding:16px 16px 0}.dgq-center{padding:28px 16px 40px;justify-content:flex-start}.dgq-body{padding:28px 16px 40px;justify-content:flex-start}.dgq-question{margin-bottom:26px}.dgq-option{padding:14px;font-size:16px}}
  @media(prefers-reduced-motion:reduce){.dgq-question,.dgq-center{animation:none}.dgq-dots span{transition:none}.dgq-fill,.dgq-option{transition:none}}
`;
