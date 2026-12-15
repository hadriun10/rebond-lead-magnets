import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useRoute } from "wouter";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import MarketingFooter from "@/components/MarketingFooter";
import { MasterclassPromo } from "@/components/MasterclassPromo";
import { LEAD_LOCKED_CSS, LeadLocked } from "@/components/LeadLocked";
import { ReplayPrivacyBoundary } from "@/lib/replayPrivacy";
import { capture } from "@/lib/posthog";
import { useAuth } from "@/hooks/useAuth";
import { claimLeaveOrStay, fetchLeaveOrStay, LeaveLeadError } from "@/lib/leaveLeadApi";
import { hasCompletedMemberSignup } from "@shared/signupJourney";
import {
  APPORT_LABELS,
  clearLeaveOrStayProgress,
  clearPendingLeaveOrStayClaim,
  getPendingLeaveOrStayClaim,
  IMPORTANCE_LABELS,
  LEAVE_OR_STAY_FREE,
  LEAVE_OR_STAY_QUIZ_PATH,
  LEAVE_OR_STAY_RESULT_ROUTE,
  LEAVE_OR_STAY_VALUES,
  leaveOrStayResultPath,
  setPendingLeaveOrStayClaim,
  type LeaveOrStayResult,
  type LeaveOrStayView,
  type LeaveOrStayViewRow,
  type Rich,
} from "@shared/leaveOrStay";

const SALARY_PATH = "/estimation-salaire";
const MASTERCLASS_PATH = "/fonctionnalites/masterclass";
const RIASEC_PATH = "/test-riasec";

function RichText({ parts }: { parts: Rich }) {
  return <>{parts.map((part, i) => typeof part === "string" ? part : <b key={i}>{part.b}</b>)}</>;
}
const hidden = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** Rattacher le diagnostic tout de suite, sauf pendant la fin d'une inscription (choix du profil). */
function claimReady(account: unknown): boolean {
  if (hasCompletedMemberSignup(account)) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    return sessionStorage.getItem("signupPersonaPending") !== "true" && sessionStorage.getItem("newlyRegistered") !== "true"
      && params.get("signupPersona") !== "1" && params.get("new") !== "1";
  } catch { return true; }
}

export default function LeaveLeadResult({ onOpenLogin, onOpenRegister }: { onOpenLogin: () => void; onOpenRegister: () => void }) {
  const [, params] = useRoute<{ id: string }>(LEAVE_OR_STAY_RESULT_ROUTE);
  const id = params?.id ?? "";
  const auth = useAuth();
  const owner = auth.isAuthenticated ? String((auth.user as any)?.id ?? "") : null;
  const scope = `${owner ?? "anonymous"}:${id}`;
  const [state, setState] = useState<{ scope: string; result: LeaveOrStayResult | null; error: string }>({ scope: "", result: null, error: "" });
  const [unlocking, setUnlocking] = useState(false);
  const [claimError, setClaimError] = useState("");
  const claimed = useRef("");
  const current = state.scope === scope ? state : null;
  const result = current?.result ?? null;

  useEffect(() => {
    if (auth.isLoading) return;
    const controller = new AbortController();
    fetchLeaveOrStay(id, controller.signal)
      .then(next => setState({ scope, result: next, error: "" }))
      .catch(cause => {
        if (controller.signal.aborted) return;
        setState({ scope, result: null, error: cause instanceof LeaveLeadError && cause.status === 404 ? "missing" : cause instanceof Error ? cause.message : "" });
      });
    return () => controller.abort();
  }, [id, scope, auth.isLoading]);

  useEffect(() => {
    if (result) capture("leave_lead_result_viewed", { verdict: result.view.verdict, support: result.view.support, locked: result.view.locked });
  }, [result?.id, result?.view.locked]);

  const claim = useCallback(async () => {
    if (!owner || !result?.view.locked || claimed.current === scope) return;
    claimed.current = scope;
    setUnlocking(true);
    setClaimError("");
    try {
      const full = await claimLeaveOrStay(id);
      setState({ scope, result: full, error: "" });
      clearPendingLeaveOrStayClaim();
      capture("leave_lead_unlocked", { verdict: full.view.verdict });
    } catch {
      claimed.current = "";
      setClaimError("Votre diagnostic n'a pas pu être débloqué. Réessayez dans un instant.");
      capture("leave_lead_claim_failed");
    } finally { setUnlocking(false); }
  }, [owner, result, scope, id]);

  // Retour d'inscription : le diagnostic en attente se rattache tout seul au nouveau compte.
  useEffect(() => {
    if (owner && result?.view.locked && getPendingLeaveOrStayClaim() === id && claimReady(auth.user)) void claim();
  }, [owner, result, id, auth.user, claim]);

  const unlock = () => {
    setPendingLeaveOrStayClaim(id);
    capture("leave_lead_unlock_clicked", { verdict: result?.view.verdict, signed_in: Boolean(owner) });
    if (owner) { void claim(); return; }
    try { sessionStorage.setItem("signupReturnTo", leaveOrStayResultPath(id)); } catch { /* stockage facultatif */ }
    onOpenRegister();
  };

  return <ReplayPrivacyBoundary><div className="llr-page">
    <SEO title="Votre diagnostic | Rebond" noindex />
    <style>{CSS}{LEAD_LOCKED_CSS}</style>
    <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} lightBackground />
    <main id="main-content" className="llr-main">
      {claimError && <p className="llr-alert" role="alert">{claimError} <button type="button" onClick={() => void claim()}>Réessayer</button></p>}
      {result ? <Report view={result.view} signedIn={Boolean(owner)} unlocking={unlocking} onUnlock={unlock} /> : current?.error ? <section className="llr-missing" role="alert">
        <h1>{current.error === "missing" ? "Ce diagnostic a expiré" : "Votre diagnostic ne s'ouvre pas pour le moment"}</h1>
        <p>{current.error === "missing"
          ? "Sans compte, un diagnostic reste ouvert 7 jours. Refaites-le en 5 minutes pour retrouver votre verdict."
          : current.error}</p>
        <Link className="llr-btn" href={LEAVE_OR_STAY_QUIZ_PATH}>Refaire le diagnostic</Link>
      </section> : <p className="llr-wait" role="status"><Loader2 size={22} className="animate-spin" aria-hidden="true" />Ouverture de votre diagnostic…</p>}
    </main>
    <MarketingFooter onOpenRegister={onOpenRegister} />
  </div></ReplayPrivacyBoundary>;
}

