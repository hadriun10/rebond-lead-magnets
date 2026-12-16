import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, Search, UserRound } from "lucide-react";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import { MarketingPageHero } from "@/components/MarketingPageHero";
import MarketingFooter from "@/components/MarketingFooter";
import { OffersLeadReportPreview } from "@/components/OffersLeadReportPreview";
import "@/components/CvLeadSeoSections.css";
import type { PublicActions } from "@/lib/publicRoutes";
import { GOOGLE_ALL_REVIEWS_URL, getPublicGoogleReviewSummary, PUBLIC_GOOGLE_REVIEWS } from "@shared/googleReviews";
import { capture } from "@/lib/posthog";
import { LIVE_TOTAL_FALLBACK } from "@/lib/offersLeadFixtures";
import {
  newOffersLeadId,
  OffersLeadRequestError,
  readOffersProfile,
  saveOffersDraft,
  searchOffersProfiles,
  startOffersLoading,
  submitOffersResult,
  type OffersLeadFound,
} from "@/lib/offersLeadApi";
import {
  OFFERS_LEAD_DISTANCES as DISTANCES,
  OFFERS_LEAD_LOADING_PATH,
  offersResultPath,
  type OffersLeadDistance as Distance,
  type OffersLeadLatest,
  type OffersLeadLatestOffer,
  type OffersLeadProfile,
} from "@shared/offersLead";

/**
 * Lead magnet « Quelles offres d'emploi correspondent à votre parcours ? ».
 * LinkedIn → lecture du parcours → confirmation du poste, de la ville et de la distance → résultats.
 * Tout est réel (routes /api/public/offers-lead/*) : recherche par nom, lecture du profil, puis offres
 * du pool de Rebond calculées par le serveur pendant la page de chargement.
 * Le compteur part du vrai nombre d'offres en ligne (job-pool-stats) ; le fil qui défile dessous
 * montre les vraies dernières offres ajoutées au pool (GET /api/public/offers-lead/latest).
 */

type Step = "find" | "loading" | "confirm";
type FindMode = "name" | "link";
type SearchState = "idle" | "searching" | "results" | "empty" | "error";

const HERO_CHECKS = ["Gratuit", "Offres en ligne aujourd'hui", "Triées par compatibilité"];
const STEPS = [
  { title: "On lit votre parcours", text: "Votre nom ou le lien de votre profil LinkedIn suffit. Rebond lit vos expériences sans mot de passe ni CV." },
  { title: "On détermine le type d'offre qui vous correspond", text: "Rebond en déduit le poste que vous visez et votre ville. Vous corrigez ce qui ne colle pas." },
  { title: "On vous trouve toutes les offres qui correspondent à votre profil, classées par compatibilité", text: "Les offres en ligne aujourd'hui arrivent de la plus à la moins proche du poste que vous visez." },
];
const GAINS = [
  { title: "Les offres du jour", text: "Vous voyez les offres ouvertes aujourd'hui, de la plus à la moins compatible avec le poste que vous visez." },
  { title: "La raison de chaque score", text: "Vous savez pour chaque offre si l'intitulé, le lieu et le contrat collent à votre recherche." },
  { title: "Le rayon qui vous convient", text: "Vous réglez la distance autour de votre ville, de 10 à 50 km." },
  { title: "Un CV taillé pour l'offre", text: "Rebond réécrit votre CV pour l'offre qui vous plaît, avec ses mots-clés." },
];
/** Avis Google réels (liste statique de shared/googleReviews), choisis parce qu'ils parlent de la recherche d'emploi. */
const REVIEW_IDS = ["liza-g-20261014", "olivier-s-20261103", "bastien-c-20261013"];
/** Au-delà, la citation est coupée et un bouton permet de la lire en entier. */
const REVIEW_CLAMP_CHARS = 260;
/** Sources réelles du pipeline global_job_pool (france_travail, apec, adzuna, career_page). */
const SOURCES = [
  { name: "France Travail", text: "Les offres du service public de l'emploi, dans tous les métiers." },
  { name: "APEC", text: "Les offres réservées aux cadres et aux jeunes diplômés." },
  { name: "Adzuna", text: "Les offres de nombreux sites d'emploi, réunies par un même moteur." },
  { name: "Pages carrières", text: "Les offres que les entreprises publient sur leur propre site, souvent absentes des sites d'emploi." },
];
const FAQS = [
  { question: "Est-ce gratuit ?", answer: "Oui. La recherche et vos premières offres s'affichent sans compte. Le compte gratuit, sans carte bancaire, débloque toutes les autres." },
  { question: "Que fait Rebond de mon profil LinkedIn ?", answer: "Vous nous transmettez votre profil LinkedIn sans mot de passe, et Rebond lit uniquement ce qu'il affiche publiquement. Il en déduit le poste visé et votre ville, que vous corrigez avant la recherche, et ne publie rien sur votre compte." },
  { question: "D'où viennent les offres ?", answer: "Elles viennent de France Travail, de l'APEC, d'Adzuna et des pages carrières des entreprises. Rebond les met à jour chaque jour et retire les doublons." },
  { question: "Pourquoi créer un compte ?", answer: "Le compte débloque toutes vos offres compatibles et garde votre recherche. Il adapte aussi votre CV à l'offre qui vous plaît." },
];
/**
 * Lecture du profil : les deux premières lignes passent à « fait » à ces moments, la dernière quand le profil est lu.
 * L'étape dure au moins LOADING_MIN_MS pour que la progression reste lisible même si la réponse arrive vite.
 */
