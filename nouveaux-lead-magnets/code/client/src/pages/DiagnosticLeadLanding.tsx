import { useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Check } from "lucide-react";
import heroBg from "@assets/hero-bg-banner-1774607937452.jpg";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import MarketingFooter from "@/components/MarketingFooter";
import { DIAGNOSTIC_BASE_CSS, DiagnosticFunnel } from "@/components/DiagnosticLeadParts";
import { capture } from "@/lib/posthog";
import { DIAGNOSTIC_LANDING_EXAMPLE } from "@shared/diagnosticLead";
import { DIAGNOSTIC_QUESTION_COUNT } from "@shared/diagnosticLeadQuestions";
import {
  DIAGNOSTIC_LEAD_CANONICAL, DIAGNOSTIC_LEAD_DESCRIPTION, DIAGNOSTIC_LEAD_FAQ_SCHEMA, DIAGNOSTIC_LEAD_FAQS,
  DIAGNOSTIC_LEAD_H1, DIAGNOSTIC_LEAD_SUB, DIAGNOSTIC_LEAD_TITLE, DIAGNOSTIC_LEAD_WEB_APPLICATION_SCHEMA,
} from "@shared/diagnosticLeadSeo";
import { answeredCount, DIAGNOSTIC_LEAD_QUESTIONS_PATH, readDiagnosticProgress } from "@/lib/diagnosticLeadJourney";

/**
 * Landing du diagnostic de recherche d'emploi (maquette validée, section « La landing »).
 * Exemple de diagnostic, chemin d'une candidature, puis les sections habituelles des lead magnets.
 */

type Props = { onOpenLogin?: () => void; onOpenRegister?: () => void; isAuthenticated?: boolean };

const SPOTS = [
  { title: "Votre cible", text: "Un poste trop flou fait fuir les recruteurs. Vous apprenez à viser juste." },
  { title: "Vos opportunités", text: "Peu de candidatures et de contacts donnent peu de réponses. Vous créez plus d'occasions chaque semaine." },
  { title: "Le tri des CV", text: "Vos candidatures partent sans réponse. Vous passez le premier filtre." },
  { title: "Vos entretiens", text: "Vous décrochez des entretiens sans aller plus loin. Vous préparez chacun avec méthode." },
];
const STEPS = [
  { title: `Répondez à ${DIAGNOSTIC_QUESTION_COUNT} questions`, text: "Sur vos candidatures, vos entretiens et le temps que vous y passez." },
  { title: "On trouve le blocage", text: "On compare vos chiffres à ceux d'une recherche qui aboutit." },
  { title: "Suivez vos 6 actions", text: "Chaque action renvoie au module de masterclass qui vous apprend à la mener." },
];
const REVIEWS = [
  { quote: "Le parcours est clair et pertinent, et il m'apporte la discipline que je n'arrivais pas à avoir seul.", author: "Olivier S." },
  { quote: "Rebond m'a vraiment fait avancer dans ma recherche.", author: "Emilie R." },
];

