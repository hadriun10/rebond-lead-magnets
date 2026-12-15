import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { DIAGNOSTIC_QUESTION_COUNT } from "@shared/diagnosticLeadQuestions";

/**
 * Tutoriel en 3 étapes du diagnostic de recherche d'emploi, avant la question 1.
 * Repris du lead magnet « Partir ou rester » (LeaveLeadIntro) : mêmes styles, même
 * fonctionnement ; seuls les textes et les petites animations changent.
 * Composant de présentation : l'état (étape, retour arrière) vit dans DiagnosticLeadQuestions.
 */

export const DIAGNOSTIC_TUTORIAL_STEPS = [
  {
    title: `Vous répondez à ${DIAGNOSTIC_QUESTION_COUNT} questions sur votre recherche, ce que vous faites et ce qui se passe.`,
    text: "Vos candidatures, vos réponses et vos entretiens du mois dernier. Une question par écran.",
  },
  {
    title: "Nous repérons l'étape où votre recherche bloque, de votre cible jusqu'à l'offre.",
    text: "On compare vos chiffres à ceux d'une recherche qui aboutit.",
  },
  {
    title: "Vous recevez votre plan sur 60 jours, avec les masterclasses pour le suivre.",
    text: "Chaque action renvoie au module de masterclass qui vous apprend à la mener.",
  },
] as const;

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Compteur qui tourne en boucle ; figé sur sa dernière valeur si l'utilisateur limite les animations. */
function useTicker(steps: number, ms: number) {
  const [tick, setTick] = useState(() => reducedMotion() ? steps - 1 : 0);
  useEffect(() => {
    if (reducedMotion()) return;
    const id = window.setInterval(() => setTick(value => (value + 1) % steps), ms);
    return () => window.clearInterval(id);
  }, [steps, ms]);
  return tick;
}

/** Étape 1 : une question, et les réponses qui s'allument jusqu'au choix. */
function QuestionDemo() {
  const tick = useTicker(7, 650);
  const options = ["0 à 5", "6 à 15", "16 à 30", "Plus de 30"];
  const value = Math.min(tick, 3);
  return <div className="dli-card" aria-hidden="true">
    <p className="dli-statement">Combien de candidatures avez-vous envoyées le mois dernier ?</p>
    <div className="dli-scale">
      {options.map((option, i) => <span key={option} className={i < value ? i === value - 1 ? "on pick" : "on" : ""}>{option}</span>)}
    </div>
    <p className={`dli-scale-label${value === 3 ? " show" : ""}`}>16 à 30 candidatures</p>
  </div>;
}

/** Étape 2 : le chemin d'une candidature, étape par étape, jusqu'à celle qui bloque. */
function FunnelDemo() {
  const tick = useTicker(6, 750);
  const stages = ["Votre cible", "Candidatures et contacts", "Réponses positives", "Tour suivant"];
  return <div className="dli-card dli-funnel" aria-hidden="true">
    {stages.map((stage, i) => {
      const block = i === 2 && tick >= 3;
      return <div key={stage} className={`dli-stage${i < Math.min(tick, 2) ? " ok" : ""}${block ? " block" : ""}`}>
        <b>{stage}</b>
        <em className={`dli-flag${block ? " show" : ""}`}>Ça bloque ici</em>
      </div>;
    })}
  </div>;
}

/** Étape 3 : les deux temps du plan, puis la première offre estimée. */
function PlanDemo() {
  const tick = useTicker(7, 600);
  const options = ["Semaines 1 et 2", "Semaines 3 à 8", "Jour 43"];
  const settled = tick >= 4;
  return <div className="dli-card dli-verdict" aria-hidden="true">
    <div className="dli-choices">
      {options.map((option, i) => <span key={option} className={(settled ? i === 2 : tick === i + 1) ? "on" : ""}>{option}</span>)}
    </div>
    <div className={`dli-verdict-box${settled ? " show" : ""}`}>
      <small>Votre plan sur 60 jours</small>
      <strong>Première offre estimée dans 43 jours</strong>
      <span>Préparer son entretien, avec Vincent.</span>
    </div>
  </div>;
}

