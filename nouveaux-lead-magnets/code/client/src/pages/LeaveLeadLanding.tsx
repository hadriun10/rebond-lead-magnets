import { useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import { MarketingPageHero } from "@/components/MarketingPageHero";
import MarketingFooter from "@/components/MarketingFooter";
import { capture } from "@/lib/posthog";
import { LEAVE_TUTORIAL_STEPS } from "@/components/LeaveLeadIntro";
import { GOOGLE_ALL_REVIEWS_URL, getPublicGoogleReviewSummary, PUBLIC_GOOGLE_REVIEWS } from "@shared/googleReviews";
import {
  answeredCount,
  APPORT_LABELS,
  buildLeaveOrStayReport,
  IMPORTANCE_LABELS,
  LEAVE_OR_STAY_DEMOS,
  LEAVE_OR_STAY_VALUES,
  LEAVE_OR_STAY_QUESTION_COUNT,
  LEAVE_OR_STAY_QUIZ_PATH,
  readLeaveOrStayProgress,
  type ValueKey,
  type Verdict,
} from "@shared/leaveOrStay";
// Les sections sous le bandeau reprennent la mise en page de /analyse-cv (classes cvseo-*).
import "@/components/CvLeadSeoSections.css";
import "./LeaveLeadLanding.css";

/** Ce que la personne fait, en trois gestes, dans la carte de départ. */
const START_STEPS = [
  "Dites ce qui compte pour vous dans un travail.",
  "Notez ce que votre poste vous apporte vraiment.",
  "Recevez votre verdict et quoi faire ensuite.",
];

const PREVIEW_HEADLINE = "On vous conseille de rester dans votre entreprise, et de demander une formation et un projet à piloter";

type PreviewRow = { key: ValueKey; importance: number; apport: number; status?: "weak" | "strong" };
/** Exemple de tableau des valeurs. Les trois premières lignes restent lisibles, la suite est floutée. */
const PREVIEW_ROWS: PreviewRow[] = [
  { key: "croissance", importance: 5, apport: 2, status: "weak" },
  { key: "accomplissement", importance: 5, apport: 2, status: "weak" },
  { key: "relations", importance: 4, apport: 4, status: "strong" },
  { key: "autonomie", importance: 4, apport: 3 },
  { key: "equilibre", importance: 3, apport: 4 },
];
const PREVIEW_VISIBLE = 3;

const GAINS = [
  "Votre verdict parmi 7, et la raison qui le justifie.",
  "Ce qui vous manque vraiment dans votre poste, nommé clairement.",
  "Ce qui va bien et que vous perdriez en partant trop vite.",
  "Quoi faire dès cette semaine, puis dans les trois mois qui viennent.",
  "La phrase à dire à votre manager pour ouvrir la discussion.",
];

/** Du plus urgent au plus ambitieux. Chaque verdict avec la situation qui y mène. */
const VERDICT_AUDIENCES: { verdict: Verdict; forWhom: string }[] = [
  { verdict: "protect", forWhom: "Pour vous si votre travail pèse sur votre santé ou votre moral." },
  { verdict: "stay", forWhom: "Pour vous si votre poste vous apporte déjà ce qui compte le plus." },
  { verdict: "negotiate", forWhom: "Pour vous si ce qui vous manque peut se régler avec votre manager." },
  { verdict: "wait", forWhom: "Pour vous si vous visez le poste au-dessus sans expérience d'encadrement." },
  { verdict: "step-up", forWhom: "Pour vous si vous semblez prêt pour une évolution de carrière et que votre entreprise ne vous la propose pas." },
  { verdict: "leave", forWhom: "Pour vous si ce qui vous manque dépend de votre entreprise et qu'elle ne changera pas." },
  { verdict: "change-job", forWhom: "Pour vous si c'est le métier lui-même qui ne vous convient plus." },
];

/** Trois avis Google réels, courts, choisis pour parler de recherche d'emploi et de confiance retrouvée. */
const REVIEW_IDS = ["olivier-s-20261103", "sophie-g-20261022", "bastien-c-20261013"];

const FAQS: [string, string][] = [
  ["Est-ce gratuit ?", "Oui. Le diagnostic et votre rapport sont gratuits, et vous n'avez besoin d'aucun compte pour obtenir votre verdict."],
  ["Est-ce anonyme ?", "Oui. On ne vous demande ni nom ni adresse e-mail. Vos réponses restent enregistrées dans votre navigateur, sur cet appareil."],
  ["Mon employeur peut-il le savoir ?", "Non. Rebond n'a aucun lien avec votre employeur et ne lui transmet rien. Sur un ordinateur professionnel, faites plutôt le diagnostic sur votre téléphone."],
  ["Combien de temps ça prend ?", "Environ 5 minutes pour 26 questions, et votre verdict arrive juste après la dernière. Si vous vous arrêtez en route, vos réponses vous attendent sur cet appareil."],
  ["Que se passe-t-il si mon travail m'abîme ?", "Une question porte sur votre santé et votre moral, et elle passe avant tout le reste. Ce diagnostic ne remplace pas un avis médical. Parlez-en à votre médecin ou au médecin du travail, qui peut aussi proposer un aménagement de poste. Si vous allez très mal, appelez le 3114, gratuit et joignable jour et nuit."],
];

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
};