function ValueRows({ rows }: { rows: LeaveOrStayViewRow[] }) {
  return <>{rows.map(row => {
    const value = LEAVE_OR_STAY_VALUES[row.key];
    const tone = row.status === "weak" ? "miss" : row.status === "strong" ? "keep" : "";
    return <tr key={row.key} className={tone} data-testid={`leave-row-${row.key}`}>
      <td><b>{value.label}</b><small>{value.name}</small></td>
      <td data-label="Pour vous, c'est">{IMPORTANCE_LABELS[row.importance]}</td>
      <td data-label="Votre poste vous l'apporte">{APPORT_LABELS[row.apport]}</td>
      <td>{row.status && <span className={`llr-chip ${tone}`}>{row.status === "weak" ? "Point faible de votre poste" : "Point fort de votre poste"}</span>}</td>
    </tr>;
  })}</>;
}

const TABLE_HEAD = <thead><tr><th>Ce qui compte pour vous</th><th>Pour vous, c'est</th><th>Votre poste vous l'apporte</th><th><span className="sr-only">Bilan</span></th></tr></thead>;

function Report({ view, signedIn, unlocking, onUnlock }: { view: LeaveOrStayView; signedIn: boolean; unlocking: boolean; onUnlock: () => void }) {
  const { verdict, report, rows, locked } = view;
  const F = LEAVE_OR_STAY_FREE;
  const pill = (label: string) => unlocking ? "Ouverture de votre diagnostic…" : label;
  const steps = locked ? report.actions.steps.slice(0, F.steps) : report.actions.steps;
  const say = <p className="llr-say"><b>{report.actions.sayLabel}</b> <em>{report.actions.say}</em></p>;

  return <article className="llr-report" data-verdict={verdict} data-locked={locked ? "true" : "false"}>
    <header className="llr-head">
      <p className="llr-kicker">Votre diagnostic</p>
      <h1 data-testid="leave-headline">{report.headline}</h1>
      <p data-testid="leave-summary">{report.summary}</p>
    </header>

    <section className="llr-sec" aria-labelledby="llr-values">
      <h2 id="llr-values">Ce qui compte pour vous, et ce que votre poste vous apporte</h2>
      {!locked && <p className="llr-lead"><RichText parts={report.valuesLead} /></p>}
      <table className="llr-table">{TABLE_HEAD}<tbody><ValueRows rows={locked ? rows.slice(0, F.rows) : rows} /></tbody></table>
      {locked && <LeadLocked label={pill(hidden(rows.length - F.rows, "valeur cachée", "valeurs cachées"))} onUnlock={onUnlock} className="llr-locked">
        <table className="llr-table"><tbody><ValueRows rows={rows.slice(F.rows)} /></tbody></table>
        <p className="llr-lead"><RichText parts={report.valuesLead} /></p>
      </LeadLocked>}
    </section>

    <section className="llr-sec" aria-labelledby="llr-why">
      <h2 id="llr-why">Comment on arrive à ce verdict</h2>
      <div className="llr-text">{report.reasoning.slice(0, locked ? F.reasoning : undefined).map((paragraph, i) => <p key={i}><RichText parts={paragraph} /></p>)}</div>
      {locked && report.reasoning.length > F.reasoning && <LeadLocked label={pill(hidden(report.reasoning.length - F.reasoning, "étape cachée", "étapes cachées"))} onUnlock={onUnlock} className="llr-locked">
        <div className="llr-text">{report.reasoning.slice(F.reasoning).map((paragraph, i) => <p key={i}><RichText parts={paragraph} /></p>)}</div>
      </LeadLocked>}
    </section>

    <MasterclassPromo question={report.masterclass.question} answer={report.masterclass.answer}
      onClick={() => capture("leave_lead_masterclass_clicked", { verdict })} />

    <section className="llr-sec" aria-labelledby="llr-now">
      <h2 id="llr-now">Ce que vous devez faire maintenant</h2>
      <p className="llr-lead">{report.actions.intro}</p>
      <ol className={`llr-steps${locked ? " llr-steps--locked" : ""}`}>
        {steps.map(step => <li key={step.title}><b>{step.title}</b><span>{step.text}</span></li>)}
        {locked && <LeadLocked list label={pill(hidden(report.actions.steps.length - F.steps + 1, "conseil caché", "conseils cachés"))} onUnlock={onUnlock} className="llr-locked llr-steps-lock">
          {report.actions.steps.slice(F.steps).map((step, i) => <li key={i}><b>{step.title}</b><span>{step.text}</span></li>)}
          <li className="llr-say-item">{say}</li>
        </LeadLocked>}
      </ol>
      {verdict === "change-job" && <Link className="llr-inline-link" href={RIASEC_PATH}>Trouver mon prochain métier avec le test RIASEC<ArrowRight size={16} aria-hidden="true" /></Link>}
      {!locked && say}
    </section>

    <section className="llr-promo" aria-labelledby="llr-salary">
      <div className="llr-promo-text">
        <h2 id="llr-salary">{report.salary.title}</h2>
        <p className="llr-promo-kicker">{report.salary.kicker}</p>
        <ul>{report.salary.bullets.map(item => <li key={item}><Check size={16} aria-hidden="true" />{item}</li>)}</ul>
        <a className="llr-btn" href={SALARY_PATH} target="_blank" rel="noopener"
          onClick={() => capture("leave_lead_salary_clicked", { verdict })}>{report.salary.button}<ArrowRight size={16} aria-hidden="true" /></a>
      </div>
      <figure className="llr-worth" aria-label="Exemple d'estimation : de 52 à 56 k€ brut fixe par an">
        <figcaption>Ce que vous valez sur le marché</figcaption>
        <p className="llr-worth-range">52 – 56 k€</p>
        <p className="llr-worth-unit">brut fixe par an · exemple</p>
        <div className="llr-worth-bar" aria-hidden="true">
          <span className="llr-worth-band" />
          <span className="llr-worth-you" />
        </div>
        <div className="llr-worth-scale" aria-hidden="true"><span>45 k€</span><span>65 k€</span></div>
      </figure>
    </section>

    <section className="llr-sec" aria-labelledby="llr-next">
      <h2 id="llr-next">{report.ifNothing.title}</h2>
      <div className="llr-text">{report.ifNothing.paragraphs.slice(0, locked ? F.ifNothing : undefined).map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
      {locked && report.ifNothing.paragraphs.length > F.ifNothing && <LeadLocked label={pill(hidden(report.ifNothing.paragraphs.length - F.ifNothing, "conseil caché", "conseils cachés"))} onUnlock={onUnlock} className="llr-locked">
        <div className="llr-text">{report.ifNothing.paragraphs.slice(F.ifNothing).map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
      </LeadLocked>}
    </section>

    {view.support && <section className="llr-support" aria-labelledby="llr-support" data-testid="leave-support">
      <h2 id="llr-support">Chercher un emploi s'apprend</h2>
      <p>L'idée de chercher vous décourage. C'est normal quand on ne sait pas par où commencer. Avec une méthode claire, chaque étape devient plus simple, et Valérie vous la donne en quelques masterclasses courtes.</p>
      <a className="llr-inline-link" href={MASTERCLASS_PATH} target="_blank" rel="noopener"
        onClick={() => capture("leave_lead_support_clicked", { verdict })}>Apprendre à chercher avec Valérie<ArrowRight size={16} aria-hidden="true" /></a>
    </section>}

    {!signedIn && <section className="llr-final">
      <b>{report.finalCta}</b>
      <button type="button" className="llr-btn" onClick={() => { capture("leave_lead_register_clicked", { verdict }); onUnlock(); }}>Créer mon compte</button>
    </section>}
    <Link className="llr-retake" href={LEAVE_OR_STAY_QUIZ_PATH} onClick={clearLeaveOrStayProgress}>Refaire le diagnostic</Link>
  </article>;
}

const CSS = `
  .llr-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--lime:#dff1c9;--paper:#fbf8f1;--line:#dbe3d5;--soft:#526a59;--red:#b04a33;min-height:100dvh;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
  .llr-page *{box-sizing:border-box}
  .llr-main{max-width:920px;margin:0 auto;padding:24px 24px 80px}
  .llr-report{display:grid;gap:18px}
  .llr-head{display:grid;gap:10px;padding:30px 30px 32px;border-radius:24px;background:var(--deep);color:#fff}
  .llr-kicker{margin:0;color:var(--lime);font-size:14px;font-weight:700}
  .llr-head h1{margin:0;font-size:clamp(23px,3vw,31px);font-weight:800;line-height:1.2;letter-spacing:-.03em;text-wrap:balance}
  .llr-head p:last-child{margin:0;max-width:720px;font-size:16px;line-height:1.6;opacity:.88}
  .llr-sec{display:grid;gap:14px;padding:26px;border:1px solid var(--line);border-radius:22px;background:#fffdf8}
  .llr-sec h2,.llr-support h2{margin:0;color:var(--deep);font-size:22px;font-weight:800;line-height:1.25;letter-spacing:-.02em}
  .llr-lead{margin:0;font-size:16px;line-height:1.65}
  .llr-text{display:grid;gap:12px}
  .llr-text p{margin:0;font-size:16px;line-height:1.65}
  .llr-text b,.llr-lead b{color:var(--deep)}
  .llr-table{width:100%;border-collapse:collapse;font-size:15px;table-layout:fixed}
  .llr-table th:first-child,.llr-table td:first-child{width:38%}
  .llr-table th:last-child,.llr-table td:last-child{width:24%}
  .llr-table th{padding:8px 12px;border-bottom:2px solid var(--line);color:var(--soft);font-size:13px;font-weight:700;text-align:left}
  .llr-table td{padding:12px;border-bottom:1px solid var(--line);vertical-align:middle}
  .llr-table td b{display:block;font-weight:700}
  .llr-table td small{font-size:12.5px;color:var(--soft)}
  .llr-table tr.miss td{background:#fdf3f0}
  .llr-table tr.keep td{background:#f3f9ee}
  .llr-table tr.miss td:nth-child(3){color:var(--red);font-weight:800}
  .llr-table tr.keep td:nth-child(3){color:var(--green);font-weight:800}
  .llr-chip{font-size:13px;font-weight:700;white-space:nowrap}
  .llr-chip.miss{color:var(--red)}.llr-chip.keep{color:var(--green)}
  .llr-locked{margin-top:-14px}
  .llr-locked .llk-blur{gap:12px}
  .llr-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;margin:4px 0 0;padding:0;list-style:none}
  .llr-steps li{display:grid;gap:6px;align-content:start;font-size:15px;line-height:1.55}
  .llr-steps b{color:var(--green);font-size:16px}
  .llr-steps-lock.llk-locked{grid-column:2 / -1;margin-top:0}
  .llr-steps-lock .llk-blur{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin:0;padding:0;list-style:none}
  .llr-steps-lock .llr-say-item{grid-column:1 / -1}
  .llr-say{margin:4px 0 0;font-size:16px;line-height:1.6}
  .llr-say em{font-style:italic}
  .llr-inline-link{display:inline-flex;align-items:center;gap:6px;justify-self:start;color:var(--deep);font-weight:700;text-decoration:underline;text-underline-offset:3px}
  .llr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;justify-self:start;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:var(--green);color:#fff;font:inherit;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer}
  .llr-btn:hover{background:#34a52c}
  .llr-btn:focus-visible,.llr-inline-link:focus-visible,.llr-retake:focus-visible{outline:3px solid var(--deep);outline-offset:3px}
  .llr-promo{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:28px;align-items:center;padding:30px;border-radius:22px;background:var(--deep);color:#fff}
  .llr-promo-text{display:grid;gap:10px;align-content:start}
  .llr-promo h2{margin:0;color:#fff;font-size:clamp(20px,2.4vw,25px);font-weight:800;line-height:1.2;letter-spacing:-.02em}
  .llr-promo-kicker{margin:0;color:var(--lime);font-size:15.5px;font-weight:600}
  .llr-promo ul{display:grid;gap:8px;margin:4px 0 8px;padding:0;list-style:none;font-size:15px;opacity:.92}
  .llr-promo li{display:grid;grid-template-columns:18px 1fr;gap:8px;align-items:start}
  .llr-promo li svg{margin-top:3px;color:var(--lime)}
  .llr-worth{display:grid;gap:4px;margin:0;padding:24px 24px 20px;border-radius:18px;background:#fff;color:var(--deep);box-shadow:0 18px 40px rgba(0,0,0,.22)}
  .llr-worth figcaption{color:var(--soft);font-size:13.5px;font-weight:600}
  .llr-worth-range{margin:6px 0 0;color:var(--deep);font-size:clamp(34px,4.2vw,44px);font-weight:800;line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
  .llr-worth-unit{margin:0;color:var(--soft);font-size:14px}
  .llr-worth-bar{position:relative;height:10px;margin-top:18px;border-radius:999px;background:#e8efe3}
  .llr-worth-band{position:absolute;top:0;bottom:0;left:35%;width:20%;border-radius:999px;background:var(--green)}
  .llr-worth-you{position:absolute;top:50%;left:45%;width:18px;height:18px;border:3px solid #fff;border-radius:50%;background:var(--deep);transform:translate(-50%,-50%);box-shadow:0 2px 6px rgba(8,43,27,.3)}
  .llr-worth-scale{display:flex;justify-content:space-between;margin-top:8px;color:var(--soft);font-size:12.5px;font-variant-numeric:tabular-nums}
  .llr-report .mcp{margin-top:0}
  .llr-support{display:grid;gap:10px;padding:26px;border-radius:22px;background:#eef6e6}
  .llr-support p{margin:0;max-width:720px;font-size:16px;line-height:1.65}
  .llr-final{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:22px 26px;border-radius:22px;background:var(--lime)}
  .llr-final b{flex:1 1 360px;color:var(--deep);font-size:17px;font-weight:800;line-height:1.35}
  .llr-retake{justify-self:center;margin-top:6px;color:var(--soft);font-size:14.5px;text-decoration:underline;text-underline-offset:3px}
  .llr-missing{display:grid;gap:14px;justify-items:center;max-width:600px;margin:40px auto;text-align:center}
  .llr-missing h1{margin:0;color:var(--deep);font-size:28px;letter-spacing:-.03em}
  .llr-missing p{margin:0;color:var(--soft);font-size:16px;line-height:1.6}
  .llr-missing .llr-btn{justify-self:center}
  .llr-wait{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50vh;margin:0;color:var(--soft);font-size:16px}
  .llr-alert{margin:0 0 16px;padding:12px 16px;border-radius:12px;background:#fdf3f0;color:var(--red);font-size:15px}
  .llr-alert button{margin-left:8px;border:0;background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
  @media(max-width:760px){
    .llr-steps{grid-template-columns:1fr;gap:16px}
    .llr-steps-lock.llk-locked{grid-column:1 / -1}
    .llr-steps-lock .llk-blur{grid-template-columns:1fr;gap:16px}
    .llr-promo{grid-template-columns:1fr;padding:24px 20px}
  }
  @media(max-width:640px){
    .llr-main{padding:16px 16px 60px}
    .llr-head{padding:24px 20px}
    .llr-sec,.llr-support{padding:20px 16px}
    .llr-locked{margin-top:-8px}
    .llr-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
    .llr-table,.llr-table tbody{display:block}
    .llr-table tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;padding:12px;border-bottom:1px solid var(--line)}
    .llr-table tr.miss{background:#fdf3f0}.llr-table tr.keep{background:#f3f9ee}
    .llr-table td{display:block;width:auto!important;padding:0;border:0;background:none!important}
    .llr-table td:first-child,.llr-table td:last-child{grid-column:1 / -1}
    .llr-table td:last-child:empty{display:none}
    .llr-table td[data-label]::before{content:attr(data-label);display:block;color:var(--soft);font-size:12px;font-weight:600}
    .llr-final{padding:20px}
    .llr-final .llr-btn{width:100%}
  }
`;
