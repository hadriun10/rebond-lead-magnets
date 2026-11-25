import { ArrowRight, Check } from "lucide-react";
import heroBg from "@assets/hero-bg-banner-1774607937452.jpg";

/** Extrait de l'intro des masterclasses : Valérie face caméra (vertical, sous-titré). */
const MASTERCLASS_VIDEO = "/public-objects/cms/elarning-intro-2-1791564890485.mp4";
const MASTERCLASS_POINTS = [
  "Valérie et des coachs vous livrent les codes du recrutement, tels qu'ils se pratiquent vraiment.",
  "Des formats courts : chaque masterclass vous fait avancer d'un pas concret.",
  "Vous les suivez à votre rythme, dans l'ordre de vos questions.",
];

const CSS = `
  .mcp{margin-top:64px;border-radius:24px;background:#0b3a13 center/cover no-repeat;color:#fff;padding:40px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px;align-items:center;font-family:Figtree,sans-serif}
  .mcp h2{margin:0;font-size:30px;line-height:1.2;letter-spacing:-.035em;color:#fff}
  .mcp h2 span{display:block;color:#b8e388}
  .mcp ul{list-style:none;margin:24px 0 0;padding:0;display:grid;gap:14px}
  .mcp li{display:grid;grid-template-columns:26px 1fr;gap:12px;font-size:16px;line-height:1.55;color:#e3eedc}
  .mcp li svg{width:26px;height:26px;padding:5px;border-radius:50%;background:#2d9326;color:#fff}
  .mcp-cta{margin-top:28px;display:inline-flex;align-items:center;gap:8px;background:#fff;color:#082b1b;text-decoration:none;border-radius:12px;padding:13px 20px;font-size:16px;font-weight:700;transition:background-color .15s}
  .mcp-cta:hover{background:#e9f4e1}.mcp-cta:focus-visible{outline:3px solid #b8e388;outline-offset:2px}
  .mcp-video{display:flex;justify-content:center}
  .mcp-video figure{position:relative;margin:0;width:100%;max-width:300px}
  .mcp-video figcaption{position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:1;white-space:nowrap;background:#fff;color:#082b1b;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:700;box-shadow:0 6px 16px rgba(0,0,0,.18)}
  .mcp-video video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:18px;background:#082b1b;box-shadow:0 20px 44px rgba(0,0,0,.35)}
  @media(max-width:800px){.mcp{grid-template-columns:1fr;padding:28px 22px}.mcp h2{font-size:25px}.mcp-video figure{max-width:260px}}
`;

/**
 * Bloc vert des lead magnets qui pousse les masterclasses : accroche, 3 points, bouton (nouvel onglet)
 * et vidéo de Valérie en boucle muette. Jamais flouté.
 */
export function MasterclassPromo({ question, answer, onClick }: { question: string; answer: string; onClick?: () => void }) {
  return (
    <section className="mcp" aria-labelledby="mcp-title" style={{ backgroundImage: `url(${heroBg})` }}>
      <style>{CSS}</style>
      <div>
        <h2 id="mcp-title">{question}<span>{answer}</span></h2>
        <ul>{MASTERCLASS_POINTS.map((point) => <li key={point}><Check aria-hidden="true" />{point}</li>)}</ul>
        <a className="mcp-cta" href="/fonctionnalites/masterclass" target="_blank" rel="noopener" onClick={onClick}>
          Découvrir nos masterclasses <ArrowRight size={16} />
        </a>
      </div>
      <div className="mcp-video">
        <figure>
          <figcaption>Exemple de masterclass</figcaption>
          {/* Boucle muette, comme un GIF : aucun contrôle, aucun son. */}
          <video autoPlay muted loop playsInline preload="auto" aria-label="Extrait d'une masterclass Rebond avec Valérie">
            <source src={MASTERCLASS_VIDEO} type="video/mp4" />
          </video>
        </figure>
      </div>
    </section>
  );
}
