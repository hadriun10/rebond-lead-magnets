import { ArrowRight, Check } from "lucide-react";
import { capture } from "@/lib/posthog";
import { OCEAN_MASTERCLASSES } from "@/lib/oceanPresentation";
import heroBg from "@/assets/hero-bg-banner-1774607937452.jpg";

const VIDEO = "/public-objects/cms/elarning-intro-2-1791564890485.mp4";

const points = {
  fr: [
    "Valérie et les autres experts de Rebond partagent leurs conseils pour avancer dans votre recherche d'emploi.",
    "Des formats courts. Chaque masterclass vous fait avancer d'un pas concret.",
    "Vous les suivez à votre rythme, dans l'ordre de vos questions.",
  ],
  en: [
    "Valérie and experienced coaches share how recruitment really works.",
    "Short sessions. Each masterclass helps you take one practical step forward.",
    "Follow them at your own pace, in the order your questions arise.",
  ],
};

/** Same block as the RIASEC promotion. Its links follow the validated mock-up:
 * « Savoir se valoriser » without an account, the interview masterclasses with one. */
export function OceanMasterclassPromotion({ locale, letters, locked }: {
  locale: "fr" | "en";
  letters: string;
  locked: boolean;
}) {
  const english = locale === "en";
  const [main, ...more] = locked ? [OCEAN_MASTERCLASSES.locked] : [OCEAN_MASTERCLASSES.pitch, OCEAN_MASTERCLASSES.skills];
  const track = (href: string) => capture("ocean_lead_masterclass_clicked", { letters, locked, href });
  return (
    <section
      className="olr-promo"
      aria-labelledby="olr-promo"
      style={{ backgroundImage: `url(${heroBg})` }}
    >
      <div>
        <h2 id="olr-promo">
          {english
            ? "Do you have questions about your career path?"
            : "Vous vous posez des questions sur votre parcours professionnel ?"}
          <span>
            {english
              ? "Rebond helps you see more clearly."
              : "Rebond vous aide à y voir plus clair."}
          </span>
        </h2>
        <ul>
          {points[locale].map(point => (
            <li key={point}><Check aria-hidden="true" />{point}</li>
          ))}
        </ul>
        <a
          className="olr-promo-cta"
          href={main.href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="ocean-masterclass-link"
          onClick={() => track(main.href)}
        >
          {english ? "Discover our masterclasses" : "Découvrir nos masterclasses"}
          <ArrowRight size={16} />
        </a>
        {more.map(item => <a key={item.href} className="olr-promo-more" href={item.href} target="_blank" rel="noopener noreferrer"
          data-testid="ocean-masterclass-link" onClick={() => track(item.href)}>{item[locale]}</a>)}
      </div>
      <div className="olr-promo-video">
        <figure>
          <figcaption>{english ? "Masterclass example" : "Exemple de masterclass"}</figcaption>
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={english
              ? "A Rebond masterclass excerpt with Valérie"
              : "Extrait d'une masterclass Rebond avec Valérie"}
          >
            <source src={VIDEO} type="video/mp4" />
          </video>
        </figure>
      </div>
    </section>
  );
}
