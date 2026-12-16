import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { LEAVE_OR_STAY_PARTS, VERDICT_NAMES } from "@shared/leaveOrStay";

/**
 * Tutoriel en 3 étapes et écrans d'entrée de partie du diagnostic « Partir ou rester ».
 * Composants de présentation : l'état (étape, partie, retour arrière) vit dans LeaveLeadQuiz.
 */

export const LEAVE_TUTORIAL_STEPS = [
  {
    title: "On établit ce qui compte pour vous",
    text: "8 affirmations sur ce que vous attendez d'un travail. Apprendre, voir vos efforts reconnus, garder du temps pour vous…",
  },
  {
    title: "On fait le diagnostic de votre poste actuel",
    text: "Les mêmes 8 points, vus depuis votre poste d'aujourd'hui. Puis quelques questions sur votre situation.",
  },
  {
    title: "On compare, et on vous donne votre verdict",
    text: "L'écart montre ce qui vous manque. Vous savez s'il vaut mieux rester, négocier ou regarder ailleurs, et quoi faire dès cette semaine.",
  },
] as const;

/** Une phrase par partie du questionnaire, sur l'écran qui l'ouvre. */
export const LEAVE_PART_INTROS = [
  "Dites ce que vous attendez d'un travail, quel que soit votre poste actuel.",
  "Reprenez les mêmes 8 points, cette fois en pensant à votre poste d'aujourd'hui.",
  "8 questions sur votre santé, votre manager et l'avenir de votre entreprise. Ce sont elles qui tranchent.",
  "Encore deux questions, et votre verdict est prêt.",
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

function Dots({ filled, total = 5, tone = "" }: { filled: number; total?: number; tone?: string }) {
  return <span className={`lli-dots ${tone}`}>
    {Array.from({ length: total }, (_, i) => <i key={i} className={i < filled ? "on" : ""} style={{ transitionDelay: `${i * 70}ms` }} />)}
  </span>;
}

/** Étape 1 : une affirmation, et l'échelle de 1 à 5 qui se remplit jusqu'à la réponse. */
function ScaleDemo() {
  const tick = useTicker(7, 650);
  const value = Math.min(tick, 4);
  return <div className="lli-card" aria-hidden="true">
    <p className="lli-statement">Apprendre de nouvelles compétences est essentiel pour moi.</p>
    <div className="lli-scale">
      {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= value ? n === value ? "on pick" : "on" : ""}>{n}</span>)}
    </div>
    <p className={`lli-scale-label${value === 4 ? " show" : ""}`}>Plutôt d'accord</p>
  </div>;
}

const GAP_ROWS = [
  { label: "Apprendre de nouvelles choses", need: 5, has: 2 },
  { label: "Bien vous entendre avec votre équipe", need: 4, has: 4 },
];

/** Étape 2 : ce qui compte, puis ce que le poste apporte, et l'écart qui apparaît. */
function GapDemo() {
  const tick = useTicker(6, 800);
  return <div className="lli-card lli-gap" aria-hidden="true">
    {GAP_ROWS.map(row => {
      const miss = row.need - row.has >= 2;
      return <div key={row.label} className="lli-gap-row">
        <b>{row.label}</b>
        <span className="lli-gap-line"><small>Pour vous</small><Dots filled={tick >= 1 ? row.need : 0} /></span>
        <span className="lli-gap-line"><small>Votre poste</small><Dots filled={tick >= 2 ? row.has : 0} tone={miss && tick >= 3 ? "miss" : ""} /></span>
        <em className={`lli-gap-chip ${miss ? "miss" : "keep"}${tick >= 3 ? " show" : ""}`}>
          {miss ? "Point faible de votre poste" : "Point fort de votre poste"}
        </em>
      </div>;
    })}
  </div>;
}

/** Étape 3 : rester, négocier ou partir, puis le verdict qui s'affiche. */
function VerdictDemo() {
  const tick = useTicker(7, 600);
  const options = ["Rester", "Négocier", "Regarder ailleurs"];
  const settled = tick >= 4;
  return <div className="lli-card lli-verdict" aria-hidden="true">
    <div className="lli-choices">
      {options.map((option, i) => <span key={option} className={(settled ? i === 1 : tick === i + 1) ? "on" : ""}>{option}</span>)}
    </div>
    <div className={`lli-verdict-box${settled ? " show" : ""}`}>
      <small>Votre verdict</small>
      <strong>{VERDICT_NAMES.negotiate}</strong>
      <span>Cette semaine, demandez un rendez-vous à votre manager.</span>
    </div>
  </div>;
}