export function DiagnosticLeadTutorial({ step, onNext }: { step: 0 | 1 | 2; onNext: () => void }) {
  const last = step === DIAGNOSTIC_TUTORIAL_STEPS.length - 1;
  const { title, text } = DIAGNOSTIC_TUTORIAL_STEPS[step];
  return <section className="dli-screen" key={`tuto-${step}`} data-testid="diagnostic-tuto" data-step={step + 1}>
    <style>{CSS}</style>
    <p className="dli-step">Étape {step + 1} sur 3</p>
    <h1 className="dli-title">{title}</h1>
    <p className="dli-sub">{text}</p>
    {step === 0 ? <QuestionDemo /> : step === 1 ? <FunnelDemo /> : <PlanDemo />}
    <button type="button" className="dli-cta" onClick={onNext} data-testid={last ? "diagnostic-tuto-start" : "diagnostic-tuto-next"}>
      {last ? "Commencer le diagnostic" : "Suivant"}<ArrowRight size={20} aria-hidden="true" />
    </button>
  </section>;
}

const CSS = `
  .dli-screen{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;max-width:620px;width:100%;margin:0 auto;padding:16px 24px 32px;text-align:center;animation:dli-in .3s ease both}
  .dli-step{margin:0 0 6px;color:var(--green);font-size:14px;font-weight:700}
  .dli-title{margin:0 0 8px;color:var(--deep);font-size:clamp(22px,3vw,30px);line-height:1.15;letter-spacing:-.035em;text-wrap:balance}
  .dli-sub{margin:0 auto 22px;max-width:520px;color:var(--soft);font-size:16px;line-height:1.5}
  .dli-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:440px;height:54px;margin-top:22px;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:18px;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.28)}
  .dli-cta:focus-visible{outline:3px solid var(--deep);outline-offset:3px}
  .dli-card{width:100%;max-width:440px;margin:0 auto;padding:18px 20px;border:1px solid var(--line);border-radius:20px;background:#fff;box-shadow:0 18px 44px rgba(8,43,27,.10);text-align:left}
  .dli-statement{margin:0 0 14px;color:var(--deep);font-size:17px;font-weight:700;line-height:1.35}
  .dli-scale{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
  .dli-scale span{display:grid;place-items:center;height:42px;border-radius:10px;background:#eef3ea;color:var(--soft);font-size:14px;font-weight:700;transition:background-color .25s,color .25s,transform .25s}
  .dli-scale span.on{background:#cfe9c0;color:var(--deep)}
  .dli-scale span.pick{background:var(--green);color:#fff;transform:scale(1.06)}
  .dli-scale-label{margin:10px 0 0;min-height:20px;color:var(--green);font-size:14px;font-weight:700;text-align:right;opacity:0;transition:opacity .3s}
  .dli-scale-label.show{opacity:1}
  .dli-funnel{display:grid;gap:8px}
  .dli-stage{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border:1px dashed #c9d3c3;border-radius:12px;color:var(--soft);font-size:14px;transition:background-color .3s,border-color .3s,color .3s}
  .dli-stage b{font-weight:700}
  .dli-stage.ok{background:#dcefd0;border:1px solid #c9e2b9;color:var(--deep)}
  .dli-stage.block{background:#fdeee9;border:2px solid #c2573f;color:#8f3622}
  .dli-flag{font-style:normal;font-size:12px;font-weight:800;color:#fff;background:#c2573f;border-radius:999px;padding:3px 9px;opacity:0;transition:opacity .3s}
  .dli-flag.show{opacity:1}
  .dli-choices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .dli-choices span{display:grid;place-items:center;height:40px;border:1.5px solid var(--line);border-radius:10px;color:var(--soft);font-size:14px;font-weight:700;transition:border-color .25s,background-color .25s,color .25s}
  .dli-choices span.on{border-color:var(--green);background:#eaf6e2;color:var(--deep)}
  .dli-verdict-box{display:grid;gap:4px;margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--deep);color:#fff;opacity:0;transform:translateY(8px);transition:opacity .4s,transform .4s cubic-bezier(.2,.8,.2,1)}
  .dli-verdict-box.show{opacity:1;transform:none}
  .dli-verdict-box small{color:#dff1c9;font-size:12.5px;font-weight:700}
  .dli-verdict-box strong{font-size:18px;line-height:1.25}
  .dli-verdict-box span{font-size:14px;opacity:.85}
  @keyframes dli-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @media(max-height:700px){.dli-screen{padding-top:6px}.dli-sub{margin-bottom:14px}.dli-cta{margin-top:14px}}
  @media(max-width:520px){.dli-screen{justify-content:flex-start;padding:28px 16px 24px}.dli-sub{font-size:15px;margin-bottom:16px}.dli-card{padding:14px}.dli-statement{font-size:16px}.dli-scale span,.dli-choices span{font-size:12.5px}}
  @media(prefers-reduced-motion:reduce){
    .dli-screen{animation:none}
    .dli-scale span,.dli-scale-label,.dli-stage,.dli-flag,.dli-choices span,.dli-verdict-box{transition:none}
  }
`;
