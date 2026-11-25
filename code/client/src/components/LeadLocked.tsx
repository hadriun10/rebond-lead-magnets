import type { ReactNode } from "react";
import { Lock } from "lucide-react";

/** Styles des pastilles de déblocage des lead magnets, à poser une fois dans le <style> de la page. */
export const LEAD_LOCKED_CSS = `
  .llk-locked{position:relative;grid-column:1/-1;min-height:120px}
  .llk-blur{display:grid;gap:inherit;filter:blur(7px);opacity:.7;user-select:none;pointer-events:none}
  .llk-stack{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8px;z-index:2;pointer-events:none}
  .llk-pill{position:relative;pointer-events:auto;display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 10px;max-width:100%;background:#fff;border:1px solid #b9d3ad;border-radius:999px;padding:5px 5px 5px 14px;box-shadow:0 10px 24px rgba(8,43,27,.12);color:#082b1b;font-family:Figtree,sans-serif}
  .llk-pill>span{font-size:14px;font-weight:700}
  .llk-pill>button{border:0;border-radius:999px;background:#2d9326;color:#fff;font:inherit;font-size:14px;font-weight:700;padding:8px 16px;cursor:pointer;transition:background-color .15s}
  .llk-pill>button:hover{background:#247a1f}
  .llk-pill>button:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  @media(max-width:520px){.llk-pill{padding-left:12px;gap:8px}.llk-pill>span{font-size:13px}.llk-pill>button{font-size:13px;padding:8px 12px}}
`;

/** Pastille « N … cachés · Débloquer gratuitement ». */
export function LeadLockPill({ label, onUnlock }: { label: string; onUnlock: () => void }) {
  return (
    <div className="llk-pill" role="group" aria-label={label}>
      <Lock size={15} aria-hidden="true" />
      <span>{label}</span>
      <button type="button" onClick={onUnlock} data-testid="lead-unlock-linkedin">Débloquer gratuitement</button>
    </div>
  );
}

/**
 * Contenu réservé aux membres, avec la pastille centrée par-dessus. Par défaut tout le contenu est
 * flouté ; avec `partial`, le contenu reste tel quel et floute lui-même ce qui doit l'être.
 */
export function LeadLocked({ label, children, onUnlock, id, list, partial, className }: {
  label: string;
  children: ReactNode;
  onUnlock: () => void;
  id?: string;
  /** Dans une liste <ul> : l'enveloppe devient un <li> et le contenu une <ul>. */
  list?: boolean;
  partial?: boolean;
  className?: string;
}) {
  const Outer = list ? "li" : "div";
  const Inner = list ? "ul" : "div";
  return (
    <Outer className={["llk-locked", className].filter(Boolean).join(" ")} id={id}>
      {partial ? (
        <Inner className="llk-content">{children}</Inner>
      ) : (
        <Inner className="llk-blur" aria-hidden="true" ref={(element: HTMLElement | null) => { element?.setAttribute("inert", ""); }}>{children}</Inner>
      )}
      <div className="llk-stack"><LeadLockPill label={label} onUnlock={onUnlock} /></div>
    </Outer>
  );
}
