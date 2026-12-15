import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent, type RefObject } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { SiLinkedin } from "react-icons/si";
import heroBg from "@assets/hero-bg-banner-1774607937452.jpg";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import { MarketingPageHero } from "@/components/MarketingPageHero";
import MarketingFooter from "@/components/MarketingFooter";
import { MasterclassPromo } from "@/components/MasterclassPromo";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { capture } from "@/lib/posthog";
import type { PublicActions } from "@/lib/publicRoutes";
import {
  claimOffersResult,
  clearPendingOffersClaim,
  CONTRACTS,
  fetchOffersResult,
  filterOffers,
  getPendingOffersClaim,
  newOffersLeadId,
  OffersLeadRequestError,
  offersLinkedinSignupUrl,
  readOffersDraft,
  REMOTE_OPTIONS,
  setPendingOffersClaim,
  submitOffersResult,
  type Contract,
  type RemoteOption,
} from "@/lib/offersLeadApi";
import { hasCompletedMemberSignup } from "@shared/signupJourney";
import {
  OFFERS_LEAD_DISTANCES as DISTANCES,
  OFFERS_LEAD_PATH,
  OFFERS_LEAD_RESULT_ROUTE,
  OFFERS_LEAD_VERY_COMPATIBLE,
  offersResultPath,
  type OffersLeadDistance as Distance,
  type OffersLeadOffer,
  type OffersLeadResult,
} from "@shared/offersLead";

/**
 * Résultats du lead magnet « offres qui correspondent à votre parcours ».
 * Les offres viennent du serveur (GET /api/public/offers-lead/:id). Sans compte rattaché, le serveur
 * n'envoie que les 3 premières : les cartes floutées sont des emplacements sans contenu réel.
 * Créer un compte (LinkedIn ou e-mail) rattache le résultat au retour et ouvre toute la liste.
 */

type GateKind = "apply" | "save";
type Card = { id: string; title: string; company: string; city: string; published: string; score: number; chips: string[]; why: string; url: string | null };
type Gate = { offer: Card; kind: GateKind };

const AGENT_POINTS = [
  "Rebond réécrit votre CV avec les mots-clés de l'offre.",
  "La lettre de motivation est prête à relire.",
  "Chaque candidature part dans votre suivi.",
];
const SALARY_POINTS = [
  "Une fourchette calculée sur votre parcours.",
  "Les atouts qui font monter votre salaire.",
  "Ce qu'il vous manque pour viser plus haut.",
];
const DAY_MS = 86_400_000;

function published(iso: string | null): string {
  const time = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(time)) return "";
  const days = Math.floor((Date.now() - time) / DAY_MS);
  if (days <= 0) return "publiée aujourd'hui";
  if (days === 1) return "publiée hier";
  return `publiée il y a ${days} jours`;
}

function toCard(offer: OffersLeadOffer): Card {
  return {
    id: offer.id, title: offer.title, company: offer.company, city: offer.city, published: published(offer.postedAt),
    score: offer.score, chips: [offer.contract, offer.salary, offer.remote].filter((chip): chip is string => Boolean(chip)),
    why: offer.why, url: offer.url,
  };
}

/** Rattacher le résultat tout de suite, sauf pendant la fin d'une inscription (choix du profil). */
function claimReady(account: unknown): boolean {
  if (hasCompletedMemberSignup(account)) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    return sessionStorage.getItem("signupPersonaPending") !== "true" && sessionStorage.getItem("newlyRegistered") !== "true"
      && params.get("signupPersona") !== "1" && params.get("new") !== "1";
  } catch { return true; }
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