const CSS = `
  .dgl-hero{position:relative;margin-top:-85px;padding:125px 24px 190px;background:#082b1b center/cover no-repeat;color:#fff;text-align:center}
  .dgl-hero-in{max-width:1000px;margin:0 auto;display:grid;justify-items:center;gap:14px}
  .dgl-kicker{margin:0;color:var(--lime);font-size:15px;font-weight:600}
  .dgl-h1{margin:0;font-weight:800;font-size:clamp(28px,4vw,46px);line-height:1.1;letter-spacing:-.02em;text-wrap:balance}
  .dgl-sub{margin:0;font-size:clamp(16px,1.6vw,19px);opacity:.85}
  .dgl-main{display:flex;justify-content:center;margin-top:-150px;padding:0 24px;position:relative;z-index:2}
  .dgl-card{width:min(100%,640px);background:#fffdf8;border:1px solid var(--line);border-radius:22px;padding:26px 30px;display:grid;gap:18px;box-shadow:0 24px 60px rgba(18,61,40,.14)}
  .dgl-cap{margin:0;font-size:12px;color:#7b8c7e;text-align:center}
  .dgl-days{display:grid;justify-items:center;gap:2px;text-align:center}
  .dgl-n{font-weight:800;font-size:clamp(38px,6vw,52px);line-height:1;letter-spacing:-.02em;color:var(--green);font-variant-numeric:tabular-nums}
  .dgl-l{font-weight:700;font-size:15px}
  .dgl-time{display:grid;gap:6px;padding:0 4px}
  .dgl-track{position:relative;height:12px;border-radius:99px;background:#e6ede0;margin-top:22px}
  .dgl-track i{position:absolute;inset:0 auto 0 0;border-radius:99px;background:var(--green)}
  .dgl-track b{position:absolute;top:-22px;transform:translateX(-50%);font-size:12px;font-weight:800;color:var(--ink);background:var(--lime);border-radius:6px;padding:2px 6px}
  .dgl-ticks{display:flex;justify-content:space-between;font-size:11.5px;color:var(--soft);font-variant-numeric:tabular-nums}
  .dgl-block{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;font-size:14px;font-weight:600}
  .dgl-blur{filter:blur(5px);user-select:none;background:#f1f6ec;border-radius:8px;padding:2px 8px}
  .dgl-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .dgl-tile{border:1px solid var(--line);border-radius:14px;background:#fff;padding:12px;display:grid;gap:8px;align-content:start}
  .dgl-k{font-size:14px;font-weight:600;line-height:1.3}
  .dgl-k b{font-weight:800;font-size:22px;color:var(--green);margin-right:4px;font-variant-numeric:tabular-nums}
  .dgl-blur-list{list-style:none;margin:0;padding:0;display:grid;gap:6px;filter:blur(4px);user-select:none}
  .dgl-blur-list li{font-size:12.5px;padding:6px 8px;border-radius:8px;background:#f4f7f1}
  .dgl-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;background:var(--green);color:#fff;border-radius:12px;padding:16px;font:inherit;font-size:17px;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(45,147,38,.25);transition:background-color .15s}
  .dgl-btn:hover{background:#247a1f}
  .dgl-btn:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .dgl-checks{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;font-size:12.5px;color:#405b47}
  .dgl-checks span{display:inline-flex;align-items:center;gap:5px}.dgl-checks svg{color:var(--green)}
  .dgl-sec{padding:72px max(24px,calc((100% - 1180px) / 2)) 80px;display:grid;gap:14px;justify-items:center;text-align:center}
  .dgl-h2{margin:0;font-weight:600;font-size:clamp(28px,3.4vw,40px);letter-spacing:-.025em;color:var(--ink)}
  .dgl-lead{margin:0;font-size:17px;color:var(--soft);max-width:760px}
  .dgl-fun{max-width:860px;width:100%;margin-top:14px;padding:26px 30px;background:#fffdf8;border:1px solid var(--line);border-radius:20px;text-align:left}
  .lps{padding:64px max(24px,calc((100% - 1180px) / 2));display:grid;gap:32px}
  .lps-white{background:#fff}.lps-beige{background:#f9f8f4}.lps-dark{background:var(--deep);color:#fff}
  .lps-head{display:grid;gap:12px;align-content:start}
  .lps-eyebrow{margin:0;font-size:12.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--green)}
  .lps-dark .lps-eyebrow{color:#5cb54a}
  .lps-h2{margin:0;font-weight:800;font-size:clamp(24px,3vw,32px);line-height:1.15;letter-spacing:-.01em;text-wrap:balance}
  .lps-lead{margin:0;font-size:16px;line-height:1.65;color:#2c3a2e;max-width:68ch}
  .lps-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
  .lps-card{border-radius:18px;padding:22px;display:grid;gap:8px;align-content:start;background:#e4f3dc}
  .lps-card:nth-child(4n+2){background:#dbe6fb}.lps-card:nth-child(4n+3){background:#fdeedb}.lps-card:nth-child(4n+4){background:#ece0fb}
  .lps-card b{font-size:17px;line-height:1.25}
  .lps-card span{font-size:14.5px;line-height:1.55;color:#3c4a3e}
  .lps-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px}
  .lps-steps li{display:grid;gap:10px;align-content:start}
  .lps-steps i{width:46px;height:46px;border-radius:50%;background:var(--green);color:#fff;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:19px}
  .lps-steps b{font-size:18px;line-height:1.25}
  .lps-steps span{font-size:14.5px;line-height:1.55;color:#c9d6c8}
  .lps-btn{justify-self:start;display:inline-flex;align-items:center;gap:8px;border:0;background:var(--green);color:#fff;border-radius:10px;padding:16px 26px;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer;white-space:nowrap;transition:background-color .15s}
  .lps-btn:hover{background:#247a1f}
  .lps-btn:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .lps-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;align-items:center}
  .lps-rev{background:#fff;border:1px solid #e3e8df;border-radius:22px;padding:26px 28px;display:grid;gap:16px}
  .lps-rev-h{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-weight:800;font-size:16px}
  .lps-stars{color:#e8a317;letter-spacing:2px;font-size:15px}
  .lps-rev figure{margin:0;display:grid;gap:6px;padding-top:16px;border-top:1px solid var(--line)}
  .lps-rev blockquote{margin:0;font-size:15px;line-height:1.6;color:#2c3a2e}
  .lps-rev figcaption{font-size:13px;font-weight:700;color:var(--soft)}
  .lps-faq{grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:56px;align-items:start}
  .lps-qs{display:grid;gap:12px}
  .lps-q{background:#f9f8f6;border:1px solid #e3e8df;border-radius:16px;padding:20px 24px;display:grid;gap:6px}
  .lps-q h3{margin:0;font-size:16.5px;line-height:1.3}
  .lps-q p{margin:0;font-size:14.5px;line-height:1.6;color:#3c4a3e}
  .lps-final{background:var(--lime);border-radius:26px;padding:44px 48px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:24px}
  .lps-final .lps-head{gap:6px}
  @media(max-width:900px){.lps-split,.lps-faq{grid-template-columns:1fr;gap:28px}.lps-steps{grid-template-columns:1fr;gap:22px}}
  @media(max-width:700px){.dgl-hero{padding:110px 16px 130px}.dgl-main{margin-top:-104px;padding:0 16px}.dgl-card{padding:18px}.dgl-tiles{grid-template-columns:1fr}
    .dgl-sec{padding:40px 16px 48px}.dgl-fun{padding:16px}.lps{padding:48px 16px}.lps-final{padding:28px 22px}.lps-btn{white-space:normal}}
  @media(prefers-reduced-motion:reduce){.dgl-btn,.lps-btn{transition:none}}
`;

