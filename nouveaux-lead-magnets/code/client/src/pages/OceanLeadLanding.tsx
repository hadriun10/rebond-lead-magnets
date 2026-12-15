import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import { MarketingPageHero } from "@/components/MarketingPageHero";
import MarketingFooter from "@/components/MarketingFooter";
import { OceanPentagon } from "@/components/OceanPentagon";
import { capture } from "@/lib/posthog";
import { OCEAN_DIMENSIONS, OCEAN_ORDER, OCEAN_QUESTION_COUNT } from "@shared/ocean";
import { OCEAN_MARKETING } from "@shared/oceanMarketingCopy";
import {
  OCEAN_TEST_CANONICAL,
  OCEAN_TEST_DESCRIPTION,
  OCEAN_TEST_WEB_APPLICATION_SCHEMA,
} from "@shared/oceanTestSeo";
import { readOceanProgress, OCEAN_LEAD_QUIZ_PATH, writeOceanProgress } from "@/lib/oceanLeadJourney";
import type { PublicActions } from "@/lib/publicRoutes";
import { useTranslation } from "react-i18next";
import { OceanAppFrame } from "@/components/OceanAppFrame";

const EXAMPLE = { openness: 82, conscientiousness: 74, extraversion: 45, agreeableness: 58, neuroticism: 51 };

export default function OceanLeadLanding({ onOpenLogin, onOpenRegister, inApp = false }: PublicActions & { inApp?: boolean }) {
  const [, setLocation] = useLocation();
  const { i18n } = useTranslation();
  const locale = i18n.language.toLowerCase().startsWith("en") ? "en" : "fr";
  const copy = OCEAN_MARKETING[locale];
  const progress = readOceanProgress();
  const answered = Object.keys(progress?.answers || {}).length;

  useEffect(() => { capture("ocean_lead_viewed", { resumable: answered > 0 }); }, []);

  const start = () => {
    capture("ocean_lead_started", { resumed: answered > 0 });
    if (!progress) writeOceanProgress({ answers: {}, index: 0 });
    setLocation(OCEAN_LEAD_QUIZ_PATH);
  };
  const faqSchema = {
    ...OCEAN_TEST_WEB_APPLICATION_SCHEMA,
    inLanguage: locale,
  };
  const faqPageSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return <div className={`oll-page${inApp ? " oll-page--embedded" : ""}`}>
    <SEO title={`${copy.title} | Rebond`} description={locale === "fr" ? OCEAN_TEST_DESCRIPTION : "Take the free OCEAN (Big Five) personality test. In 44 statements, discover your 5 traits, your 2 dominant traits and the careers where you will feel at ease."}
      canonical={OCEAN_TEST_CANONICAL} schema={[faqPageSchema, faqSchema]}
      languageOverride={locale} noindex={inApp} />
    <style>{`
      .oll-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--paper:#fbf8f1;--line:#dbe3d5;min-height:100dvh;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
      .oll-page--embedded{min-height:0;background:transparent}
      .oll-page *{box-sizing:border-box}
      .oll-checks{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:12px;color:#fff;font-size:15px;font-weight:600}
      .oll-checks span{display:inline-flex;align-items:center;gap:7px}.oll-checks svg{color:#9be07a}
      .oll-main{max-width:1120px;margin:0 auto;padding:0 24px 100px}
      .oll-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"gain card" "start card";grid-template-rows:auto 1fr;gap:28px 48px;margin-top:40px;align-items:start}
      .oll-gain{grid-area:gain;padding-top:8px}
      .oll-gain h2,.oll-section h2{margin:0 0 20px;color:var(--deep);font-size:clamp(26px,3vw,34px);line-height:1.1;letter-spacing:-.04em}
      .oll-gain ul{display:grid;gap:0;margin:0;padding:0;border-top:1px solid var(--line);list-style:none}
      .oll-gain li{display:grid;grid-template-columns:22px 1fr;gap:12px;padding:15px 0;border-bottom:1px solid var(--line);font-size:17px;line-height:1.45}
      .oll-gain li svg{margin-top:2px;color:var(--green)}
      .oll-card{grid-area:card;position:relative;width:100%;max-width:560px;margin:0 auto;padding:26px 26px 30px;border:1px solid var(--line);border-radius:26px;background:#fff;text-align:center;box-shadow:0 24px 60px rgba(8,43,27,.16)}
      .oll-card>.rhex{display:block;margin-inline:auto}
      .oll-code{display:flex;justify-content:center;gap:10px;margin:2px 0 0}
      .oll-code span{display:grid;width:54px;height:62px;place-items:center;border-radius:14px;background:var(--deep);color:#fff;font-size:32px;font-weight:700;animation:oll-pop .5s cubic-bezier(.2,.8,.2,1) both}
      .oll-code span:nth-child(2){animation-delay:.5s}.oll-code span:nth-child(3){animation-delay:.8s}
      @keyframes oll-pop{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
      .oll-code--blur span{color:transparent;text-shadow:0 0 12px rgba(255,255,255,.95);user-select:none}
      .oll-card-caption{margin:8px 0 0;color:#526a59;font-size:14px}
      .oll-start{grid-area:start}
      .oll-cta{display:inline-flex;width:100%;height:60px;align-items:center;justify-content:center;gap:10px;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:19px;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.28);transition:transform .15s}
      .oll-cta:hover{transform:translateY(-2px)}
      .oll-start p{margin:12px 0 0;color:#526a59;font-size:14px;line-height:1.5}
      .oll-section{max-width:900px;padding-top:90px;text-align:left}
      .oll-section h2{font-size:clamp(28px,3.6vw,40px);line-height:1.08;margin-bottom:26px}
      .oll-types{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 44px}
      .oll-types-item{display:grid;grid-template-columns:40px 1fr;gap:12px;align-items:start}
      .oll-types-item>b{display:grid;width:40px;height:40px;place-items:center;border-radius:12px;background:#e3f2d8;color:var(--deep);font-size:20px}
      .oll-types strong{display:block;margin-bottom:4px;color:var(--deep);font-size:17px}
      .oll-types p{margin:0;color:#5d6f60;font-size:15px;line-height:1.55}
      .oll-faq{border-top:1px solid var(--line)}
      .oll-faq article{padding:20px 0;border-bottom:1px solid var(--line)}
      .oll-faq h3{margin:0 0 8px;font-size:17px}.oll-faq p{margin:0;color:#5d6f60;line-height:1.65}
      .oll-link{display:inline-flex;align-items:center;gap:6px;color:var(--ink);font-size:15px;text-decoration:underline;text-underline-offset:3px}
      @media(max-width:900px){.oll-hero{grid-template-columns:1fr;grid-template-areas:"card" "start" "gain";grid-template-rows:auto;gap:26px}.oll-start{width:100%;max-width:560px;margin:0 auto;text-align:center}.oll-gain{padding-top:24px}}
      @media(max-width:700px){.oll-types{grid-template-columns:1fr}.oll-section{padding-top:64px}}
      @media(max-width:520px){.oll-main{padding:0 16px 60px}.oll-card{padding:18px 14px 22px}.oll-code span{width:46px;height:54px;font-size:28px}}
      @media(prefers-reduced-motion:reduce){.oll-code span{animation:none}.oll-cta{transition:none}}
    `}</style>
    {!inApp && <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />}
    {inApp
      ? <OceanAppFrame title={locale === "fr" ? "Test OCEAN" : "OCEAN test"}
          subtitle={locale === "fr" ? "Comprenez comment vous fonctionnez au travail." : "Understand how you work."}>
          <LandingContent locale={locale} copy={copy} answered={answered} onStart={start} />
        </OceanAppFrame>
      : <MarketingPageHero maxWidth={1120} dense eyebrow={copy.eyebrow} title={copy.title} titleTestId="title-ocean"
      subtitle={<>{copy.subtitle}<span className="oll-checks">
        {(locale === "fr" ? ["10 minutes", `${OCEAN_QUESTION_COUNT} questions`, "Gratuit"] : ["10 minutes", `${OCEAN_QUESTION_COUNT} questions`, "Free"]).map(item =>
          <span key={item}><Check size={16} aria-hidden="true" />{item}</span>)}
      </span></>} />}
    {!inApp && <LandingContent locale={locale} copy={copy} answered={answered} onStart={start} />}
    {!inApp && <MarketingFooter onOpenRegister={onOpenRegister} />}
  </div>;
}

