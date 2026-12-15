import { useState } from "react";
import { DIAGNOSTIC_COACHES, type CoachKey } from "@shared/diagnosticLeadContent";
import type { DiagnosticFunnelStep } from "@shared/diagnosticLead";

/**
 * Briques visuelles communes au diagnostic de recherche d'emploi (landing et rapport).
 * Palette des lead magnets Rebond (même vert que l'estimation de salaire et le test RIASEC).
 */
export const DIAGNOSTIC_BASE_CSS = `
  .dgn{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--lime:#dff1c9;--line:#d8e1d0;--soft:#526a59;--paper:#fbf8f1;--block:#c2573f;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
  .dgn *{box-sizing:border-box}
  /* entonnoir : les étapes à gauche, ce qu'on mesure à droite */
  .f2{display:grid;gap:0}
  .f2-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:center}
  .f2-l{display:flex;justify-content:center}
  .f2-bar{min-width:130px;max-width:100%;padding:11px 14px;border-radius:12px;background:#e5f1dc;border:1px solid #c9e2b9;text-align:center;font-size:14px}
  .f2-bar b{font-weight:700}
  .f2-row.ok .f2-bar{background:#dcefd0}
  .f2-row.block .f2-bar{background:#fdeee9;border:2px solid var(--block);color:#8f3622}
  .f2-row.wait .f2-bar{background:#fff;border:1px dashed #c9d3c3;color:var(--soft)}
  .f2-r{display:flex;align-items:center;min-height:100%}
  .f2-v{display:grid;gap:4px}
  .f2-say{font-size:14.5px;line-height:1.5;color:#2c3a2e}
  .f2-row.wait .f2-say{color:#8a978c}
  .f2-row.block .f2-say{color:#7d2f1d;font-weight:600}
  .f2-flag{justify-self:start;font-size:12px;font-weight:800;color:#fff;background:var(--block);border-radius:999px;padding:3px 9px}
  .f2-gap{min-height:22px}
  .f2-arrow{font-size:17px;line-height:1;color:#9db394}
  .f2-arrow.hot{color:var(--block);font-weight:800}
  @media(max-width:520px){.f2-row{gap:10px}.f2-bar{min-width:0;font-size:12.5px;padding:9px 8px}.f2-say{font-size:13.5px}}
  /* visages des coachs : photo paysage cadrée en cercle sur le visage */
  .dgn-face{position:relative;display:inline-block;flex:none;border-radius:50%;overflow:hidden;background:var(--lime)}
  .dgn-face img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.5)}
  .dgn-face-i{display:grid;place-items:center;font-weight:800}
`;

/** Photo d'un coach dans un cercle, cadrée sur le visage ; initiale si l'image ne charge pas. */
export function CoachFace({ coach, size }: { coach: CoachKey; size: number }) {
  const [broken, setBroken] = useState(false);
  const info = DIAGNOSTIC_COACHES[coach];
  if (broken) return <span className="dgn-face dgn-face-i" style={{ width: size, height: size }} aria-hidden="true">{info.name[0]}</span>;
  return (
    <span className="dgn-face" style={{ width: size, height: size }}>
      <img src={info.photo} alt={info.name} loading="lazy" style={{ objectPosition: info.position, transformOrigin: info.zoomOrigin }} onError={() => setBroken(true)} />
    </span>
  );
}

/** Le chemin des candidatures, de la cible jusqu'à l'offre ; l'étape qui bloque est marquée en rouge. */
export function DiagnosticFunnel({ steps }: { steps: DiagnosticFunnelStep[] }) {
  return (
    <div className="f2" role="list">
      {steps.map((step, index) => {
        const nextBlocks = steps[index + 1]?.status === "block";
        return (
          <div key={step.stage} role="listitem">
            <div className={`f2-row ${step.status}`}>
              <div className="f2-l"><div className="f2-bar" style={{ width: `${100 - index * 13}%` }}><b>{step.stage}</b></div></div>
              <div className="f2-r">
                <span className="f2-v">
                  {step.status === "block" && <span className="f2-flag">Ça bloque ici</span>}
                  <small className="f2-say">{step.phrase}</small>
                </span>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className="f2-row f2-gap" aria-hidden="true">
                <div className="f2-l"><span className={`f2-arrow${nextBlocks ? " hot" : ""}`}>↓</span></div>
                <div className="f2-r" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