export function LeaveLeadTutorial({ step, onNext }: { step: 0 | 1 | 2; onNext: () => void }) {
  const last = step === LEAVE_TUTORIAL_STEPS.length - 1;
  const { title, text } = LEAVE_TUTORIAL_STEPS[step];
  return <section className="lli-screen" key={`tuto-${step}`} data-testid="leave-tuto" data-step={step + 1}>
    <style>{CSS}</style>
    <p className="lli-step">Étape {step + 1} sur 3</p>
    <h1 className="lli-title">{title}</h1>
    <p className="lli-sub">{text}</p>
    {step === 0 ? <ScaleDemo /> : step === 1 ? <GapDemo /> : <VerdictDemo />}
    <button type="button" className="lli-cta" onClick={onNext} data-testid={last ? "leave-tuto-start" : "leave-tuto-next"}>
      {last ? "Commencer le diagnostic" : "Suivant"}<ArrowRight size={20} aria-hidden="true" />
    </button>
  </section>;
}

/** Petit visuel de chaque partie : les points qui se remplissent, l'écart, les questions de situation, le verdict. */
function PartArt({ part }: { part: number }) {
  if (part === 0) return <div className="lli-art" aria-hidden="true"><Dots filled={8} total={8} tone="cascade" /></div>;
  if (part === 1) return <div className="lli-art lli-art--rows" aria-hidden="true">
    <Dots filled={8} total={8} tone="still" /><Dots filled={5} total={8} tone="cascade" />
  </div>;
  if (part === 2) return <div className="lli-art" aria-hidden="true"><Dots filled={8} total={8} tone="cascade square" /></div>;
  return <div className="lli-art" aria-hidden="true"><span className="lli-art-pill">Votre verdict</span></div>;
}

export function LeaveLeadPartIntro({ part, onContinue }: { part: number; onContinue: () => void }) {
  return <section className="lli-screen lli-screen--part" key={`part-${part}`} data-testid="leave-part-intro" data-part={part + 1}>
    <style>{CSS}</style>
    <p className="lli-step">Partie {part + 1} sur {LEAVE_OR_STAY_PARTS.length}</p>
    <h1 className="lli-title" data-testid="leave-part-title">{LEAVE_OR_STAY_PARTS[part]}</h1>
    <p className="lli-sub">{LEAVE_PART_INTROS[part]}</p>
    <PartArt part={part} />
    <button type="button" className="lli-cta" onClick={onContinue} autoFocus data-testid="leave-part-continue">
      Continuer<ArrowRight size={20} aria-hidden="true" />
    </button>
  </section>;
}