function Stars({ rating }: { rating: number }) {
  return <span className="llp-stars" role="img" aria-label={`${rating} sur 5`}>
    {Array.from({ length: 5 }, (_, i) => <span key={i} aria-hidden="true" className={i < rating ? "on" : ""}>★</span>)}
  </span>;
}

function VerdictPreview() {
  return <section className="llp-card llp-preview" aria-labelledby="llp-preview-title" data-testid="leave-landing-preview">
    <h2 id="llp-preview-title" className="llp-card-title">Aperçu de votre verdict</h2>
    <div className="llp-preview-verdict">
      <span>Votre verdict</span>
      <strong>{PREVIEW_HEADLINE}</strong>
    </div>
    <table className="llp-preview-table">
      <thead><tr><th>Ce qui compte pour vous</th><th>Pour vous, c'est</th><th>Votre poste vous l'apporte</th></tr></thead>
      <tbody>{PREVIEW_ROWS.map((row, i) => {
        const tone = row.status === "weak" ? "miss" : row.status === "strong" ? "keep" : "";
        const hidden = i >= PREVIEW_VISIBLE;
        return <tr key={row.key} className={`${tone}${hidden ? " blur" : ""}`} aria-hidden={hidden || undefined}>
          <td><b>{LEAVE_OR_STAY_VALUES[row.key].label}</b>
            {row.status && <small>{row.status === "weak" ? "Point faible de votre poste" : "Point fort de votre poste"}</small>}</td>
          <td>{IMPORTANCE_LABELS[row.importance]}</td>
          <td className="llp-apport">{APPORT_LABELS[row.apport]}</td>
        </tr>;
      })}</tbody>
    </table>
    <p className="llp-preview-caption">Exemple. Votre verdict reprend vos propres réponses.</p>
  </section>;
}