const LOADING_MARKS = [0, 1300];
const LOADING_MIN_MS = 2600;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

/** Photo LinkedIn, ou initiales si elle manque ou ne charge pas. */
function Avatar({ photo, name }: { photo: string | null; name: string }) {
  const [broken, setBroken] = useState(false);
  if (photo && !broken) return <img className="olp-avatar" src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  return <span className="olp-avatar" aria-hidden="true">{initials(name) || <UserRound size={18} />}</span>;
}

const formatCount = (value: number) => value.toLocaleString("fr-FR");

/** Nombre réel d'offres en ligne ; la constante de repli prend le relais si la requête échoue. null tant qu'elle charge. */
function useLiveTotal(): number | null {
  const { data, isError } = useQuery<{ totalActiveJobs?: number }>({
    queryKey: ["/api/public/job-pool-stats"],
    staleTime: 10 * 60 * 1000,
  });
  const total = data?.totalActiveJobs;
  if (typeof total === "number" && total > 0) return total;
  return data !== undefined || isError ? LIVE_TOTAL_FALLBACK : null;
}

/** Remonte au formulaire et place le curseur dans son premier champ. */
function goToForm() {
  const start = document.getElementById("olp-start");
  if (!start) return;
  start.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
  start.querySelector<HTMLElement>(".olp-input")?.focus({ preventScroll: true });
}