function LandingContent({ locale, copy, answered, onStart }: {
  locale: "fr" | "en";
  copy: typeof OCEAN_MARKETING[keyof typeof OCEAN_MARKETING];
  answered: number;
  onStart: () => void;
}) {
  const startLabel = answered
    ? locale === "fr" ? `Reprendre le test (${answered}/${OCEAN_QUESTION_COUNT})` : `Resume the test (${answered}/${OCEAN_QUESTION_COUNT})`
    : locale === "fr" ? "Commencer le test" : "Start the test";
  return <main id="main-content" className="oll-main">
      <div className="oll-hero">
        <section className="oll-gain" aria-labelledby="oll-gain-title">
          <h2 id="oll-gain-title">{copy.gainsTitle}</h2>
          <ul>{copy.gains.map(gain => <li key={gain}><Check size={18} aria-hidden="true" />{gain}</li>)}</ul>
        </section>
        <section className="oll-card" aria-label={locale === "fr" ? "Exemple de résultat" : "Example result"}>
          <OceanPentagon scores={EXAMPLE} animate size={300} locale={locale} />
          <div className="oll-code oll-code--blur" aria-label={locale === "fr" ? "Vos 2 traits dominants, révélés à la fin du test" : "Your 2 dominant traits, revealed at the end of the test"}>
            {["O", "C"].map(letter => <span key={letter} aria-hidden="true">{letter}</span>)}
          </div>
          <p className="oll-card-caption">{locale === "fr" ? "Vos 2 traits dominants s'affichent ici à la fin du test." : "Your 2 dominant traits appear here at the end of the test."}</p>
        </section>
        <div className="oll-start">
          <button type="button" className="oll-cta" onClick={onStart} data-testid="ocean-start">{startLabel}<ArrowRight size={20} /></button>
          <p>{locale === "fr"
            ? "Vous découvrez votre profil dès la dernière question. Créez ensuite votre compte pour débloquer vos pistes de métiers et vos scores détaillés."
            : "Your profile appears after the final question. Create an account to unlock your career ideas and detailed scores."}</p>
        </div>
      </div>
      <section className="oll-section" aria-labelledby="oll-types-title">
        <h2 id="oll-types-title">{copy.typesTitle}</h2>
        <div className="oll-types">{OCEAN_ORDER.map(dim => <div className="oll-types-item" key={dim}>
          <b aria-hidden="true">{OCEAN_DIMENSIONS[dim].letter}</b>
          <span><strong>{locale === "fr" ? OCEAN_DIMENSIONS[dim].label : OCEAN_DIMENSIONS[dim].labelEn}</strong>
            <p>{copy.traits[dim]}</p></span>
        </div>)}</div>
      </section>
      <section className="oll-section" aria-labelledby="oll-faq-title">
        <h2 id="oll-faq-title">{copy.faqTitle}</h2>
        <div className="oll-faq">{copy.faqs.map(([question, answer]) => <article key={question}>
          <h3>{question}</h3><p>{answer}</p>
        </article>)}</div>
      </section>
    </main>
}