export default function DiagnosticLeadLanding({ onOpenLogin, onOpenRegister, isAuthenticated = false }: Props) {
  const [, setLocation] = useLocation();
  const progress = readDiagnosticProgress();
  const answered = progress ? answeredCount(progress.answers) : 0;

  useEffect(() => { capture("diagnostic_lead_viewed", { resumable: answered > 0 }); }, []);

  const start = (from: "hero" | "how" | "final") => {
    capture("diagnostic_lead_started", { resumed: answered > 0, from });
    setLocation(DIAGNOSTIC_LEAD_QUESTIONS_PATH);
  };
  const startLabel = answered ? `Reprendre mon diagnostic (${answered}/${DIAGNOSTIC_QUESTION_COUNT})` : "Commencer mon diagnostic";
  const ratio = (DIAGNOSTIC_LANDING_EXAMPLE.days / 60) * 100;

  return (
    <div className="dgn">
      <SEO
        title={DIAGNOSTIC_LEAD_TITLE}
        description={DIAGNOSTIC_LEAD_DESCRIPTION}
        canonical={DIAGNOSTIC_LEAD_CANONICAL}
        schema={isAuthenticated ? undefined : [DIAGNOSTIC_LEAD_FAQ_SCHEMA, DIAGNOSTIC_LEAD_WEB_APPLICATION_SCHEMA]}
        suppressKeywords
        languageOverride="fr"
        omitOgLocaleAlternate
      />
      <style>{DIAGNOSTIC_BASE_CSS + CSS}</style>
      <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />

      <header className="dgl-hero" style={{ backgroundImage: `url(${heroBg})` }}>
        <div className="dgl-hero-in">
          <p className="dgl-kicker">Gratuit · 5 minutes · {DIAGNOSTIC_QUESTION_COUNT} questions</p>
          <h1 className="dgl-h1" data-testid="title-diagnostic-lead">{DIAGNOSTIC_LEAD_H1}</h1>
          <p className="dgl-sub">{DIAGNOSTIC_LEAD_SUB}</p>
        </div>
      </header>

      <main id="main-content">
        <div className="dgl-main">
          <section className="dgl-card" aria-label="Exemple de diagnostic">
            <p className="dgl-cap">Exemple de diagnostic</p>
            <div className="dgl-days">
              <span className="dgl-n">{DIAGNOSTIC_LANDING_EXAMPLE.days} jours</span>
              <span className="dgl-l">estimés avant votre première offre</span>
            </div>
            <div className="dgl-time" role="img" aria-label={`Frise de 60 jours, première offre estimée au jour ${DIAGNOSTIC_LANDING_EXAMPLE.days}`}>
              <div className="dgl-track"><i style={{ width: `${ratio}%` }} /><b style={{ left: `${ratio}%` }}>J{DIAGNOSTIC_LANDING_EXAMPLE.days}</b></div>
              <div className="dgl-ticks"><span>J0</span><span>J15</span><span>J30</span><span>J45</span><span>J60</span></div>
            </div>
            <div className="dgl-block">Votre blocage principal <span className="dgl-blur" aria-hidden="true">réussir vos entretiens</span></div>
            <div className="dgl-tiles">
              <div className="dgl-tile">
                <span className="dgl-k"><b>6</b> actions à mettre en place</span>
                <ul className="dgl-blur-list" aria-hidden="true"><li>Préparer chaque entretien en 4 piliers</li><li>Réécrire votre pitch</li><li>Demander un feedback après chaque refus</li></ul>
              </div>
              <div className="dgl-tile">
                <span className="dgl-k"><b>6</b> masterclasses pour vous</span>
                <ul className="dgl-blur-list" aria-hidden="true"><li>Préparer son entretien · Vincent</li><li>Votre pitch · Vincent</li><li>Savoir se valoriser · Natacha</li></ul>
              </div>
            </div>
            <button type="button" className="dgl-btn" onClick={() => start("hero")} data-testid="diagnostic-start">{startLabel} <ArrowRight size={18} aria-hidden="true" /></button>
            <div className="dgl-checks">{["Gratuit", "5 minutes", "Plan immédiat"].map((item) => <span key={item}><Check size={14} aria-hidden="true" />{item}</span>)}</div>
          </section>
        </div>

        <section className="dgl-sec" aria-labelledby="dgl-get">
          <h2 className="dgl-h2" id="dgl-get">Ce que vous obtenez en 5 minutes</h2>
          <p className="dgl-lead">Le chemin de vos candidatures, de votre cible jusqu'à l'offre, et l'étape où votre recherche bloque. Exemple.</p>
          <div className="dgl-fun"><DiagnosticFunnel steps={DIAGNOSTIC_LANDING_EXAMPLE.funnel} /></div>
        </section>

        <section className="lps lps-white" aria-labelledby="dgl-spot">
          <div className="lps-head">
            <p className="lps-eyebrow">Ce que le diagnostic repère</p>
            <h2 className="lps-h2" id="dgl-spot">L'étape où votre recherche bloque</h2>
            <p className="lps-lead">Une recherche d'emploi passe par plusieurs étapes, de la cible jusqu'à l'offre. On repère celle où vous perdez le plus de chances, pour y mettre vos efforts.</p>
          </div>
          <div className="lps-cards">{SPOTS.map((spot) => <div className="lps-card" key={spot.title}><b>{spot.title}</b><span>{spot.text}</span></div>)}</div>
        </section>

        <section className="lps lps-dark" aria-labelledby="dgl-how">
          <div className="lps-head">
            <p className="lps-eyebrow">Comment ça marche</p>
            <h2 className="lps-h2" id="dgl-how">Votre plan en 5 minutes</h2>
          </div>
          <ol className="lps-steps">{STEPS.map((step, index) => <li key={step.title}><i aria-hidden="true">{index + 1}</i><b>{step.title}</b><span>{step.text}</span></li>)}</ol>
          <button type="button" className="lps-btn" onClick={() => start("how")}>{startLabel}</button>
        </section>

        <section className="lps lps-beige lps-split" aria-labelledby="dgl-after">
          <div className="lps-head">
            <p className="lps-eyebrow">Après le diagnostic</p>
            <h2 className="lps-h2" id="dgl-after">Avancez semaine après semaine</h2>
            <p className="lps-lead">Votre plan vous dit quoi faire en premier. Les masterclasses Rebond vous montrent comment, module par module.</p>
          </div>
          <div className="lps-rev">
            <p className="lps-rev-h"><span className="lps-stars" aria-hidden="true">★★★★★</span>Avis Google de Rebond · 4,9 sur 5</p>
            {REVIEWS.map((review) => <figure key={review.author}><blockquote>« {review.quote} »</blockquote><figcaption>{review.author}</figcaption></figure>)}
          </div>
        </section>

        <section className="lps lps-white lps-faq" aria-labelledby="dgl-faq">
          <div className="lps-head">
            <p className="lps-eyebrow">Questions fréquentes</p>
            <h2 className="lps-h2" id="dgl-faq">Vos questions sur le plan</h2>
          </div>
          <div className="lps-qs">{DIAGNOSTIC_LEAD_FAQS.map(({ question, answer }) => <article className="lps-q" key={question}><h3>{question}</h3><p>{answer}</p></article>)}</div>
        </section>

        <section className="lps lps-beige" aria-labelledby="dgl-final">
          <div className="lps-final">
            <div className="lps-head">
              <h2 className="lps-h2" id="dgl-final">Débloquez votre recherche d'emploi</h2>
              <p className="lps-lead">{DIAGNOSTIC_QUESTION_COUNT} questions, 5 minutes.</p>
            </div>
            <button type="button" className="lps-btn" onClick={() => start("final")}>{startLabel}</button>
          </div>
        </section>
      </main>
      <MarketingFooter onOpenRegister={onOpenRegister} />
    </div>
  );
}