export default function OffersLeadLanding({ onOpenLogin, onOpenRegister }: PublicActions) {
  const liveTotal = useLiveTotal();
  useEffect(() => { capture("offers_lead_viewed"); }, []);
  return (
    <div className="olp-page">
      <SEO
        title="Les offres d'emploi qui correspondent à votre parcours"
        description="Transmettez-nous votre profil LinkedIn. Rebond en déduit le poste que vous visez et vous montre les offres en ligne aujourd'hui autour de chez vous, de la plus à la moins compatible."
        languageOverride="fr"
        noindex
      />
      <style>{`
        .olp-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--lime:#dff1c9;--paper:#fbf8f1;--line:#dbe3d5;--soft:#526a59;min-height:100dvh;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
        .olp-page *{box-sizing:border-box}
        /* Haut de page : même construction que /analyse-cv (cvla-main / cvla-hero). Les cartes remontent
           sur le bas du bandeau vert grâce à la marge négative de .olp-hero. */
        .olp-main{position:relative;z-index:2;max-width:1200px;margin:0 auto;padding:56px 24px 0}
        .olp-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;align-items:stretch;margin-top:-116px}
        .olp-card{background:#fffdf8;border:1px solid #d8e1d0;border-radius:22px;padding:24px;box-shadow:0 20px 50px rgba(18,61,40,.1);display:flex;flex-direction:column;gap:16px;min-width:0}
        .olp-checks{grid-column:1;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 14px;margin:16px 10px 0;padding:0;list-style:none;color:var(--ink);font-size:12px;line-height:18px}
        .olp-checks li{display:inline-flex;align-items:center;gap:6px}.olp-checks svg{color:var(--green);flex:none}
        .olp-steps{display:flex;justify-content:center;gap:14px;margin:0;font-size:13px;font-weight:700;color:#7b8c7e}
        .olp-steps .on{color:var(--green)}.olp-steps .done{color:var(--ink)}
        .olp-steps button{border:0;background:none;padding:0;font:inherit;color:var(--ink);text-decoration:underline;text-decoration-color:#9fb59f;text-underline-offset:3px;cursor:pointer}
        .olp-steps button:hover{color:var(--green)}
        .olp-steps button:focus-visible{outline:3px solid #9fc792;outline-offset:2px;border-radius:4px}
        .olp-modes{display:flex;gap:6px;padding:4px;background:#eef3ea;border-radius:999px}
        .olp-modes button{flex:1;border:0;background:transparent;border-radius:999px;padding:9px 12px;font:inherit;font-size:14px;font-weight:600;color:#5d6f60;cursor:pointer}
        .olp-modes button.active{background:var(--green);color:#fff}
        .olp-modes button:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
        .olp-form{display:grid;gap:12px}
        .olp-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .olp-field{display:grid;gap:6px;min-width:0;font-size:13px;font-weight:600;color:var(--soft)}
        .olp-input{width:100%;min-width:0;border:1px solid #cfdac8;border-radius:12px;background:#fff;padding:12px 14px;font:inherit;font-size:15px;font-weight:500;color:var(--ink)}
        .olp-input:focus{outline:none;border-color:var(--green);box-shadow:0 0 0 3px rgba(45,147,38,.15)}
        select.olp-input{appearance:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23526a59' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center;padding-right:36px;cursor:pointer}
        .olp-cta{display:inline-flex;width:100%;height:52px;align-items:center;justify-content:center;gap:8px;border:0;border-radius:14px;background:var(--green);color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 7px 16px rgba(45,147,38,.2);transition:background-color .15s}
        .olp-cta:hover{background:#247a1f}.olp-cta:disabled{opacity:.55;cursor:not-allowed}
        .olp-cta:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
        /* Étape 1 : un seul rythme vertical ; si la carte de droite est plus haute, le surplus va en haut et en bas, pas entre les blocs. */
        .olp-card--find{justify-content:center;gap:20px}
        .olp-card--find .olp-steps{margin-top:-8px}
        .olp-sources .cvseo-score-heading{max-width:none}
        .olp-title{margin:0 0 2px;text-align:center;font-size:24px;font-weight:400;line-height:1.25;letter-spacing:-.03em;color:var(--deep)}
        .olp-person{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:#fff}
        .olp-person b{display:block;font-size:15px;color:var(--deep)}.olp-person small{font-size:13px;color:var(--soft)}
        .olp-person>svg{margin-left:auto;color:var(--green)}
        .olp-avatar{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:50%;background:var(--lime);color:var(--ink);font-weight:800;font-size:14px}
        img.olp-avatar{object-fit:cover}
        .olp-person>div{min-width:0}.olp-person small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        /* Profils trouvés : même liste que l'estimation de salaire (sla-results). */
        .olp-results{background:#fff;border:1px solid #d6e0d0;border-radius:16px;overflow:hidden auto;max-height:300px;box-shadow:0 14px 34px rgba(18,61,40,.12)}
        .olp-results-head{margin:0;padding:9px 14px;font-size:12px;color:#6a7d6e;background:#f6f8f3;border-bottom:1px solid #e3e9de}
        .olp-option{display:flex;align-items:center;gap:12px;width:100%;min-width:0;text-align:left;background:#fff;border:0;border-bottom:1px solid #edf1ea;padding:11px 14px;cursor:pointer;font:inherit;color:inherit}
        .olp-option:last-child{border-bottom:0}.olp-option:hover,.olp-option:focus-visible{background:#f1f8eb;outline:none}
        .olp-option[aria-selected=true]{background:#f1f8eb;box-shadow:inset 3px 0 0 var(--green)}
        .olp-option-text{display:flex;flex-direction:column;min-width:0;flex:1}
        .olp-option-text strong{font-size:14px;color:#191919;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .olp-option-text em{font-size:12px;font-style:normal;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .olp-option-text small{font-size:11px;color:#8a929c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .olp-hint{margin:0;font-size:13px;color:#6b7d6e;line-height:1.5}
        .olp-error{margin:0;color:#a5432a;font-size:14px;line-height:1.45}
        .olp-spin{animation:olp-spin .9s linear infinite}
        .olp-h3{margin:0;font-size:18px;font-weight:800;color:var(--deep);outline:none}
        .olp-cap{margin:0;font-size:13px;line-height:1.45;color:#6b7d6e}
        .olp-load{display:grid;gap:16px;margin:auto 0}
        .olp-bar{height:8px;border-radius:99px;background:#e6ede0;overflow:hidden}
        .olp-bar i{display:block;height:100%;border-radius:99px;background:var(--green);transition:width .9s ease-out}
        .olp-load ul{list-style:none;margin:0;padding:0;display:grid;gap:12px;font-size:15px}
        .olp-load li{display:flex;align-items:center;gap:10px;color:var(--soft)}
        .olp-load li i{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--line);color:#fff}
        .olp-load li.ok{color:var(--ink)}.olp-load li.ok i{background:var(--green);border-color:var(--green)}
        .olp-load li.now{color:var(--ink);font-weight:700}.olp-load li.now i{border-color:var(--green);border-top-color:transparent;animation:olp-spin .9s linear infinite}
        @keyframes olp-spin{to{transform:rotate(360deg)}}
        .olp-confirm{display:flex;flex-direction:column;gap:14px;flex:1}
        .olp-confirm .olp-cta{margin-top:auto}
        .olp-live{text-align:center;justify-content:center}
        .olp-count{display:grid;justify-items:center;gap:4px;padding:6px 0 4px}
        .olp-count strong{font-size:clamp(38px,5vw,52px);font-weight:800;line-height:1;letter-spacing:-.03em;color:var(--green);font-variant-numeric:tabular-nums}
        .olp-count span{font-size:16px;font-weight:700;color:var(--deep)}
        .olp-count small{font-size:14px;color:var(--soft)}.olp-count small b{color:var(--green);font-variant-numeric:tabular-nums}
        .olp-feed{list-style:none;margin:0;padding:0;display:grid;gap:8px;text-align:left}
        .olp-feed li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;font-size:14px;animation:olp-pop .5s ease-out}
        .olp-feed li b{display:block;font-size:15px;color:var(--deep)}.olp-feed li span{color:var(--soft)}
        .olp-feed li em{flex:none;font-style:normal;font-weight:800;font-size:13px;color:var(--green);white-space:nowrap}
        @keyframes olp-pop{from{opacity:0;transform:translateY(-10px) scale(.98)}to{opacity:1;transform:none}}
        /* Sections du bas : classes cvseo de /analyse-cv (CvLeadSeoSections.css). Ici elles sont déjà pleine largeur. */
        .olp-page .cvseo{width:auto;margin-left:0;margin-top:40px}
        .olp-gains{flex:1.15}
        .olp-band-white{background:#fff}.olp-band-beige{background:#f9f8f4}
        .olp-band-beige .cvseo-faq-item{background:#fff}
        .olp-reviews-section{display:flex;flex-direction:column;gap:40px}
        .olp-rating{display:flex;align-items:center;gap:14px}
        .olp-rating strong{font-size:44px;font-weight:800;line-height:1;letter-spacing:-.03em;color:var(--deep)}
        .olp-rating>span{display:grid;gap:2px;font-size:14px;color:var(--soft)}
        .olp-stars{color:#e8a317;font-size:18px;letter-spacing:2px}
        .olp-reviews{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:0;padding:0;list-style:none}
        .olp-reviews li{display:flex;flex-direction:column;gap:12px;padding:26px;border:1px solid #e3e8df;border-radius:20px;background:#f9f8f6}
        .olp-reviews blockquote{margin:0;font-size:16px;line-height:1.6;color:#2c3a2e}
        .olp-reviews blockquote.clamped{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
        .olp-more{align-self:flex-start;border:0;background:none;padding:0;font:inherit;font-size:14px;font-weight:700;color:#24791f;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
        .olp-author{display:flex;align-items:center;gap:10px;margin-top:auto;font-size:14px;color:var(--soft)}
        .olp-author b{display:block;font-size:15px;color:var(--deep)}
        .olp-link{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;font-size:17px;font-weight:700;color:#24791f}
        .olp-link:hover{color:#0b280a}
        .olp-more:focus-visible,.olp-link:focus-visible{outline:3px solid #9fc792;outline-offset:2px;border-radius:4px}
        .olp-page .cvseo-button{gap:8px}
        @media(min-width:901px){.olp-hero>.olp-card:first-child{grid-column:1;grid-row:1}.olp-live{grid-column:2;grid-row:1}.olp-checks{grid-row:2}}
        /* Le titre passe à trois lignes plus tôt : les cartes descendent un peu pour laisser le sous-titre lisible. */
        @media(max-width:1100px){.olp-hero{margin-top:-92px}}
        @media(max-width:900px){.olp-hero{grid-template-columns:minmax(0,680px);justify-content:center;margin-top:-86px}.olp-live{order:2;margin-top:24px}.olp-reviews{grid-template-columns:1fr}}
        @media(max-width:520px){.olp-main{padding:20px 15px 0}.olp-hero{margin-top:-72px}.olp-card{padding:18px}.olp-fields{grid-template-columns:1fr}.olp-title{font-size:21px}.olp-checks{gap:6px 12px}.olp-reviews li{padding:22px}.olp-rating strong{font-size:38px}}
        @media(prefers-reduced-motion:reduce){.olp-feed li,.olp-load li.now i,.olp-spin{animation:none}.olp-bar i,.olp-cta{transition:none}}
      `}</style>
      <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />
      <MarketingPageHero
        maxWidth={1200}
        dense
        title={"Quelles offres d'emploi actuellement en ligne correspondent à votre parcours\u00a0?"}
        titleTestId="title-offers-lead"
        subtitle="Transmettez-nous votre profil LinkedIn. On en déduit le poste que vous visez et on vous montre les offres ouvertes aujourd'hui autour de chez vous."
      />
      <main id="main-content">
        <div className="olp-main">
          <div className="olp-hero" id="olp-start">
            <ProfileCard />
            <LiveOffers baseTotal={liveTotal} />
            <ul className="olp-checks">
              {HERO_CHECKS.map((check) => <li key={check}><Check size={16} aria-hidden="true" />{check}</li>)}
            </ul>
          </div>
        </div>
        <div className="cvseo">
          <Sources total={liveTotal} />
          <section className="cvseo-section cvseo-steps" aria-labelledby="olp-steps-title" data-testid="offers-lead-steps">
            <div className="cvseo-section-heading">
              <div className="cvseo-eyebrow">COMMENT ÇA MARCHE</div>
              <h2 id="olp-steps-title">Vos offres en trois étapes</h2>
            </div>
            <div className="cvseo-step-list">
              {STEPS.map((step, index) => (
                <div className="cvseo-step" key={step.title}>
                  <span className="cvseo-step-number">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <span>{step.text}</span>
                </div>
              ))}
            </div>
            <button type="button" className="cvseo-button" onClick={goToForm} data-testid="offers-lead-steps-cta">
              Trouver mes offres <ArrowRight size={17} aria-hidden="true" />
            </button>
          </section>
          <section className="cvseo-section cvseo-ats" aria-labelledby="olp-gains-title" data-testid="offers-lead-gains">
            <div className="cvseo-ats-copy">
              <div className="cvseo-eyebrow">EN 1 MINUTE</div>
              <h2 id="olp-gains-title">Ce que vous obtenez en 1&nbsp;minute</h2>
              <p>Rebond fait le tri à votre place parmi toutes les offres en ligne. Il ne vous reste qu'à choisir celles qui vous donnent envie.</p>
            </div>
            <div className="cvseo-error-list olp-gains">
              <h3>Ce que Rebond fait pour vous</h3>
              {GAINS.map((gain, index) => (
                <div className="cvseo-error" key={gain.title}>
                  <span className="cvseo-error-number">{index + 1}</span>
                  <div>
                    <span className="cvseo-error-title">{gain.title}</span>
                    <span className="cvseo-error-description">{gain.text}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <OffersLeadReportPreview />
          <Reviews />
          <section className="cvseo-section cvseo-faq olp-band-beige" aria-labelledby="olp-faq-title" data-testid="offers-lead-faq">
            <div className="cvseo-faq-heading">
              <div className="cvseo-eyebrow">QUESTIONS FRÉQUENTES</div>
              <h2 id="olp-faq-title">Vos questions avant de lancer la recherche</h2>
            </div>
            <div className="cvseo-faq-list">
              {FAQS.map(({ question, answer }) => (
                <div className="cvseo-faq-item" key={question}><h3>{question}</h3><span>{answer}</span></div>
              ))}
            </div>
          </section>
          <section className="cvseo-section cvseo-final olp-band-white" aria-labelledby="olp-final-title">
            <div className="cvseo-final-panel">
              <div className="cvseo-final-copy">
                <h2 id="olp-final-title">Vos offres vous attendent</h2>
                <p>Gratuit, en 1 minute, avec votre seul profil LinkedIn.</p>
              </div>
              <button type="button" className="cvseo-button" onClick={goToForm} data-testid="offers-lead-back-to-form">
                Trouver mes offres <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </main>
      <MarketingFooter onOpenRegister={onOpenRegister} />
    </div>
  );
}

/**
 * Carte de gauche : retrouver le profil LinkedIn (par nom, avec la liste des profils trouvés, ou par lien),
 * lire le parcours, confirmer la recherche. Même parcours de recherche que l'estimation de salaire.
 */
function ProfileCard() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("find");
  const [findMode, setFindMode] = useState<FindMode>("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [searchState, setSearchState] = useState<SearchState>("idle");
  const [results, setResults] = useState<OffersLeadFound[]>([]);
  const [message, setMessage] = useState("");
  // Profil à lire : identifiant choisi dans la liste ou lien collé. Le profil choisi s'affiche pendant la lecture.
  const [source, setSource] = useState("");
  const [chosen, setChosen] = useState<OffersLeadFound | null>(null);
  const [profile, setProfile] = useState<OffersLeadProfile | null>(null);
  const [done, setDone] = useState(0);
  const [role, setRole] = useState("");
  const [city, setCity] = useState("");
  const [distance, setDistance] = useState<Distance>(30);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const findTitleRef = useRef<HTMLHeadingElement>(null);
  const chosenRef = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);

  // Lecture du profil : les lignes avancent pendant l'appel, l'étape 2 s'ouvre une fois le profil lu.
  useEffect(() => {
    if (step !== "loading" || !source) return;
    const controller = new AbortController();
    const timers = LOADING_MARKS.map((at, index) => window.setTimeout(() => setDone(index + 1), at));
    const minimum = new Promise((resolve) => timers.push(window.setTimeout(resolve, LOADING_MIN_MS)));
    Promise.all([readOffersProfile(source, controller.signal), minimum]).then(([read]) => {
      capture("offers_lead_profile_read", { experiences: read.experiences, has_position: Boolean(read.position), has_city: Boolean(read.city) });
      setProfile(read);
      setRole(read.position);
      setCity(read.city);
      setStep("confirm");
    }, (error) => {
      if (controller.signal.aborted) return;
      capture("offers_lead_profile_failed", { status: error instanceof OffersLeadRequestError ? error.status : 0 });
      setMessage(error instanceof Error && error.message ? error.message : "La lecture de votre profil n’a pas abouti. Réessayez dans quelques instants.");
      setStep("find");
    });
    return () => {
      controller.abort();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [step, source]);

  // À chaque changement d'étape, le focus suit le nouveau titre pour les lecteurs d'écran.
  // De retour à l'étape 1, il revient sur le profil choisi, sinon sur le titre de la carte.
  useEffect(() => {
    if (step !== "find") { headingRef.current?.focus(); return; }
    if (!returning.current) return;
    returning.current = false;
    (chosenRef.current ?? findTitleRef.current)?.focus();
  }, [step]);

  const switchMode = (mode: FindMode) => {
    setFindMode(mode);
    setMessage("");
  };

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim() || searchState === "searching") return;
    setSearchState("searching");
    setChosen(null);
    setMessage("");
    capture("offers_lead_search_started");
    try {
      const profiles = await searchOffersProfiles(firstName.trim(), lastName.trim());
      capture("offers_lead_search_succeeded", { count: profiles.length });
      setResults(profiles);
      setSearchState(profiles.length ? "results" : "empty");
    } catch (error) {
      capture("offers_lead_search_failed", { status: error instanceof OffersLeadRequestError ? error.status : 0 });
      setResults([]);
      setSearchState("error");
      setMessage(error instanceof Error && error.message ? error.message : "La recherche n’a pas abouti. Collez l’adresse de votre profil, onglet « Par lien ».");
    }
  };

  const read = (target: string, found: OffersLeadFound | null) => {
    capture("offers_lead_profile_selected", { mode: found ? "name" : "link" });
    setSource(target);
    setChosen(found);
    setProfile(null);
    setMessage("");
    setDone(0);
    setStep("loading");
  };

  const readLink = (event: FormEvent) => {
    event.preventDefault();
    if (profileUrl.trim()) read(profileUrl.trim(), null);
  };

  const backToFind = () => {
    returning.current = true;
    setFindMode(chosen ? "name" : "link");
    setStep("find");
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile || role.trim().length < 2 || city.trim().length < 2 || submitting) return;
    const search = { role: role.trim(), city: city.trim(), distance };
    capture("offers_lead_confirmed", {
      distance, role_changed: search.role !== profile.position, city_changed: search.city !== profile.city,
    });
    saveOffersDraft({ search, profile });
    const id = newOffersLeadId();
    if (startOffersLoading(id)) { setLocation(OFFERS_LEAD_LOADING_PATH); return; }
    // Sans stockage de session, pas de page de chargement : on attend la réponse ici.
    setSubmitting(true);
    setMessage("");
    try {
      const result = await submitOffersResult(id, search, profile);
      capture("offers_lead_completed", { total: result.counts.total, very_compatible: result.counts.veryCompatible, distance });
      setLocation(offersResultPath(result.id));
    } catch (error) {
      capture("offers_lead_failed", { status: error instanceof OffersLeadRequestError ? error.status : 0 });
      setMessage(error instanceof Error && error.message ? error.message : "La recherche de vos offres n’a pas abouti. Réessayez dans un instant.");
      setSubmitting(false);
    }
  };

  const steps = (
    <p className="olp-steps">
      {step === "confirm" ? (
        <button type="button" className="done" onClick={backToFind} aria-label="1 · Votre LinkedIn, revenir à la recherche de votre profil" data-testid="offers-lead-step-linkedin">
          1 · Votre LinkedIn ✓
        </button>
      ) : (
        <span className={step === "find" ? "on" : "done"}>1 · Votre LinkedIn{step === "loading" ? " ✓" : ""}</span>
      )}
      <span className={step === "confirm" ? "on" : ""}>2 · Confirmer</span>
    </p>
  );

  // Pendant la lecture, le profil choisi dans la liste ; une fois lu, le vrai profil.
  const shown = profile
    ? { name: `${profile.firstName} ${profile.lastName}`.trim(), detail: [profile.position, profile.company].filter(Boolean).join(" · ") || profile.headline, photo: profile.photo }
    : chosen && { name: chosen.name, detail: chosen.position, photo: chosen.photo };
  const person = shown && (
    <div className="olp-person" data-testid="offers-lead-person">
      <Avatar photo={shown.photo} name={shown.name} />
      <div><b>{shown.name}</b>{shown.detail && <small>{shown.detail}</small>}</div>
      {step === "confirm" && <Check size={20} aria-label="Profil trouvé" />}
    </div>
  );

  if (step === "loading") {
    const lines = [chosen ? "On a trouvé votre profil" : "On retrouve votre profil", "On lit vos expériences", "On en déduit votre poste et votre ville"];
    return (
      <section className="olp-card" aria-labelledby="olp-loading-title" aria-busy="true">
        {steps}
        {person}
        <div className="olp-load">
          <h2 id="olp-loading-title" className="olp-h3" ref={headingRef} tabIndex={-1}>On lit votre parcours</h2>
          <div className="olp-bar" role="progressbar" aria-label="Lecture du parcours" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((done / lines.length) * 100)}>
            <i style={{ width: `${Math.max(8, (done / lines.length) * 100)}%` }} />
          </div>
          <ul>
            {lines.map((line, index) => {
              const state = index < done ? "ok" : index === done ? "now" : "todo";
              return <li key={line} className={state}><i aria-hidden="true">{state === "ok" && <Check size={13} strokeWidth={3} />}</i>{line}</li>;
            })}
          </ul>
        </div>
        <p className="olp-cap">Quelques secondes. Vous pourrez tout modifier à l'étape suivante.</p>
      </section>
    );
  }

  if (step === "confirm" && profile) {
    const readFrom = profile.experiences > 1 ? `Rebond les a lues dans vos ${profile.experiences} expériences LinkedIn` : "Rebond les a lues sur votre profil LinkedIn";
    return (
      <section className="olp-card" aria-labelledby="olp-confirm-title">
        {steps}
        {person}
        <form className="olp-confirm" onSubmit={confirm}>
          <div>
            <h2 id="olp-confirm-title" className="olp-h3" ref={headingRef} tabIndex={-1}>Confirmez ces informations</h2>
            <p className="olp-cap" style={{ marginTop: 4 }} data-testid="offers-lead-confirm-caption">{readFrom}. Modifiez-les si vous visez autre chose.</p>
          </div>
          <label className="olp-field">Poste recherché
            <input className="olp-input" value={role} onChange={(event) => setRole(event.target.value)} maxLength={120} required data-testid="offers-lead-role" />
          </label>
          <div className="olp-fields">
            <label className="olp-field">Ville
              <input className="olp-input" value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" maxLength={80} required data-testid="offers-lead-city" />
            </label>
            <label className="olp-field">Distance
              <select className="olp-input" value={distance} onChange={(event) => setDistance(Number(event.target.value) as Distance)} data-testid="offers-lead-distance">
                {DISTANCES.map((km) => <option key={km} value={km}>{km} km</option>)}
              </select>
            </label>
          </div>
          <button type="submit" className="olp-cta" disabled={role.trim().length < 2 || city.trim().length < 2 || submitting} data-testid="offers-lead-submit">
            {submitting && <Loader2 size={17} className="olp-spin" aria-hidden="true" />}
            Voir mes offres {!submitting && <ArrowRight size={17} aria-hidden="true" />}
          </button>
          {message && <p className="olp-error" role="alert" data-testid="offers-lead-error">{message}</p>}
        </form>
      </section>
    );
  }

  const searching = searchState === "searching";
  return (
    <section className="olp-card olp-card--find" aria-labelledby="olp-find-title">
      <h2 id="olp-find-title" className="olp-title" ref={findTitleRef} tabIndex={-1}>Transmettez-nous votre profil LinkedIn afin que l'on trouve les offres faites pour vous</h2>
      {steps}
      <div className="olp-modes" role="tablist" aria-label="Retrouver mon profil LinkedIn">
        <button type="button" role="tab" aria-selected={findMode === "name"} className={findMode === "name" ? "active" : ""} onClick={() => switchMode("name")}>Par nom et prénom</button>
        <button type="button" role="tab" aria-selected={findMode === "link"} className={findMode === "link" ? "active" : ""} onClick={() => switchMode("link")}>Par lien</button>
      </div>
      {findMode === "name" ? (
        <form className="olp-form" onSubmit={search}>
          <div className="olp-fields">
            <input className="olp-input" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Prénom" aria-label="Prénom" autoComplete="given-name" maxLength={60} data-testid="offers-lead-first-name" />
            <input className="olp-input" value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Nom" aria-label="Nom" autoComplete="family-name" maxLength={60} data-testid="offers-lead-last-name" />
          </div>
          <button type="submit" className="olp-cta" disabled={!firstName.trim() || !lastName.trim() || searching} data-testid="offers-lead-search">
            {searching ? <Loader2 size={17} className="olp-spin" aria-hidden="true" /> : <Search size={17} aria-hidden="true" />}
            {searching ? "Recherche de votre profil…" : "Trouver mon profil"}
          </button>
          {searchState === "results" && (
            <div className="olp-results" role="listbox" aria-label="Profils trouvés" data-testid="offers-lead-results">
              <p className="olp-results-head">Lequel est le vôtre ? ({results.length} profil{results.length > 1 ? "s" : ""})</p>
              {results.map((found) => {
                const selected = chosen?.publicIdentifier === found.publicIdentifier;
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    key={found.publicIdentifier}
                    ref={selected ? chosenRef : undefined}
                    className="olp-option"
                    onClick={() => read(found.publicIdentifier, found)}
                    data-testid={`offers-lead-result-${found.publicIdentifier}`}
                  >
                    <Avatar photo={found.photo} name={found.name} />
                    <span className="olp-option-text">
                      <strong>{found.name}</strong>
                      {found.position && <em>{found.position}</em>}
                      {found.location && <small>{found.location}</small>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {searchState === "empty" && <p className="olp-hint" data-testid="offers-lead-empty">Aucun profil public ne porte ce nom. Essayez avec l’adresse de votre profil, onglet « Par lien ».</p>}
        </form>
      ) : (
        <form className="olp-form" onSubmit={readLink}>
          <input className="olp-input" inputMode="url" value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} placeholder="https://linkedin.com/in/votre-profil" aria-label="Adresse de votre profil LinkedIn" autoComplete="url" data-testid="offers-lead-url" />
          <button type="submit" className="olp-cta" disabled={!profileUrl.trim()} data-testid="offers-lead-search">
            Trouver mon profil <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      )}
      {message && <p className="olp-error" role="alert" data-testid="offers-lead-error">{message}</p>}
    </section>
  );
}

type FeedItem = { key: string; title: string; place: string; href: string };

/** Cartes visibles dans le fil à la fois (purement visuel, pas une donnée). */
const LIVE_FEED_VISIBLE = 3;
/** 60-120 s : assez espacé pour un fil « en direct », sans solliciter le serveur à chaque rendu. */
const LIVE_FEED_REFETCH_MS = 90_000;

function addedWindowLabel(hours: number): string {
  if (hours === 24) return "ces dernières 24 h";
  if (hours === 1) return "cette dernière heure";
  if (hours > 0 && hours % 24 === 0) return `ces ${hours / 24} derniers jours`;
  return `ces dernières ${hours} h`;
}

function feedItem(offer: OffersLeadLatestOffer, ordinal: number): FeedItem {
  return {
    key: `${offer.id}-${ordinal}`,
    title: offer.title,
    place: offer.city ? `${offer.company} · ${offer.city}` : offer.company,
    href: `/emploi/o/${encodeURIComponent(offer.id)}`,
  };
}

/**
 * Carte de droite : le vrai nombre d'offres en ligne, qui monte depuis zéro à l'arrivée, puis les
 * vraies dernières offres ajoutées au pool (GET /api/public/offers-lead/latest). Les cartes déjà
 * reçues apparaissent une à une puis défilent en boucle sur elles-mêmes — jamais d'offre inventée.
 * Si la requête échoue, le fil et le nombre d'ajouts restent masqués (le compteur garde son repli).
 */
function LiveOffers({ baseTotal }: { baseTotal: number | null }) {
  const [shown, setShown] = useState<number | null>(null);
  const { data: latest, isError: latestError } = useQuery<OffersLeadLatest>({
    queryKey: ["/api/public/offers-lead/latest"],
    staleTime: 60_000,
    refetchInterval: LIVE_FEED_REFETCH_MS,
  });
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const seenOffersKey = useRef<string | null>(null);

  useEffect(() => {
    if (baseTotal === null) return;
    if (prefersReducedMotion()) { setShown(baseTotal); return; }
    let frame = 0;
    const startedAt = performance.now();
    const countUp = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 1800);
      setShown(Math.round(baseTotal * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(countUp);
    };
    frame = requestAnimationFrame(countUp);
    return () => cancelAnimationFrame(frame);
  }, [baseTotal]);

  const offers = latest?.offers ?? [];
  const offersKey = offers.map((offer) => offer.id).join(",");
  useEffect(() => {
    if (!offersKey || offersKey === seenOffersKey.current) return;
    seenOffersKey.current = offersKey;
    // Les offres les plus récentes s'affichent tout de suite ; le fil fait ensuite défiler les suivantes.
    setFeed(offers.slice(0, LIVE_FEED_VISIBLE).map((offer, index) => feedItem(offer, index)));
    if (prefersReducedMotion() || offers.length <= LIVE_FEED_VISIBLE) return;
    let timer = 0;
    let ordinal = LIVE_FEED_VISIBLE;
    const reveal = () => {
      const offer = offers[ordinal % offers.length];
      setFeed((items) => [feedItem(offer, ordinal), ...items].slice(0, LIVE_FEED_VISIBLE));
      ordinal += 1;
      timer = window.setTimeout(reveal, 2200 + Math.random() * 600);
    };
    timer = window.setTimeout(reveal, 2500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offersKey]);

  return (
    <aside className="olp-card olp-live" aria-label="Offres en ligne sur Rebond">
      <div className="olp-count">
        <strong style={shown === null ? { visibility: "hidden" } : undefined} data-testid="offers-lead-live-total">
          {formatCount(shown ?? LIVE_TOTAL_FALLBACK)}
        </strong>
        <span>offres en ligne sur Rebond en ce moment</span>
        {latest && !latestError && (
          <small><b>{formatCount(latest.addedCount)}</b> ajoutées {addedWindowLabel(latest.windowHours)}</small>
        )}
      </div>
      {latest && !latestError && feed.length > 0 && (
        <ul className="olp-feed" aria-live="off">
          {feed.map((item) => (
            <li key={item.key}>
              <Link href={item.href} style={{ display: "contents" }}>
                <div><b>{item.title}</b><span>{item.place}</span></div><em>+1 offre</em>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** Trois vrais avis Google (liste statique : l'aperçu n'a pas de base) et la moyenne de tous les avis publiés. */
function Reviews() {
  const [expanded, setExpanded] = useState<string[]>([]);
  const summary = getPublicGoogleReviewSummary(PUBLIC_GOOGLE_REVIEWS);
  const reviews = REVIEW_IDS.map((id) => PUBLIC_GOOGLE_REVIEWS.find((review) => review.id === id))
    .filter((review): review is typeof PUBLIC_GOOGLE_REVIEWS[number] => Boolean(review));
  const average = summary.averageRating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <section className="cvseo-section olp-band-white olp-reviews-section" aria-labelledby="olp-reviews-title" data-testid="offers-lead-reviews">
      <div className="cvseo-section-heading">
        <div className="cvseo-eyebrow">AVIS GOOGLE</div>
        <h2 id="olp-reviews-title">Ils ont repris leur recherche en main avec Rebond</h2>
        <div className="olp-rating">
          <strong>{average}</strong>
          <span><span className="olp-stars" role="img" aria-label={`${average} sur 5`}>★★★★★</span>Moyenne de {summary.count} avis Google</span>
        </div>
      </div>
      <ul className="olp-reviews">
        {reviews.map((review) => {
          const long = review.quote.length > REVIEW_CLAMP_CHARS;
          const open = expanded.includes(review.id);
          return (
            <li key={review.id}>
              <span className="olp-stars" role="img" aria-label={`${review.rating} étoiles sur 5`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
              <blockquote id={`olp-quote-${review.id}`} className={long && !open ? "clamped" : undefined}>« {review.quote} »</blockquote>
              {long && (
                <button type="button" className="olp-more" aria-expanded={open} aria-controls={`olp-quote-${review.id}`}
                  onClick={() => setExpanded((ids) => open ? ids.filter((id) => id !== review.id) : [...ids, review.id])}>
                  {open ? "Réduire" : "Lire la suite"}
                </button>
              )}
              <div className="olp-author">
                <span className="olp-avatar" aria-hidden="true">{review.initials}</span>
                <div><b>{review.name}</b>Avis Google du {review.date}</div>
              </div>
            </li>
          );
        })}
      </ul>
      <a className="olp-link" href={GOOGLE_ALL_REVIEWS_URL} target="_blank" rel="noopener noreferrer" data-testid="offers-lead-all-reviews">
        Voir tous les avis Google <ArrowRight size={15} aria-hidden="true" />
      </a>
    </section>
  );
}

/** Les sources réelles du pipeline d'offres, en cartes pastel (modèle « Les 4 critères » de /analyse-cv). */
function Sources({ total }: { total: number | null }) {
  // Même source que le compteur du haut, arrondie au millier inférieur : 570 876 → « plus de 570 000 ».
  const rounded = formatCount(Math.floor((total ?? LIVE_TOTAL_FALLBACK) / 1000) * 1000);
  return (
    <section className="cvseo-section cvseo-score olp-sources" aria-labelledby="olp-sources-title" data-testid="offers-lead-sources">
      <div className="cvseo-score-heading">
        <div className="cvseo-eyebrow">LES 4 SOURCES</div>
        <h2 id="olp-sources-title">Rebond.pro agrège plus de {rounded} offres d'emploi</h2>
        <p>Chaque jour, Rebond rassemble les offres de ces quatre sources et retire les doublons. Vous ne lisez chaque offre qu'une fois.</p>
      </div>
      <div className="cvseo-score-cards">
        {SOURCES.map((source) => (
          <div className="cvseo-score-card" key={source.name}>
            <h3>{source.name}</h3>
            <span>{source.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