export default function LeaveLeadLanding({ onOpenLogin, onOpenRegister }: { onOpenLogin: () => void; onOpenRegister: () => void }) {
  const [, setLocation] = useLocation();
  const answered = answeredCount(readLeaveOrStayProgress());
  const verdicts = useMemo(() => VERDICT_AUDIENCES.map(item => ({
    ...item, headline: buildLeaveOrStayReport(LEAVE_OR_STAY_DEMOS[item.verdict], new Date()).report.headline,
  })), []);
  const reviewSummary = getPublicGoogleReviewSummary();
  const reviews = REVIEW_IDS.map(id => PUBLIC_GOOGLE_REVIEWS.find(review => review.id === id)).filter(review => review !== undefined);
  const average = reviewSummary.averageRating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const startLabel = answered ? `Reprendre le diagnostic (${answered}/${LEAVE_OR_STAY_QUESTION_COUNT})` : "Commencer le diagnostic";

  useEffect(() => { capture("leave_lead_viewed", { resumable: answered > 0 }); }, []);

  const start = (from: "top" | "steps" | "bottom") => {
    capture("leave_lead_started", { resumed: answered > 0, from });
    setLocation(LEAVE_OR_STAY_QUIZ_PATH);
  };

  return <div className="llp-page">
    <SEO title="Est-ce le bon moment pour quitter votre entreprise ? | Rebond"
      description="Diagnostic gratuit en 5 minutes. Comparez ce qui compte pour vous avec ce que votre poste vous apporte, et sachez s'il vaut mieux rester, négocier ou regarder ailleurs."
      canonical="https://rebond.pro/partir-ou-rester" schema={FAQ_SCHEMA} />
    <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />
    <MarketingPageHero maxWidth={1200} dense eyebrow="Diagnostic gratuit"
      title="Est-ce le bon moment pour quitter votre entreprise ?" titleTestId="title-leave-lead"
      subtitle="Comparez ce qui compte pour vous avec ce que votre poste vous apporte. Vous saurez s'il vaut mieux rester, négocier ou regarder ailleurs." />
    <main id="main-content">
      <div className="llp-top">
        <div className="llp-hero">
          <section className="llp-card llp-start" aria-labelledby="llp-start-title">
            <h2 id="llp-start-title" className="llp-card-title">Commencer le diagnostic</h2>
            <ol className="llp-start-steps">
              {START_STEPS.map((step, i) => <li key={step}><span aria-hidden="true">{i + 1}</span>{step}</li>)}
            </ol>
            <button type="button" className="llp-cta" onClick={() => start("top")} data-testid="leave-start">
              {startLabel}<ArrowRight size={20} aria-hidden="true" />
            </button>
            <p className="llp-start-note">26 questions, sans compte ni adresse e-mail.</p>
          </section>
          <ul className="llp-checks" data-testid="leave-checks">
            {["Anonyme", "5 minutes", "Verdict immédiat"].map(item => <li key={item}><Check size={16} aria-hidden="true" />{item}</li>)}
          </ul>
          <VerdictPreview />
        </div>
      </div>

      <div className="cvseo llp-sections">
        <section className="cvseo-section cvseo-score" aria-labelledby="llp-verdicts" data-testid="leave-landing-verdicts">
          <div className="cvseo-score-heading">
            <div className="cvseo-eyebrow">LES 7 VERDICTS</div>
            <h2 id="llp-verdicts">Sept verdicts possibles</h2>
            <p>Vos réponses vous mènent à un seul d'entre eux, avec ce que vous pouvez faire ensuite.</p>
          </div>
          <ul className="cvseo-score-cards llp-verdict-cards">
            {verdicts.map(item => <li className="cvseo-score-card" key={item.verdict} data-verdict={item.verdict}>
              <h3>{item.headline}</h3>
              <span>{item.forWhom}</span>
            </li>)}
          </ul>
        </section>

        <section className="cvseo-section cvseo-steps" aria-labelledby="llp-how" data-testid="leave-landing-how">
          <div className="cvseo-section-heading">
            <div className="cvseo-eyebrow">COMMENT ÇA MARCHE</div>
            <h2 id="llp-how">Votre verdict en trois étapes</h2>
          </div>
          <ol className="cvseo-step-list llp-list-reset">
            {LEAVE_TUTORIAL_STEPS.map((step, i) => <li className="cvseo-step" key={step.title}>
              <span className="cvseo-step-number" aria-hidden="true">{i + 1}</span>
              <h3>{step.title}</h3>
              <span>{step.text}</span>
            </li>)}
          </ol>
          <button className="cvseo-button" type="button" onClick={() => start("steps")} data-testid="leave-start-steps">{startLabel}</button>
        </section>

        <section className="cvseo-section cvseo-ats" aria-labelledby="llp-report" data-testid="leave-landing-gains">
          <div className="cvseo-ats-copy">
            <div className="cvseo-eyebrow">VOTRE RAPPORT</div>
            <h2 id="llp-report">Un rapport écrit pour votre situation</h2>
            <p>Votre rapport reprend vos propres réponses. Il compare les 8 points qui comptent pour vous dans un travail avec ce que votre poste vous apporte.</p>
            <p>La question sur votre santé et votre moral passe avant tout le reste. Si votre travail vous abîme, votre verdict le dit en premier.</p>
          </div>
          <div className="cvseo-error-list">
            <h3>Ce que vous saurez dans 5 minutes</h3>
            <ol className="llp-list-reset llp-gains">
              {GAINS.map((gain, i) => <li className="cvseo-error" key={gain}>
                <span className="cvseo-error-number" aria-hidden="true">{i + 1}</span>
                <span className="cvseo-error-description">{gain}</span>
              </li>)}
            </ol>
          </div>
        </section>

        <section className="cvseo-section cvseo-outcomes llp-reviews-section" aria-labelledby="llp-reviews" data-testid="leave-landing-reviews">
          <div className="cvseo-outcomes-copy">
            <div className="cvseo-eyebrow">AVIS GOOGLE</div>
            <h2 id="llp-reviews">Ce qu'on dit de Rebond sur Google</h2>
            <p className="llp-rating"><b>{average}</b><Stars rating={Math.round(reviewSummary.averageRating)} /><span>Note moyenne calculée sur {reviewSummary.count} avis Google</span></p>
            <a className="llp-link" href={GOOGLE_ALL_REVIEWS_URL} target="_blank" rel="noopener noreferrer">Voir tous les avis Google<ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <ul className="llp-list-reset llp-reviews">
            {reviews.map(review => <li key={review.id}>
              <Stars rating={review.rating} />
              <blockquote>« {review.quote} »</blockquote>
              <p className="llp-reviewer"><span aria-hidden="true">{review.initials}</span><b>{review.name}</b><small>{review.date}</small></p>
            </li>)}
          </ul>
        </section>

        <section className="cvseo-section cvseo-faq" aria-labelledby="llp-faq" data-testid="leave-landing-faq">
          <div className="cvseo-faq-heading">
            <div className="cvseo-eyebrow">QUESTIONS FRÉQUENTES</div>
            <h2 id="llp-faq">Vos questions avant de commencer</h2>
          </div>
          <div className="cvseo-faq-list">
            {FAQS.map(([question, answer]) => <article className="cvseo-faq-item" key={question}>
              <h3>{question}</h3>
              <span>{answer}</span>
            </article>)}
          </div>
        </section>

        <section className="cvseo-section cvseo-final" aria-labelledby="llp-final">
          <div className="cvseo-final-panel">
            <div className="cvseo-final-copy">
              <h2 id="llp-final">Votre verdict dans 5 minutes</h2>
              <p>Gratuit, anonyme et sans compte.</p>
            </div>
            <button className="cvseo-button" type="button" onClick={() => start("bottom")} data-testid="leave-start-bottom">{startLabel}</button>
          </div>
        </section>
      </div>
    </main>
    <MarketingFooter onOpenRegister={onOpenRegister} />
  </div>;
}