const CSS = `
  .lli-screen{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;max-width:620px;width:100%;margin:0 auto;padding:16px 24px 32px;text-align:center;animation:lli-in .3s ease both}
  .lli-step{margin:0 0 6px;color:var(--green);font-size:14px;font-weight:700}
  .lli-title{margin:0 0 8px;color:var(--deep);font-size:clamp(24px,3.4vw,34px);line-height:1.12;letter-spacing:-.04em;text-wrap:balance}
  .lli-sub{margin:0 auto 22px;max-width:520px;color:var(--soft);font-size:16px;line-height:1.5}
  .lli-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:440px;height:54px;margin-top:22px;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:18px;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.28)}
  .lli-cta:focus-visible{outline:3px solid var(--deep);outline-offset:3px}
  .lli-card{width:100%;max-width:440px;margin:0 auto;padding:18px 20px;border:1px solid var(--line);border-radius:20px;background:#fff;box-shadow:0 18px 44px rgba(8,43,27,.10);text-align:left}
  .lli-statement{margin:0 0 14px;color:var(--deep);font-size:17px;font-weight:700;line-height:1.35}
  .lli-scale{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
  .lli-scale span{display:grid;place-items:center;height:42px;border-radius:10px;background:#eef3ea;color:var(--soft);font-size:15px;font-weight:700;transition:background-color .25s,color .25s,transform .25s}
  .lli-scale span.on{background:#cfe9c0;color:var(--deep)}
  .lli-scale span.pick{background:var(--green);color:#fff;transform:scale(1.06)}
  .lli-scale-label{margin:10px 0 0;min-height:20px;color:var(--green);font-size:14px;font-weight:700;text-align:right;opacity:0;transition:opacity .3s}
  .lli-scale-label.show{opacity:1}
  .lli-dots{display:inline-flex;gap:6px}
  .lli-dots i{width:14px;height:14px;border-radius:50%;background:#e4ebdf;transition:background-color .3s}
  .lli-dots i.on{background:var(--green)}
  .lli-dots.miss i:not(.on){background:#fff;box-shadow:inset 0 0 0 2px #c2573f}
  .lli-gap{display:grid;gap:14px}
  .lli-gap-row{display:grid;gap:6px}
  .lli-gap-row+.lli-gap-row{padding-top:14px;border-top:1px solid var(--line)}
  .lli-gap-row b{color:var(--deep);font-size:15px}
  .lli-gap-line{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .lli-gap-line small{color:var(--soft);font-size:13px}
  .lli-gap-chip{font-style:normal;font-size:13px;font-weight:700;opacity:0;transition:opacity .3s}
  .lli-gap-chip.show{opacity:1}
  .lli-gap-chip.miss{color:#b04a33}.lli-gap-chip.keep{color:var(--green)}
  .lli-choices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .lli-choices span{display:grid;place-items:center;height:40px;border:1.5px solid var(--line);border-radius:10px;color:var(--soft);font-size:15px;font-weight:700;transition:border-color .25s,background-color .25s,color .25s}
  .lli-choices span.on{border-color:var(--green);background:#eaf6e2;color:var(--deep)}
  .lli-verdict-box{display:grid;gap:4px;margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--deep);color:#fff;opacity:0;transform:translateY(8px);transition:opacity .4s,transform .4s cubic-bezier(.2,.8,.2,1)}
  .lli-verdict-box.show{opacity:1;transform:none}
  .lli-verdict-box small{color:#dff1c9;font-size:12.5px;font-weight:700}
  .lli-verdict-box strong{font-size:18px;line-height:1.25}
  .lli-verdict-box span{font-size:14px;opacity:.85}
  .lli-art{display:grid;justify-items:center;gap:10px;margin:4px 0 6px}
  .lli-art .lli-dots i{width:18px;height:18px}
  .lli-art .lli-dots.square i{border-radius:5px}
  .lli-art .lli-dots.cascade i.on{animation:lli-dot .45s ease both}
  .lli-art .lli-dots.cascade i:nth-child(2){animation-delay:.08s}.lli-art .lli-dots.cascade i:nth-child(3){animation-delay:.16s}.lli-art .lli-dots.cascade i:nth-child(4){animation-delay:.24s}
  .lli-art .lli-dots.cascade i:nth-child(5){animation-delay:.32s}.lli-art .lli-dots.cascade i:nth-child(6){animation-delay:.4s}.lli-art .lli-dots.cascade i:nth-child(7){animation-delay:.48s}.lli-art .lli-dots.cascade i:nth-child(8){animation-delay:.56s}
  .lli-art .lli-dots.still i.on{background:#9fc792}
  .lli-art-pill{display:inline-block;padding:10px 18px;border-radius:12px;background:var(--deep);color:#fff;font-size:16px;font-weight:700;animation:lli-in .5s .15s ease both}
  @keyframes lli-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @keyframes lli-dot{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
  @media(max-height:700px){.lli-screen{padding-top:6px}.lli-sub{margin-bottom:14px}.lli-cta{margin-top:14px}}
  @media(max-width:520px){.lli-screen{justify-content:flex-start;padding:28px 16px 24px}.lli-sub{font-size:15px;margin-bottom:16px}.lli-card{padding:14px}.lli-statement{font-size:16px}.lli-gap-row b{font-size:14px}.lli-dots i{width:12px;height:12px}.lli-dots{gap:5px}}
  @media(prefers-reduced-motion:reduce){
    .lli-screen,.lli-art-pill,.lli-art .lli-dots.cascade i.on{animation:none}
    .lli-scale span,.lli-scale-label,.lli-dots i,.lli-gap-chip,.lli-choices span,.lli-verdict-box{transition:none}
  }
`;
