import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Check, Lightbulb } from "lucide-react";
import SEO from "@/components/SEO";
import { capture } from "@/lib/posthog";
import { parseDiagnosticAnswers, type DiagnosticAnswers } from "@shared/diagnosticLeadQuestions";
import {
  clearDiagnosticProgress, DIAGNOSTIC_LEAD_PATH, DIAGNOSTIC_LEAD_QUESTIONS_PATH, diagnosticResultPath,
  DiagnosticSubmitError, isLockedDiagnostic, readDiagnosticProgress, setDiagnosticError, submitDiagnostic,
} from "@/lib/diagnosticLeadJourney";

/**
 * Chargement avant le résultat (maquette « Le chargement avant le résultat ») :
 * 6 à 8 secondes, les étapes avancent une par une et le conseil change en cours de route.
 * La page envoie elle-même les réponses : un rechargement rejoue le même diagnostic.
 */

const PHASES = [
  "Nous relisons vos candidatures du mois dernier.",
  "Nous repérons l'étape où votre recherche bloque.",
  "Nous choisissons vos 6 actions.",
  "Nous préparons votre plan sur 60 jours.",
];
/** Conseils repris de la maquette (« Le saviez-vous ? »). */
const TIPS = [
  "Une candidature recommandée par quelqu'un de l'entreprise a bien plus de chances d'être lue.",
  "Postulez dans la semaine où l'offre est publiée. C'est là que le recruteur lit encore chaque candidature.",
  "Un message court à la bonne personne obtient plus de réponses qu'une candidature envoyée à froid.",
  "En entretien, une qualité se prouve par un exemple réel. Préparez-en un par qualité.",
];
const MIN_DURATION_MS = 7000;
const TIP_EVERY_MS = 3500;

export default function DiagnosticLeadLoading() {
  const [, setLocation] = useLocation();
  const [elapsed, setElapsed] = useState(0);
  const [doneId, setDoneId] = useState("");
  const started = useRef(Date.now());

  useEffect(() => {
    let answers: DiagnosticAnswers;
    try {
      answers = parseDiagnosticAnswers(readDiagnosticProgress()?.answers);
    } catch {
      setLocation(readDiagnosticProgress() ? DIAGNOSTIC_LEAD_QUESTIONS_PATH : DIAGNOSTIC_LEAD_PATH, { replace: true });
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 30_000);
    void (async () => {
      try {
        const result = await submitDiagnostic(answers, controller.signal);
        const wait = Math.max(0, MIN_DURATION_MS - (Date.now() - started.current));
        await new Promise((resolve) => window.setTimeout(resolve, wait));
        if (controller.signal.aborted) return;
        capture("diagnostic_lead_completed", { blocage: result.report.blocage, days: result.report.days, locked: isLockedDiagnostic(result.report) });
        clearDiagnosticProgress();
        setDoneId(result.id);
      } catch (error) {
        // Page quittée (ou effet rejoué par React) : rien à signaler.
        if (controller.signal.aborted && !timedOut) return;
        if (timedOut) {
          setDiagnosticError("Le diagnostic prend plus de temps que prévu. Vos réponses sont gardées. Réessayez dans quelques instants.");
          capture("diagnostic_lead_failed", { error_type: "timeout" });
        } else {
          const status = error instanceof DiagnosticSubmitError ? error.status : 0;
          setDiagnosticError(error instanceof DiagnosticSubmitError ? error.message : "Le diagnostic n’a pas abouti. Vos réponses sont gardées. Réessayez dans quelques instants.");
          capture("diagnostic_lead_failed", { http_status: status || undefined, error_type: status ? "http" : "network" });
        }
        setLocation(DIAGNOSTIC_LEAD_QUESTIONS_PATH, { replace: true });
      } finally {
        window.clearTimeout(timeout);
      }
    })();
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [setLocation]);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed(Date.now() - started.current), 80);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!doneId) return;
    const timer = window.setTimeout(() => setLocation(diagnosticResultPath(doneId), { replace: true }), 600);
    return () => window.clearTimeout(timer);
  }, [doneId, setLocation]);

  // La progression suit la durée minimale, puis attend la réponse à 95 % ; seul un vrai résultat mène à 100 %.
  const progress = doneId ? 100 : Math.min(95, Math.round((elapsed / MIN_DURATION_MS) * 100));
  const current = doneId ? PHASES.length : Math.min(PHASES.length - 1, Math.floor((elapsed / MIN_DURATION_MS) * PHASES.length));
  const tip = TIPS[Math.floor(elapsed / TIP_EVERY_MS) % TIPS.length];

  return (
    <main className="dgld">
      <SEO title="Préparation de votre plan | Rebond" noindex languageOverride="fr" omitOgLocaleAlternate />
      <style>{CSS}</style>
      <div className="dgld-in" aria-live="polite">
        <div className="dgld-ring" style={{ background: `conic-gradient(#2d9326 ${progress * 3.6}deg, #e8eee5 0deg)` }}
          role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={`Préparation de votre plan : ${progress} %`}>
          <div className="dgld-hole" />
          <strong>{progress} %</strong>
        </div>
        <h1>Préparation de votre plan</h1>
        <ul className="dgld-phases">
          {PHASES.map((phase, position) => {
            const state = position < current ? "ok" : position === current ? "now" : "todo";
            return <li key={phase} className={state}><i aria-hidden="true">{state === "ok" && <Check size={13} strokeWidth={3} />}</i>{phase}</li>;
          })}
        </ul>
        <aside className="dgld-tip">
          <div className="dgld-tip-h"><Lightbulb size={18} aria-hidden="true" />Le saviez-vous ?</div>
          <p>{tip}</p>
        </aside>
      </div>
    </main>
  );
}

const CSS = `
  .dgld{min-height:100dvh;background:#fff;color:#123d28;display:flex;align-items:center;justify-content:center;padding:48px 24px;font-family:Figtree,sans-serif}
  .dgld *{box-sizing:border-box}
  .dgld-in{width:100%;max-width:560px;display:grid;justify-items:center;gap:22px;text-align:center}
  .dgld-ring{position:relative;display:grid;place-items:center;width:176px;height:176px;border-radius:50%}
  .dgld-hole{position:absolute;inset:10px;border-radius:50%;background:#fff}
  .dgld-ring strong{position:relative;font-size:36px;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
  .dgld h1{margin:0;font-size:30px;font-weight:600;letter-spacing:-.04em;color:#082b1b}
  .dgld-phases{list-style:none;margin:0;padding:0;display:grid;gap:10px;text-align:left;font-size:15.5px;justify-self:stretch;max-width:420px;margin-inline:auto}
  .dgld-phases li{display:flex;gap:10px;align-items:center}
  .dgld-phases i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:none;border:2px solid #d8e1d0;color:#fff}
  .dgld-phases li.ok i{background:#2d9326;border-color:#2d9326}
  .dgld-phases li.now{font-weight:700}
  .dgld-phases li.now i{border-color:#2d9326;border-top-color:transparent;animation:dgld-spin .9s linear infinite}
  .dgld-phases li.todo{color:#7b8c7e}
  @keyframes dgld-spin{to{transform:rotate(360deg)}}
  .dgld-tip{justify-self:stretch;border-radius:16px;background:#f1f6ec;padding:18px 22px;text-align:left}
  .dgld-tip-h{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#2d9326}
  .dgld-tip p{margin:10px 0 0;line-height:1.6;color:#405b47}
  @media(prefers-reduced-motion:reduce){.dgld-phases li.now i{animation:none}}
`;