export default function OffersLeadResult({ onOpenLogin, onOpenRegister }: PublicActions) {
  const [, params] = useRoute<{ id: string }>(OFFERS_LEAD_RESULT_ROUTE);
  const id = params?.id ?? "";
  const auth = useAuth();
  const owner = auth.isAuthenticated ? String((auth.user as any)?.id ?? "") : null;
  const scope = `${owner ?? "anonymous"}:${id}`;
  const [state, setState] = useState<{ scope: string; result: OffersLeadResult | null; error: string }>({ scope: "", result: null, error: "" });
  const [unlocking, setUnlocking] = useState(false);
  const [claimError, setClaimError] = useState("");
  const claimed = useRef("");
  const current = state.scope === scope ? state : null;
  const result = current?.result ?? null;

  useEffect(() => {
    if (auth.isLoading) return;
    const controller = new AbortController();
    fetchOffersResult(id, controller.signal)
      .then(next => setState({ scope, result: next, error: "" }))
      .catch(cause => {
        if (controller.signal.aborted) return;
        setState({ scope, result: null, error: cause instanceof OffersLeadRequestError && cause.status === 404 ? "missing" : cause instanceof Error ? cause.message : "" });
      });
    return () => controller.abort();
  }, [id, scope, auth.isLoading]);

  useEffect(() => {
    if (result) capture("offers_lead_result_viewed", {
      locked: !result.unlocked, total: result.counts.total, very_compatible: result.counts.veryCompatible,
      hidden: result.hidden, distance: result.search.distance,
    });
  }, [result?.id, result?.unlocked]);

  const claim = useCallback(async () => {
    if (!owner || !result || result.unlocked || claimed.current === scope) return;
    claimed.current = scope;
    setUnlocking(true);
    setClaimError("");
    try {
      const full = await claimOffersResult(id);
      setState({ scope, result: full, error: "" });
      clearPendingOffersClaim();
      capture("offers_lead_unlocked", { total: full.counts.total });
    } catch {
      claimed.current = "";
      setClaimError("Vos offres n'ont pas pu être débloquées. Réessayez dans un instant.");
      capture("offers_lead_claim_failed");
    } finally { setUnlocking(false); }
  }, [owner, result, scope, id]);

  // Retour d'inscription : le résultat en attente se rattache tout seul au nouveau compte.
  useEffect(() => {
    if (owner && result && !result.unlocked && getPendingOffersClaim() === id && claimReady(auth.user)) void claim();
  }, [owner, result, id, auth.user, claim]);

  /**
   * Débloquer depuis le bloc flouté ou la fenêtre d'inscription. Connecté : rattachement direct.
   * Sinon le lien LinkedIn suit son cours (OAuth) et l'e-mail ouvre l'inscription ; au retour, la page
   * retrouve le déblocage en attente.
   */
  const unlock = (via: "linkedin" | "email", from: string, event?: MouseEvent) => {
    setPendingOffersClaim(id);
    capture("offers_lead_unlock_clicked", { via, from, signed_in: Boolean(owner) });
    if (owner) { event?.preventDefault(); void claim(); return; }
    try { sessionStorage.setItem("signupReturnTo", offersResultPath(id)); } catch { /* stockage facultatif */ }
    if (via === "email") onOpenRegister();
  };

  return <div className="ofr-page">
    <SEO title="Vos offres d'emploi" description="Les offres en ligne aujourd'hui qui correspondent à votre parcours." languageOverride="fr" noindex />
    <style>{CSS}</style>
    <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />
    {result ? <Results key={result.id} result={result} signedIn={Boolean(owner)} unlocking={unlocking} claimError={claimError}
      onRetryClaim={() => void claim()} onUnlock={unlock} />
      : <main id="main-content" className="ofr-main ofr-main--status">
        {current?.error ? <section className="ofr-missing" role="alert">
          <h1>{current.error === "missing" ? "Ces résultats ont expiré" : "Vos offres ne s'ouvrent pas pour le moment"}</h1>
          <p>{current.error === "missing"
            ? "Sans compte, vos résultats restent ouverts 7 jours. Relancez la recherche pour voir les offres du jour."
            : current.error}</p>
          <Link className="ofr-btn" href={OFFERS_LEAD_PATH}>Relancer la recherche</Link>
        </section> : <p className="ofr-wait" role="status"><Loader2 size={22} className="animate-spin" aria-hidden="true" />Ouverture de vos offres…</p>}
      </main>}
    <MarketingFooter onOpenRegister={onOpenRegister} />
  </div>;
}

