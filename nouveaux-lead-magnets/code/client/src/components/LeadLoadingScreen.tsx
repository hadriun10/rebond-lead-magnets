import { useEffect, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import SEO from "@/components/SEO";

/**
 * Page de chargement à durée fixe des lead magnets calculés côté client (offres, partir ou rester).
 * Même écran que SalaryLeadLoading : anneau de progression, phrase de la phase en cours, conseil qui tourne.
 * Le calcul est instantané ; la durée laisse au visiteur le temps de comprendre ce que le rapport compare.
 */

const TICK_MS = 80;
const TIP_MS = 3500;
/** Temps pendant lequel « … est prêt » reste affiché à 100 % avant d'ouvrir le résultat. */
const READY_MS = 600;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

type Props = {
  /** Début du chargement (horodatage enregistré par le parcours, pour reprendre au même point après un rechargement). */
  startedAt: number;
  durationMs: number;
  title: string;
  /** Ce que fait le chargement, dans l'ordre. Chaque phrase occupe une part égale de la durée. */
  phases: string[];
  ready: string;
  tipLabel: string;
  tips: string[];
  progressLabel: string;
  footnote: string;
  onDone: () => void;
};

export default function LeadLoadingScreen({ startedAt, durationMs, title, phases, ready, tipLabel, tips, progressLabel, footnote, onDone }: Props) {
  const [elapsed, setElapsed] = useState(() => Math.max(0, Date.now() - startedAt));
  const [reduced] = useState(prefersReducedMotion);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let finish: number | undefined;
    const tick = () => {
      const next = Math.max(0, Date.now() - startedAt);
      setElapsed(next);
      if (next < durationMs || finish !== undefined) return;
      window.clearInterval(timer);
      finish = window.setTimeout(() => done.current(), READY_MS);
    };
    const timer = window.setInterval(tick, TICK_MS);
    tick();
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(finish);
    };
  }, [startedAt, durationMs]);

  const fraction = Math.min(1, elapsed / durationMs);
  const isReady = fraction >= 1;
  const phaseIndex = Math.min(phases.length - 1, Math.floor(fraction * phases.length));
  // Mouvement réduit : l'anneau avance d'un cran par phase au lieu de tourner en continu.
  const progress = isReady ? 100 : reduced
    ? Math.round((100 * phaseIndex) / phases.length)
    : Math.round(100 * (1 - (1 - fraction) ** 2));
  const tip = tips[Math.floor(elapsed / TIP_MS) % tips.length];

  return (
    <main className="min-h-[100dvh] bg-white text-[#123d28] flex items-center justify-center px-6 py-12">
      <SEO title={title} noindex />
      <style>{CSS}</style>
      <div className="w-full max-w-xl text-center">
        <div
          className="relative mx-auto mb-9 grid h-44 w-44 place-items-center rounded-full"
          style={{ background: `conic-gradient(#2d9326 ${progress * 3.6}deg, #e8eee5 0deg)` }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={progressLabel}
          data-testid="lead-loading-progress"
        >
          <div className="absolute inset-[10px] rounded-full bg-white" />
          <strong className="relative text-4xl tracking-[-0.06em]" aria-hidden="true">{progress}%</strong>
        </div>

        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#082b1b]">{title}</h1>
        <p className="mt-4 min-h-14 text-lg leading-relaxed text-[#526a59]" aria-live="polite" data-testid="lead-loading-phase">
          <span key={isReady ? "ready" : phaseIndex} className="llsc-fade inline-block">{isReady ? ready : phases[phaseIndex]}</span>
        </p>

        <aside className="mt-10 rounded-2xl bg-[#f1f6ec] px-6 py-5 text-left">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.08em] text-[#2d9326]">
            <Lightbulb size={18} aria-hidden="true" />
            {tipLabel}
          </div>
          <p key={tip} className="llsc-fade mt-3 leading-relaxed text-[#405b47]" data-testid="lead-loading-tip">{tip}</p>
        </aside>

        <p className="mt-6 text-xs text-[#7b8c7e]">{footnote}</p>
      </div>
    </main>
  );
}

const CSS = `
  .llsc-fade{animation:llsc-in .35s ease both}
  @keyframes llsc-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  @media(prefers-reduced-motion:reduce){.llsc-fade{animation:none}}
`;
