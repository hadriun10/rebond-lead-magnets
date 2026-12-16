import heroBg from "@assets/hero-bg-banner-1774607937452.jpg";
import {
  EXAMPLE_CITY,
  EXAMPLE_LOCKED,
  EXAMPLE_OFFERS,
  EXAMPLE_TARGET_ROLE,
  EXAMPLE_TOTAL,
  EXAMPLE_VERY_COMPATIBLE,
  type ExampleOffer,
} from "@/lib/offersLeadFixtures";
import "./CvLeadSeoSections.css";

/**
 * Landing du lead magnet « offres » : section sur fond beige (modèle `cvseo-outcomes` de /analyse-cv)
 * avec le texte à gauche et une maquette réduite de la page de résultats à droite,
 * construite avec des offres d'exemple (offersLeadFixtures), présentées comme telles.
 */

const CSS = `
  .ofrp-shot{flex:1;display:grid;gap:10px;min-width:0;margin:0}
  .ofrp-mock{position:relative;overflow:hidden;border-radius:22px;background:#fbf8f1;box-shadow:0 24px 60px rgba(8,43,27,.14);font-size:13px}
  .ofrp-band{display:grid;gap:4px;padding:20px 20px 34px;background:#0b3a13 center/cover no-repeat;color:#fff}
  .ofrp-band b{font-size:18px;line-height:1.2;letter-spacing:-.02em}
  .ofrp-band small{font-size:13px;color:#d7e9cc}
  .ofrp-list{display:grid;gap:10px;margin-top:-18px;padding:0 14px 14px}
  .ofrp-job{display:grid;gap:8px;padding:13px 14px;background:#fff;border:1px solid #dbe3d5;border-radius:14px}
  .ofrp-top{display:flex;justify-content:space-between;align-items:start;gap:10px}
  .ofrp-job strong{display:block;font-size:15px;line-height:1.25;color:#082b1b}
  .ofrp-meta{display:block;margin-top:2px;color:#526a59}
  .ofrp-score{flex:none;border-radius:999px;padding:3px 9px;background:#3db235;color:#fff;font-size:12px;font-weight:700;white-space:nowrap}
  .ofrp-score--mid{background:rgba(85,201,77,.15);color:#1a5c18}
  .ofrp-chips{display:flex;flex-wrap:wrap;gap:5px}
  .ofrp-chips span{padding:3px 8px;border-radius:999px;background:#eef3ea;color:#405b47;font-size:12px;font-weight:600}
  .ofrp .ofrp-why{margin:0;padding:8px 10px;border-radius:10px;background:#f4faef;font-size:13px;line-height:1.45;color:#2f4a37}
  .ofrp-why b{color:#123d28}
  .ofrp-blur{display:grid;gap:10px;filter:blur(4px);opacity:.7;-webkit-mask-image:linear-gradient(#000 30%,transparent);mask-image:linear-gradient(#000 30%,transparent)}
  .ofrp-cap{margin:0;font-size:13px;color:#6b7d6e;text-align:center}
  @media(max-width:520px){.ofrp-band{padding:16px 16px 30px}.ofrp-band b{font-size:16px}.ofrp-list{padding:0 10px 10px}}
`;

export function OffersLeadReportPreview() {
  return (
    <section className="cvseo-section cvseo-outcomes ofrp" aria-labelledby="ofrp-title" data-testid="offers-lead-preview">
      <style>{CSS}</style>
      <div className="cvseo-outcomes-copy">
        <div className="cvseo-eyebrow">EXEMPLE DE RÉSULTATS</div>
        <h2 id="ofrp-title">Les offres les plus proches de vous en tête de liste</h2>
        <p>Chaque offre affiche sa compatibilité avec le poste que vous visez et ce qui colle à votre recherche. Vous savez tout de suite où postuler en premier.</p>
      </div>
      <figure className="ofrp-shot">
        <div className="ofrp-mock" role="img"
          aria-label={`Exemple de résultats. ${EXAMPLE_TOTAL} offres pour ${EXAMPLE_TARGET_ROLE} autour de ${EXAMPLE_CITY}, triées par compatibilité`}>
          <div className="ofrp-band" style={{ backgroundImage: `url(${heroBg})` }}>
            <b>{EXAMPLE_TOTAL} offres pour {EXAMPLE_TARGET_ROLE} autour de {EXAMPLE_CITY}</b>
            <small>Dont {EXAMPLE_VERY_COMPATIBLE} très compatibles avec votre recherche.</small>
          </div>
          <div className="ofrp-list">
            {EXAMPLE_OFFERS.map((offer) => <MiniOffer key={offer.id} offer={offer} />)}
            <div className="ofrp-blur">
              {EXAMPLE_LOCKED.map((offer) => <MiniOffer key={offer.id} offer={offer} />)}
            </div>
          </div>
        </div>
        <figcaption className="ofrp-cap">Exemple pour un profil marketing. Vos offres remplacent celles-ci.</figcaption>
      </figure>
    </section>
  );
}

function MiniOffer({ offer }: { offer: ExampleOffer }) {
  const chips = [offer.contract, offer.salary, offer.remote].filter((chip): chip is string => Boolean(chip));
  return (
    <div className="ofrp-job">
      <div className="ofrp-top">
        <div><strong>{offer.title}</strong><span className="ofrp-meta">{[offer.company, offer.city, offer.published].filter(Boolean).join(" · ")}</span></div>
        <span className={`ofrp-score${offer.score < 85 ? " ofrp-score--mid" : ""}`}>{offer.score} %</span>
      </div>
      <div className="ofrp-chips">{chips.map((chip) => <span key={chip}>{chip}</span>)}</div>
      {offer.why && <p className="ofrp-why"><b>Pourquoi ça matche :</b> {offer.why}</p>}
    </div>
  );
}