function Results({ result, signedIn, unlocking, claimError, onRetryClaim, onUnlock }: {
  result: OffersLeadResult;
  signedIn: boolean;
  unlocking: boolean;
  claimError: string;
  onRetryClaim: () => void;
  onUnlock: (via: "linkedin" | "email", from: string, event?: MouseEvent) => void;
}) {
  const [, setLocation] = useLocation();
  const { search, counts, unlocked, hidden } = result;
  const [role, setRole] = useState(search.role);
  const [city, setCity] = useState(search.city);
  const [distance, setDistance] = useState<Distance>(search.distance);
  const [contract, setContract] = useState<Contract>("Tous contrats");
  const [remote, setRemote] = useState<RemoteOption>("Possible");
  const [refining, setRefining] = useState(false);
  const [refineError, setRefineError] = useState("");
  const [gate, setGate] = useState<Gate | null>(null);
  const gateOpener = useRef<HTMLElement | null>(null);

  const offers = filterOffers(result.offers, contract, remote).map(toCard);
  const rank = new Map(result.offers.map((offer, index) => [offer.id, index + 1]));
  const linkedinUrl = offersLinkedinSignupUrl(result.id);
  const title = counts.total === 0
    ? `Aucune offre pour ${search.role} autour de ${search.city} aujourd'hui`
    : `${counts.capped ? "Plus de " : ""}${plural(counts.total, "offre", "offres")} pour ${search.role} autour de ${search.city}`;
  const subtitle = counts.total === 0
    ? "Élargissez la distance ou essayez un intitulé proche."
    : counts.veryCompatible > 0
      ? `Dont ${counts.veryCompatible} très compatible${counts.veryCompatible > 1 ? "s" : ""} avec votre parcours.`
      : "Élargissez la distance pour trouver des offres plus proches de votre parcours.";

  // Poste, ville ou distance modifiés : nouvelle recherche, nouveaux résultats.
  const refine = async (input: { role: string; city: string; distance: Distance }) => {
    const wanted = { role: input.role.trim(), city: input.city.trim(), distance: input.distance };
    if (refining || wanted.role.length < 2 || wanted.city.length < 2) return;
    if (wanted.role === search.role && wanted.city === search.city && wanted.distance === search.distance) return;
    setRefining(true);
    setRefineError("");
    capture("offers_lead_refined", { distance: wanted.distance, role_changed: wanted.role !== search.role, city_changed: wanted.city !== search.city });
    try {
      const draft = readOffersDraft();
      const refined = await submitOffersResult(newOffersLeadId(), wanted, draft?.profile ?? null);
      setLocation(offersResultPath(refined.id), { replace: true });
    } catch (error) {
      setRefineError(error instanceof Error && error.message ? error.message : "La recherche de vos offres n’a pas abouti. Réessayez dans un instant.");
      setRefining(false);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void refine({ role, city, distance }); };

  const act = (offer: Card, kind: GateKind, action: string) => {
    capture("offers_lead_offer_clicked", { action, rank: rank.get(offer.id) ?? 0, score: offer.score, locked: !unlocked });
    if (unlocked && offer.url) { window.open(offer.url, "_blank", "noopener"); return; }
    gateOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setGate({ offer, kind });
  };
  const card = (offer: Card | undefined) => offer && <OfferCard key={offer.id} offer={offer} onAct={act} />;
  const locked: Card[] = result.locked.map((item) => ({
    id: item.id, title: search.role, company: "Offre réservée aux membres", city: search.city, published: "",
    score: item.score, chips: [], why: "", url: null,
  }));

  return (
    <>
      <MarketingPageHero
        maxWidth={1120}
        dense
        eyebrow="Vos offres"
        title={title}
        titleTestId="title-offers-lead-result"
        subtitle={subtitle}
      />
      <main id="main-content" className="ofr-main">
        <form className="ofr-filters" aria-label="Affiner mes offres" aria-busy={refining} onSubmit={submit}>
          <label className="ofr-field">Poste
            <input className="ofr-input" value={role} onChange={(event) => setRole(event.target.value)} maxLength={120} data-testid="offers-result-role" />
          </label>
          <label className="ofr-field">Ville
            <input className="ofr-input" value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" maxLength={80} data-testid="offers-result-city" />
          </label>
          <label className="ofr-field ofr-field--s">Distance
            <select className="ofr-input" value={distance} data-testid="offers-result-distance" onChange={(event) => {
              const km = Number(event.target.value) as Distance;
              setDistance(km);
              void refine({ role, city, distance: km });
            }}>
              {DISTANCES.map((km) => <option key={km} value={km}>{km} km</option>)}
            </select>
          </label>
          <label className="ofr-field ofr-field--s">Contrat
            <select className="ofr-input" value={contract} onChange={(event) => setContract(event.target.value as Contract)} data-testid="offers-result-contract">
              {CONTRACTS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="ofr-field ofr-field--s">Télétravail
            <select className="ofr-input" value={remote} onChange={(event) => setRemote(event.target.value as RemoteOption)} data-testid="offers-result-remote">
              {REMOTE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <button type="submit" className="sr-only" disabled={refining}>Mettre à jour mes offres</button>
        </form>

        <div className="ofr-list" aria-busy={refining}>
          {refineError && <p className="ofr-empty" role="alert">{refineError}</p>}
          {claimError && <p className="ofr-empty" role="alert">{claimError} <button type="button" className="ofr-link" onClick={onRetryClaim}>Réessayer</button></p>}
          {offers.length === 0 && result.offers.length > 0 && <p className="ofr-empty" role="status">Élargissez le contrat ou le télétravail pour retrouver vos offres.</p>}
          {card(offers[0])}
          {card(offers[1])}
          <section className="ofr-promo" aria-labelledby="ofr-agent-title" style={{ backgroundImage: `url(${heroBg})` }}>
            <div>
              <h2 id="ofr-agent-title">Postulez plus vite, avec un dossier fait pour chaque offre<span>Un CV et une lettre adaptés à chaque offre, en un clic.</span></h2>
              <ul>{AGENT_POINTS.map((point) => <li key={point}><Check aria-hidden="true" />{point}</li>)}</ul>
              <a className="ofr-promo-cta" href="/fonctionnalites/agent-candidature" target="_blank" rel="noopener">Adapter mon CV à une offre <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
            <div className="ofr-mock" aria-hidden="true">
              <b>Adapter mon CV</b>
              <span>Chef de projet digital · Groupe SEB</span>
              <i style={{ width: "92%" }} />
              <small>CV adapté · 92 % de compatibilité</small>
            </div>
          </section>
          {card(offers[2])}
          <MasterclassPromo question="Décrochez l'entretien, puis le poste" answer="Rebond vous aide à y voir plus clair." />
          {unlocked && offers.slice(3).map((offer) => card(offer))}
          {!unlocked && hidden > 0 && <div className="ofr-locked">
            <div className="ofr-locked-blur" aria-hidden="true" ref={(element) => { element?.setAttribute("inert", ""); }}>
              {locked.map((offer) => <OfferCard key={offer.id} offer={offer} preview />)}
            </div>
            <div className="ofr-unlock">
              <h2>{hidden > 1 ? `${hidden} autres offres vous attendent` : "1 autre offre vous attend"}</h2>
              <p>Créez votre compte gratuit pour toutes les voir, les enregistrer et postuler.</p>
              {signedIn
                ? <button type="button" className="ofr-btn" disabled={unlocking} onClick={(event) => onUnlock("linkedin", "locked", event)} data-testid="offers-result-unlock-account">
                  {unlocking ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : null}{unlocking ? "Ouverture de vos offres…" : "Voir toutes mes offres"}
                </button>
                : <a className="ofr-btn" href={linkedinUrl} onClick={(event) => onUnlock("linkedin", "locked", event)} data-testid="offers-result-unlock-linkedin"><SiLinkedin aria-hidden="true" /> Continuer avec LinkedIn</a>}
            </div>
          </div>}
          <section className="ofr-promo" aria-labelledby="ofr-salary-title" style={{ backgroundImage: `url(${heroBg})` }}>
            <div>
              <h2 id="ofr-salary-title">Savez-vous ce que vous valez sur le marché ?<span>Gratuit, à partir de votre CV ou de votre LinkedIn.</span></h2>
              <ul>{SALARY_POINTS.map((point) => <li key={point}><Check aria-hidden="true" />{point}</li>)}</ul>
              <a className="ofr-promo-cta" href="/estimation-salaire" target="_blank" rel="noopener">Estimer mon salaire <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
            <div className="ofr-pay" aria-hidden="true">
              <strong>50 – 54 k€</strong>
              <span>brut par an</span>
              <small>Exemple</small>
            </div>
          </section>
        </div>
      </main>
      <SignupGate gate={gate} hidden={hidden} linkedinUrl={linkedinUrl} returnFocus={gateOpener} onClose={() => setGate(null)}
        onLinkedin={(event) => onUnlock("linkedin", gate?.kind === "save" ? "gate_save" : "gate_apply", event)}
        onEmail={() => { const from = gate?.kind === "save" ? "gate_save" : "gate_apply"; setGate(null); onUnlock("email", from); }} />
    </>
  );
}

/** Une offre : en aperçu flouté, seules les infos de tête sont affichées. */
function OfferCard({ offer, onAct, preview = false }: { offer: Card; onAct?: (offer: Card, kind: GateKind, action: string) => void; preview?: boolean }) {
  const meta = [offer.company, offer.city, offer.published].filter(Boolean).join(" · ");
  const Title = preview ? "h3" : "h2";
  return (
    <article className="ofr-job" data-testid={`offers-result-offer-${offer.id}`}>
      <div className="ofr-job-top">
        <div><Title>{offer.title}</Title><p className="ofr-job-meta">{meta}</p></div>
        <span className={`ofr-score${offer.score < OFFERS_LEAD_VERY_COMPATIBLE ? " ofr-score--mid" : ""}`}>{offer.score} %{preview ? "" : " de compatibilité"}</span>
      </div>
      {offer.chips.length > 0 && <ul className="ofr-chips">{offer.chips.map((chip) => <li key={chip}>{chip}</li>)}</ul>}
      {offer.why && <p className="ofr-why"><b>Pourquoi ça matche :</b> {offer.why}</p>}
      {!preview && onAct && (
        <div className="ofr-actions">
          <button type="button" className="ofr-primary" onClick={() => onAct(offer, "apply", "apply")}>Postuler</button>
          <button type="button" onClick={() => onAct(offer, "apply", "adapt_cv")}>Adapter mon CV</button>
          <button type="button" onClick={() => onAct(offer, "save", "save")}>Enregistrer</button>
        </div>
      )}
    </article>
  );
}

/** Fenêtre qui propose de créer un compte au clic sur Postuler, Adapter mon CV ou Enregistrer. */
function SignupGate({ gate, hidden, linkedinUrl, returnFocus, onClose, onLinkedin, onEmail }: {
  gate: Gate | null;
  hidden: number;
  linkedinUrl: string;
  /** Bouton qui a ouvert la fenêtre : il reprend le focus à la fermeture. */
  returnFocus: RefObject<HTMLElement | null>;
  onClose: () => void;
  onLinkedin: (event: MouseEvent) => void;
  onEmail: () => void;
}) {
  const apply = gate?.kind === "apply";
  return (
    <Dialog open={gate !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="ofr-modal" overlayClassName="bg-[rgba(8,43,27,.6)]" data-testid="offers-result-gate"
        onCloseAutoFocus={(event) => { if (returnFocus.current?.isConnected) { event.preventDefault(); returnFocus.current.focus(); } }}>
        {gate && <>
          <DialogTitle asChild>
            <h2>{apply
              ? `Postulez chez ${gate.offer.company} avec un CV fait pour cette offre`
              : hidden > 0 ? `Gardez cette offre, et les ${hidden} autres` : "Gardez cette offre"}</h2>
          </DialogTitle>
          <DialogDescription className="ofr-modal-text">
            {apply
              ? "Votre compte gratuit adapte votre CV en un clic et range la candidature dans votre suivi."
              : "Votre compte gratuit garde vos offres et vous prévient quand de nouvelles arrivent."}
          </DialogDescription>
          <a className="ofr-btn" href={linkedinUrl} onClick={onLinkedin} data-testid="offers-result-gate-linkedin"><SiLinkedin aria-hidden="true" /> Continuer avec LinkedIn</a>
          <button type="button" className="ofr-btn ofr-btn--ghost" onClick={onEmail} data-testid="offers-result-gate-email">Continuer avec mon e-mail</button>
          <p className="ofr-modal-note">Vous revenez ensuite sur cette offre, sans rien perdre.</p>
        </>}
      </DialogContent>
    </Dialog>
  );
}

const CSS = `
  .ofr-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--lime:#dff1c9;--paper:#fbf8f1;--line:#dbe3d5;--soft:#526a59;min-height:100dvh;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
  .ofr-page *{box-sizing:border-box}
  .ofr-main{position:relative;z-index:2;max-width:1120px;margin:0 auto;padding:0 24px 100px}
  .ofr-filters{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin-top:-32px;padding:18px 20px;background:#fffdf8;border:1px solid #d8e1d0;border-radius:22px;box-shadow:0 20px 50px rgba(18,61,40,.1)}
  .ofr-field{display:grid;gap:6px;flex:2;min-width:180px;font-size:13px;font-weight:600;color:var(--soft)}
  .ofr-field--s{flex:1;min-width:130px}
  .ofr-input{width:100%;min-width:0;border:1px solid #cfdac8;border-radius:12px;background:#fff;padding:11px 13px;font:inherit;font-size:15px;font-weight:600;color:var(--ink)}
  .ofr-input:focus{outline:none;border-color:var(--green);box-shadow:0 0 0 3px rgba(45,147,38,.15)}
  select.ofr-input{appearance:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23526a59' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 13px center;padding-right:34px;cursor:pointer}
  .ofr-list{display:grid;gap:14px;margin-top:28px}
  .ofr-empty{margin:0;padding:28px;border:1px dashed #b9cdb0;border-radius:18px;text-align:center;font-size:16px;color:var(--soft)}
  .ofr-job{display:grid;gap:10px;padding:18px 20px;background:#fff;border:1px solid var(--line);border-radius:18px}
  .ofr-job-top{display:flex;justify-content:space-between;align-items:start;gap:14px}
  .ofr-job h2,.ofr-job h3{margin:0;font-size:18px;font-weight:800;line-height:1.25;color:var(--deep)}
  .ofr-job-meta{margin:2px 0 0;font-size:14px;color:var(--soft)}
  .ofr-score{flex:none;border-radius:999px;padding:5px 11px;background:#3db235;color:#fff;font-size:13px;font-weight:700;white-space:nowrap}
  .ofr-score--mid{background:rgba(85,201,77,.15);color:#1a5c18}
  .ofr-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
  .ofr-chips li{padding:4px 10px;border-radius:999px;background:#eef3ea;color:#405b47;font-size:13px;font-weight:600}
  .ofr-why{margin:0;padding:10px 12px;border-radius:12px;background:#f4faef;font-size:14px;line-height:1.5;color:#2f4a37}
  .ofr-why b{color:var(--ink)}
  .ofr-actions{display:flex;flex-wrap:wrap;gap:8px}
  .ofr-actions button{border:1px solid var(--line);border-radius:12px;background:#fff;padding:9px 14px;font:inherit;font-size:14px;font-weight:700;color:var(--ink);cursor:pointer;transition:background-color .15s,border-color .15s}
  .ofr-actions button:hover{background:#f4faef;border-color:#b9d3ad}
  .ofr-actions button.ofr-primary{background:var(--green);border-color:var(--green);color:#fff}
  .ofr-actions button.ofr-primary:hover{background:#247a1f}
  .ofr-actions button:focus-visible,.ofr-btn:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .ofr-locked{position:relative;display:grid;gap:14px}
  .ofr-locked-blur{display:grid;gap:14px;filter:blur(5px);opacity:.75;user-select:none;pointer-events:none}
  .ofr-unlock{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92%,440px);display:grid;gap:10px;padding:22px;background:#fffdf8;border:1px solid #d8e1d0;border-radius:20px;text-align:center;box-shadow:0 18px 40px rgba(18,61,40,.18)}
  .ofr-unlock h2{margin:0;font-size:19px;font-weight:800;color:var(--deep)}
  .ofr-unlock p{margin:0;font-size:14px;line-height:1.5;color:var(--soft)}
  .ofr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;border:0;border-radius:14px;background:var(--green);color:#fff;font:inherit;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer;transition:background-color .15s}
  .ofr-btn:hover{background:#247a1f}
  .ofr-list>.mcp,.ofr-promo{margin:34px 0}
  .ofr-promo{border-radius:24px;background:#0b3a13 center/cover no-repeat;color:#fff;padding:40px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:36px;align-items:center}
  .ofr-promo h2{margin:0;font-size:30px;line-height:1.2;letter-spacing:-.035em;color:#fff}
  .ofr-promo h2 span{display:block;margin-top:6px;font-size:18px;letter-spacing:0;color:#b8e388}
  .ofr-promo ul{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:12px}
  .ofr-promo li{display:grid;grid-template-columns:26px 1fr;gap:12px;font-size:16px;line-height:1.55;color:#e3eedc}
  .ofr-promo li svg{width:26px;height:26px;padding:5px;border-radius:50%;background:var(--green);color:#fff}
  .ofr-promo-cta{margin-top:26px;display:inline-flex;align-items:center;gap:8px;background:#fff;color:var(--deep);text-decoration:none;border-radius:12px;padding:13px 20px;font-size:16px;font-weight:700;transition:background-color .15s}
  .ofr-promo-cta:hover{background:#e9f4e1}.ofr-promo-cta:focus-visible{outline:3px solid #b8e388;outline-offset:2px}
  .ofr-mock{display:grid;gap:8px;width:100%;max-width:340px;justify-self:center;padding:18px;border-radius:18px;background:#fffdf8;color:var(--ink);font-size:14px;box-shadow:0 20px 44px rgba(0,0,0,.3)}
  .ofr-mock b{font-size:16px;color:var(--deep)}
  .ofr-mock span{padding:8px 10px;border:1px solid var(--line);border-radius:10px}
  .ofr-mock i{display:block;height:7px;border-radius:9px;background:var(--green)}
  .ofr-mock small{font-size:13px;color:var(--soft)}
  .ofr-pay{display:grid;gap:6px;justify-items:center;text-align:center}
  .ofr-pay strong{font-size:clamp(38px,5vw,54px);font-weight:800;line-height:1;letter-spacing:-.03em;color:#b8e388;font-variant-numeric:tabular-nums}
  .ofr-pay span{font-size:16px;color:#e3eedc}.ofr-pay small{font-size:13px;color:#e3eedc;opacity:.7}
  @media(max-width:800px){.ofr-promo{grid-template-columns:1fr;gap:26px;padding:28px 22px}.ofr-promo h2{font-size:25px}}
  @media(max-width:520px){.ofr-main{padding:0 16px 60px}.ofr-filters{padding:16px}.ofr-field,.ofr-field--s{min-width:100%}.ofr-job{padding:16px}.ofr-job-top{flex-direction:column;gap:8px}}
  @media(prefers-reduced-motion:reduce){.ofr-actions button,.ofr-btn,.ofr-promo-cta{transition:none}}
  .ofr-modal.ofr-modal{max-width:440px;gap:14px;padding:28px 24px 22px;border:1px solid #d8e1d0;border-radius:20px;background:#fffdf8;color:#123d28;font-family:Figtree,sans-serif;box-shadow:0 24px 60px rgba(8,43,27,.25)}
  .ofr-modal h2{margin:0;padding-right:24px;font-size:21px;font-weight:800;line-height:1.25;color:#082b1b}
  .ofr-modal .ofr-modal-text{margin:0;font-size:15px;line-height:1.5;color:#526a59}
  .ofr-modal .ofr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;border:0;border-radius:14px;background:#2d9326;color:#fff;font:inherit;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer}
  .ofr-modal .ofr-btn:hover{background:#247a1f}
  .ofr-modal .ofr-btn--ghost{background:#fff;border:1px solid #cfdac8;color:#123d28}
  .ofr-modal .ofr-btn--ghost:hover{background:#f4faef}
  .ofr-modal .ofr-btn:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .ofr-modal-note{margin:0;font-size:13px;color:#6b7d6e;text-align:center}
      
  .ofr-main--status{padding-top:40px}
  .ofr-missing{display:grid;gap:14px;justify-items:center;max-width:600px;margin:40px auto;text-align:center}
  .ofr-missing h1{margin:0;color:var(--deep);font-size:28px;letter-spacing:-.03em}
  .ofr-missing p{margin:0;color:var(--soft);font-size:16px;line-height:1.6}
  .ofr-missing .ofr-btn{width:auto;padding:0 22px}
  .ofr-wait{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50vh;margin:0;color:var(--soft);font-size:16px}
  .ofr-link{border:0;background:none;padding:0;color:var(--ink);font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
  .ofr-list[aria-busy=true]{opacity:.6;transition:opacity .15s}
`;
