import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import MarketingFooter from "@/components/MarketingFooter";
import { LEAD_LOCKED_CSS, LeadLocked } from "@/components/LeadLocked";
import { CoachFace, DIAGNOSTIC_BASE_CSS, DiagnosticFunnel } from "@/components/DiagnosticLeadParts";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { capture } from "@/lib/posthog";
import { DIAGNOSTIC_COACHES, DIAGNOSTIC_MASTERCLASSES, DIAGNOSTIC_MODULES, diagnosticModuleUrl, type ModuleKey } from "@shared/diagnosticLeadContent";
import type { DiagnosticAction, DiagnosticAnyReport } from "@shared/diagnosticLead";
import {
  clearPendingDiagnosticLead, DIAGNOSTIC_LEAD_PATH, DIAGNOSTIC_LEAD_RESULT_ROUTE, diagnosticCaptureOnce, diagnosticClaimReady,
  getPendingDiagnosticLeadId, isLockedDiagnostic, isUsableDiagnosticResult, pluralize, setPendingDiagnosticLead,
  type DiagnosticLeadResult as Result,
} from "@/lib/diagnosticLeadJourney";

/**
 * Résultat du diagnostic de recherche d'emploi : un rapport sur mesure pour le blocage trouvé.
 * Sans compte, la première explication et la première action de chaque période restent lisibles,
 * le reste est flouté (et absent de la réponse du serveur). La connexion rattache le diagnostic au compte.
 */

type Props = { onOpenLogin?: () => void; onOpenRegister?: () => void; isAuthenticated?: boolean };

/** Extrait vertical de la masterclass de Valérie, déjà utilisé par les autres lead magnets. */
const MASTERCLASS_VIDEO = "/public-objects/cms/elarning-intro-2-1791564890485.mp4";
/** Placeholder flouté des contenus réservés : jamais lisible, jamais envoyé par le serveur. */
const HIDDEN_TEXT = "Ce contenu de votre plan s'affiche dans votre compte Rebond.";

export default function DiagnosticLeadResult({ onOpenLogin, onOpenRegister, isAuthenticated = false }: Props) {
  const [, params] = useRoute<{ id: string }>(DIAGNOSTIC_LEAD_RESULT_ROUTE);
  const id = params?.id ?? "";
  const auth = useAuth();
  const owner = auth.isAuthenticated ? String((auth.user as any)?.id ?? "") : null;
  const scope = `${owner ?? "anonymous"}:${id}`;
  const currentScope = useRef(scope);
  currentScope.current = scope;
  const [state, setState] = useState<{ scope: string; result: Result | null }>({ scope, result: null });
  const [error, setError] = useState("");
  const [claimError, setClaimError] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const attempted = useRef("");
  const running = useRef(new Set<string>());
  const result = state.scope === scope ? state.result : null;

  useEffect(() => {
    if (auth.isLoading) return;
    setError(""); setClaimError(false);
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`/api/public/diagnostic-lead/${encodeURIComponent(id)}`, { credentials: "include", signal: controller.signal, cache: "no-store" });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          if ([400, 404].includes(response.status) && getPendingDiagnosticLeadId() === id) clearPendingDiagnosticLead();
          throw new Error(typeof body.error === "string" ? body.error : "Impossible d’ouvrir ce diagnostic pour le moment.");
        }
        if (!isUsableDiagnosticResult(body)) throw new Error("Impossible d’ouvrir ce diagnostic pour le moment.");
        if (!controller.signal.aborted && currentScope.current === scope) setState({ scope, result: body });
      } catch (cause) {
        if (!controller.signal.aborted && currentScope.current === scope) setError(cause instanceof Error ? cause.message : "Impossible d’ouvrir ce diagnostic pour le moment.");
      }
    })();
    return () => controller.abort();
  }, [id, scope, auth.isLoading]);

  useEffect(() => {
    if (!result) return;
    const locked = isLockedDiagnostic(result.report);
    diagnosticCaptureOnce("diagnostic_lead_result_viewed", `${id}:${locked}`, { blocage: result.report.blocage, days: result.report.days, locked });
  }, [id, result]);

  const claim = useCallback(async () => {
    if (!owner || !diagnosticClaimReady(auth.user) || !result || !isLockedDiagnostic(result.report) || running.current.has(scope)) return;
    attempted.current = scope; running.current.add(scope);
    setUnlocking(true); setClaimError(false);
    try {
      const response = await apiRequest(`/api/diagnostic-lead/${encodeURIComponent(id)}/claim`, { method: "POST" });
      const full = await response.json();
      if (currentScope.current !== scope || !isUsableDiagnosticResult(full)) return;
      setState({ scope, result: full });
      let newAccount = false;
      try { newAccount = sessionStorage.getItem("signupPersonaPending") === "true" || sessionStorage.getItem("newlyRegistered") === "true"; } catch { /* facultatif */ }
      diagnosticCaptureOnce("diagnostic_lead_unlocked", `${owner}:${id}`, { blocage: full.report.blocage, new_account: newAccount });
      if (getPendingDiagnosticLeadId() === id) clearPendingDiagnosticLead();
    } catch {
      if (currentScope.current === scope) { setClaimError(true); capture("diagnostic_lead_claim_failed"); }
    } finally {
      running.current.delete(scope);
      if (currentScope.current === scope) setUnlocking(false);
    }
  }, [owner, result, scope, id, auth.user]);

  // Retour de l'inscription ou de la connexion : on rattache le diagnostic au compte.
  useEffect(() => {
    if (getPendingDiagnosticLeadId() === id && attempted.current !== scope && diagnosticClaimReady(auth.user)) void claim();
  }, [claim, id, scope, auth.user]);

  const startUnlock = (from: string) => {
    capture("diagnostic_lead_unlock_clicked", { from, signed_in: Boolean(owner) });
    setPendingDiagnosticLead(id);
    if (owner) { void claim(); return; }
    onOpenRegister?.();
  };
  const signedIn = isAuthenticated || auth.isAuthenticated;

  return (
    <div className="dgn dgr replay-mask">
      <SEO title="Votre diagnostic de recherche d'emploi | Rebond" noindex languageOverride="fr" omitOgLocaleAlternate />
      <style>{DIAGNOSTIC_BASE_CSS + LEAD_LOCKED_CSS + CSS}</style>
      {!signedIn && <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} lightBackground />}
      <main id="main-content" className={`dgr-main${signedIn ? "" : " dgr-under-nav"}`}>
        {claimError && (
          <div role="alert" className="dgr-alert">
            <span>Votre plan n'a pas pu être débloqué.</span>
            <button type="button" onClick={() => void claim()} disabled={unlocking}>Réessayer</button>
          </div>
        )}
        {!result && !error && <p className="dgr-wait" aria-live="polite">Ouverture de votre diagnostic…</p>}
        {error && (
          <section className="op-sec" role="alert">
            <p className="dgr-p">{error}</p>
            <Link className="dgr-link" href={DIAGNOSTIC_LEAD_PATH}><RotateCcw size={14} aria-hidden="true" /> Refaire mon diagnostic</Link>
          </section>
        )}
        {result && <DiagnosticReportView report={result.report} unlocking={unlocking} onUnlock={startUnlock} />}
      </main>
      {!signedIn && <MarketingFooter onOpenRegister={onOpenRegister} />}
    </div>
  );
}

function DiagnosticReportView({ report, unlocking, onUnlock }: { report: DiagnosticAnyReport; unlocking: boolean; onUnlock: (from: string) => void }) {
  const locked = isLockedDiagnostic(report);
  const hiddenWhy = locked ? report.hiddenWhy : 0;
  const hiddenOnce = locked ? report.hiddenOnce : 0;
  const hiddenRoutine = locked ? report.hiddenRoutine : 0;
  const lockedBlock = (label: string, from: string, children: ReactNode, list = false) =>
    <LeadLocked label={unlocking ? "Ouverture de votre plan…" : label} onUnlock={() => onUnlock(from)} className="dgr-locked" list={list}>{children}</LeadLocked>;
  const placeholderActions = (count: number, freq?: string) => Array.from({ length: count }, (_, index) =>
    <ActionItem key={index} action={{ title: HIDDEN_TEXT, modules: [], freq }} locked onUnlock={onUnlock} />);
  const visibleWhy = report.why.slice(0, 1);
  const restWhy = locked ? [] : report.why.slice(1);
  const blocked = report.funnel.some((step) => step.status === "block");

  return (
    <>
      <header className="op-head">
        <div className="op-head-t">
          <small>Votre diagnostic · {report.poste}</small>
          <h1>{report.title}</h1>
          <span>{report.sub}</span>
        </div>
        <p className="op-eta">Si vous suivez ce plan, première offre estimée dans <b>{report.days} jours</b>.</p>
      </header>

      <section className="op-sec" aria-labelledby="dgr-funnel">
        <h2 id="dgr-funnel">Où votre recherche bloque</h2>
        <p className="op-note">Le chemin de vos candidatures du mois dernier, de votre cible jusqu'à l'offre.{blocked ? " Votre plan travaille d'abord l'étape en rouge." : ""}</p>
        <DiagnosticFunnel steps={report.funnel} />
      </section>

      <section className="op-sec" aria-labelledby="dgr-why">
        <h2 id="dgr-why">Pourquoi on en arrive là</h2>
        <div className="why-text">
          {[...visibleWhy, ...restWhy].map((why) => <p key={why.lead}><b>{why.lead}</b> {why.text}</p>)}
          {hiddenWhy > 0 && lockedBlock(pluralize(hiddenWhy, "explication cachée", "explications cachées"), "why",
            Array.from({ length: hiddenWhy }, (_, index) => <p key={index}><b>{HIDDEN_TEXT}</b> {HIDDEN_TEXT}</p>))}
        </div>
      </section>

      <section className="promo" aria-labelledby="dgr-mc">
        <div className="promo-t">
          <h2 id="dgr-mc">Débloquez votre recherche avec les masterclasses de Valérie</h2>
          <span className="promo-k">Chaque action de votre plan a son module, conçu par nos coachs.</span>
          <ul>
            <li><Check size={15} aria-hidden="true" />Valérie et des coachs vous livrent les codes du recrutement, tels qu'ils se pratiquent vraiment.</li>
            <li><Check size={15} aria-hidden="true" />Des formats courts. Chaque module vous fait avancer d'un pas concret.</li>
            <li><Check size={15} aria-hidden="true" />Vous les suivez à votre rythme, dans l'ordre de votre plan.</li>
          </ul>
          <a className="promo-btn" href="/fonctionnalites/masterclass" target="_blank" rel="noopener" onClick={() => capture("diagnostic_lead_cta_clicked", { cta: "masterclass", locked })}>
            Découvrir nos masterclasses <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <figure className="promo-v promo-video">
          <figcaption>Exemple de masterclass avec Valérie</figcaption>
          {/* Boucle muette, comme un GIF : aucun contrôle, aucun son. */}
          <video autoPlay muted loop playsInline preload="metadata" aria-label="Extrait d'une masterclass Rebond avec Valérie">
            <source src={MASTERCLASS_VIDEO} type="video/mp4" />
          </video>
        </figure>
      </section>

      <section className="op-sec" aria-labelledby="dgr-plan">
        <h2 id="dgr-plan">Votre plan, semaine après semaine</h2>
        <p className="op-note">Deux temps. D'abord vous préparez le terrain, une seule fois. Ensuite vous tenez une routine jusqu'à l'offre, dans vos {report.temps} par semaine.</p>
        <ol className="tl">
          <li className="tl-ph">
            <div className="tl-mark"><i /></div>
            <div className="tl-body">
              <p className="tl-when">Semaines 1 et 2</p>
              <h3>Préparez le terrain</h3>
              <ul className="tl-acts">
                {report.once.map((action) => <ActionItem key={action.title} action={action} locked={locked} onUnlock={onUnlock} />)}
                {hiddenOnce > 0 && lockedBlock(pluralize(hiddenOnce, "action cachée", "actions cachées"), "plan_once", placeholderActions(hiddenOnce), true)}
              </ul>
            </div>
          </li>
          <li className="tl-ph">
            <div className="tl-mark"><i /></div>
            <div className="tl-body">
              <p className="tl-when">Semaines 3 à 8</p>
              <h3>Tenez votre routine</h3>
              <ul className="tl-acts">
                {report.routine.map((action) => <ActionItem key={action.title} action={action} locked={locked} onUnlock={onUnlock} />)}
                {hiddenRoutine > 0 && lockedBlock(pluralize(hiddenRoutine, "action cachée", "actions cachées"), "plan_routine", placeholderActions(hiddenRoutine, "chaque semaine"), true)}
              </ul>
            </div>
          </li>
          <li className="tl-ph tl-end">
            <div className="tl-mark"><i /></div>
            <div className="tl-body">
              <p className="tl-when">Jour {report.days}</p>
              <h3>Votre première offre</h3>
              <p className="tl-est">(Délai estimé si vous tenez bien votre routine)</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="op-sec" aria-labelledby="dgr-coaches">
        <h2 id="dgr-coaches">Vos masterclasses pour débloquer votre recherche</h2>
        <p className="op-note">Les modules choisis par nos coachs pour votre blocage. Des formats courts, à suivre à votre rythme.</p>
        {locked ? (
          <LeadLocked label={unlocking ? "Ouverture de votre plan…" : "Vos modules"} partial onUnlock={() => onUnlock("modules")} className="dgr-locked">
            <div className="coaches">
              {report.coaches.map((group) => (
                <CoachCard key={group.coach} coach={group.coach} masterclass={group.masterclass}>
                  <ul className="coach-mods coach-mods-blur" aria-hidden="true">
                    {Array.from({ length: group.moduleCount }, (_, index) => <li key={index}><span className="coach-mod-t">Module de masterclass</span><span>00 pages</span></li>)}
                  </ul>
                </CoachCard>
              ))}
            </div>
          </LeadLocked>
        ) : (
          <div className="coaches">
            {report.coaches.map((group) => (
              <CoachCard key={group.coach} coach={group.coach} masterclass={group.masterclass}>
                <ul className="coach-mods">
                  {group.modules.map((key) => (
                    <li key={key}>
                      <a href={diagnosticModuleUrl(key)} target="_blank" rel="noopener" onClick={() => capture("diagnostic_lead_module_clicked", { module: key, from: "coaches" })}>{DIAGNOSTIC_MODULES[key].title}</a>
                      <span>{DIAGNOSTIC_MODULES[key].pages} pages</span>
                    </li>
                  ))}
                </ul>
              </CoachCard>
            ))}
          </div>
        )}
      </section>

      {report.cta && (
        <section className="promo" aria-labelledby="dgr-cta">
          <div className="promo-t">
            <h2 id="dgr-cta">{report.cta.title}</h2>
            <span className="promo-k">{report.cta.text}</span>
            <a className="promo-btn" href={report.cta.href} target="_blank" rel="noopener" onClick={() => capture("diagnostic_lead_cta_clicked", { cta: report.cta!.name, locked })}>
              {report.cta.button} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="promo-v"><div className="pnum"><span>{report.cta.value}</span><b>{report.cta.valueLabel}</b><small>Exemple</small></div></div>
        </section>
      )}

      <JobsBlock poste={report.poste} locked={locked} />

      {locked ? (
        <div className="op-cta">
          <b>Débloquez tout votre plan, et suivez vos {report.actionsCount} actions dans Rebond</b>
          <button type="button" className="op-cta-btn" onClick={() => onUnlock("final")} disabled={unlocking} data-testid="diagnostic-unlock">Créer mon compte gratuit</button>
        </div>
      ) : (
        <div className="op-cta">
          <b>Retrouvez votre plan dans Rebond, avec vos {report.actionsCount} actions à cocher</b>
          <a className="op-cta-btn" href="/app/actions" onClick={() => capture("diagnostic_lead_cta_clicked", { cta: "plan", locked })}>Suivre mon plan</a>
        </div>
      )}
    </>
  );
}

function ActionItem({ action, locked, onUnlock }: { action: DiagnosticAction; locked: boolean; onUnlock: (from: string) => void }) {
  return (
    <li>
      {action.freq && <span className="tl-freq">{action.freq.charAt(0).toUpperCase() + action.freq.slice(1)}</span>}
      <b>{action.title}</b>
      {action.modules.length > 0 && (
        <span className="m">{action.modules.map((key) => <ModuleChip key={key} module={key} locked={locked} onUnlock={onUnlock} />)}</span>
      )}
    </li>
  );
}

/** Pastille d'un module : ouvre la masterclass, ou propose de débloquer le plan sans compte. */
function ModuleChip({ module, locked, onUnlock }: { module: ModuleKey; locked: boolean; onUnlock: (from: string) => void }) {
  const info = DIAGNOSTIC_MODULES[module];
  const coach = DIAGNOSTIC_MASTERCLASSES[info.masterclass].coach;
  const content = <><CoachFace coach={coach} size={22} /><span>{info.title}</span></>;
  if (locked) return <button type="button" className="mchip" onClick={() => onUnlock("module_chip")}>{content}</button>;
  return (
    <a className="mchip" href={diagnosticModuleUrl(module)} target="_blank" rel="noopener" onClick={() => capture("diagnostic_lead_module_clicked", { module, from: "plan" })}>{content}</a>
  );
}

function CoachCard({ coach, masterclass, children }: { coach: keyof typeof DIAGNOSTIC_COACHES; masterclass: keyof typeof DIAGNOSTIC_MASTERCLASSES; children: ReactNode }) {
  const info = DIAGNOSTIC_COACHES[coach];
  return (
    <div className="coach">
      <div className="coach-h">
        <CoachFace coach={coach} size={56} />
        <div>
          <b>{info.name}</b>
          <small>{info.role}</small>
          <span className="coach-mc">Masterclass « {DIAGNOSTIC_MASTERCLASSES[masterclass].title} »</span>
        </div>
      </div>
      {children}
    </div>
  );
}

/** Encart des offres d'emploi Rebond : nombre d'offres en ligne (même source que la page d'accueil). */
function JobsBlock({ poste, locked }: { poste: string; locked: boolean }) {
  const { data } = useQuery<{ totalActiveJobs: number }>({
    queryKey: ["/api/public/job-pool-stats"],
    queryFn: async () => {
      const response = await fetch("/api/public/job-pool-stats");
      if (!response.ok) throw new Error("Failed to fetch job pool stats");
      return response.json();
    },
    staleTime: 10 * 60 * 1000,
  });
  return (
    <section className="promo" aria-labelledby="dgr-jobs">
      <div className="promo-t">
        <h2 id="dgr-jobs">Un poste fait pour vous est peut-être déjà en ligne</h2>
        <span className="promo-k">Rebond vous aide à le trouver.</span>
        <ul>
          <li><Check size={15} aria-hidden="true" />France Travail, l'APEC, les sites d'entreprises. Leurs offres sont réunies au même endroit.</li>
          <li><Check size={15} aria-hidden="true" />Mises à jour chaque jour.</li>
          <li><Check size={15} aria-hidden="true" />Triées selon votre profil.</li>
        </ul>
        <a className="promo-btn" href={`/emploi?q=${encodeURIComponent(poste)}`} target="_blank" rel="noopener" onClick={() => capture("diagnostic_lead_cta_clicked", { cta: "jobs", locked })}>
          Voir nos offres d'emploi <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      <div className="promo-v">
        {data?.totalActiveJobs ? <div className="pnum"><span>{data.totalActiveJobs.toLocaleString("fr-FR")}</span><b>offres d'emploi en ligne sur Rebond</b></div> : null}
      </div>
    </section>
  );
}

const CSS = `
  .dgr{min-height:100dvh}
  .dgr-main{max-width:900px;margin:0 auto;padding:32px 24px 100px;display:grid;gap:16px}
  .dgr-under-nav{padding-top:24px}
  .dgr-wait{margin:80px 0;text-align:center;color:var(--soft)}
  .dgr-p{margin:0;font-size:15px;line-height:1.6}
  .dgr-link{display:inline-flex;align-items:center;gap:6px;color:var(--ink);text-decoration:underline;text-underline-offset:3px;font-size:15px}
  .dgr-alert{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border:1px solid #efd3cb;background:#fbf1ee;border-radius:12px;padding:12px 16px;font-size:14px}
  .dgr-alert button{border:0;background:none;font:inherit;text-decoration:underline;cursor:pointer;color:var(--ink)}
  .op-head{background:var(--deep);color:#fff;border-radius:18px;padding:22px;display:grid;gap:18px}
  .op-head-t{display:grid;gap:6px}
  .op-head-t small{color:var(--lime);font-size:12.5px;font-weight:600}
  .op-head-t h1{margin:0;font-weight:800;font-size:clamp(20px,2.6vw,26px);line-height:1.2}
  .op-head-t span{opacity:.85;font-size:14.5px;line-height:1.55}
  .op-eta{margin:0;font-size:15px;color:var(--lime)}
  .op-eta b{font-weight:800;color:#fff}
  .op-sec{background:#fffdf8;border:1px solid var(--line);border-radius:18px;padding:20px;display:grid;gap:12px}
  .op-sec h2{margin:0;font-weight:800;font-size:19px;color:var(--ink)}
  .op-note{margin:-6px 0 0;font-size:13.5px;color:var(--soft)}
  .why-text{display:grid;gap:12px}
  .why-text p{margin:0;font-size:15px;line-height:1.65}
  .dgr-locked{min-height:0}
  .dgr-locked .llk-blur{gap:12px}
  .tl-acts .dgr-locked{list-style:none}
  .tl-acts .dgr-locked .llk-blur{display:grid;gap:10px;list-style:none;margin:0;padding:0}
  .promo{position:relative;background:var(--deep);color:#fff;border-radius:18px;padding:24px 22px 22px;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px;align-items:center;margin-top:8px}
  .promo-t{display:grid;gap:8px;align-content:start}
  .promo-t h2{margin:0;font-weight:800;font-size:clamp(18px,2.2vw,22px);line-height:1.2;color:#fff}
  .promo-k{color:var(--lime);font-weight:600;font-size:14.5px}
  .promo-t ul{margin:4px 0 6px;padding:0;list-style:none;display:grid;gap:6px;font-size:14px;opacity:.9}
  .promo-t li{display:grid;grid-template-columns:18px 1fr;gap:6px;align-items:start}
  .promo-t li svg{margin-top:3px;color:var(--lime)}
  .promo-btn{justify-self:start;display:inline-flex;align-items:center;gap:8px;background:var(--green);color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px;transition:background-color .15s}
  .promo-btn:hover{background:#34a52c}
  .promo-btn:focus-visible,.op-cta-btn:focus-visible,.mchip:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .promo-v{display:grid;justify-items:center}
  .promo-video{position:relative;margin:0;width:min(100%,190px)}
  .promo-video figcaption{position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:1;white-space:nowrap;background:#fff;color:var(--deep);border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:700}
  .promo-video video{display:block;width:100%;aspect-ratio:9/14;object-fit:cover;border-radius:14px;background:var(--ink)}
  .pnum{display:grid;gap:4px;text-align:center}
  .pnum span{font-weight:800;font-size:clamp(30px,4vw,40px);line-height:1;color:var(--lime);font-variant-numeric:tabular-nums}
  .pnum b{font-size:14px}
  .pnum small{font-size:12px;opacity:.6}
  .tl{list-style:none;margin:0;padding:0;display:grid}
  .tl-ph{display:grid;grid-template-columns:28px minmax(0,1fr);gap:0 16px}
  .tl-mark{position:relative;display:flex;justify-content:center}
  .tl-mark::before{content:"";position:absolute;top:0;bottom:0;width:2px;background:#cfe0c4}
  .tl-ph:first-child .tl-mark::before{top:10px}
  .tl-end .tl-mark::before{bottom:auto;height:10px}
  .tl-mark i{position:relative;margin-top:4px;width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--green)}
  .tl-end .tl-mark i{background:var(--green);width:18px;height:18px}
  .tl-body{padding-bottom:22px;display:grid;gap:4px;min-width:0}
  .tl-end .tl-body{padding-bottom:0}
  .tl-when{margin:0;font-size:12.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--green)}
  .tl-body h3{margin:0 0 4px;font-size:18px;font-weight:800}
  .tl-acts{list-style:none;margin:0;padding:0;display:grid;gap:10px}
  .tl-acts li{display:grid;gap:5px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:#fff}
  .tl-acts .dgr-locked{padding:0;border:0;background:none}
  .tl-acts b{font-size:15.5px;line-height:1.35}
  .tl-acts .m{display:flex;flex-wrap:wrap;gap:6px}
  .tl-freq{justify-self:start;font-size:12px;font-weight:700;color:var(--ink);background:var(--lime);border-radius:999px;padding:3px 10px}
  .tl-est{margin:0;font-size:13.5px;color:var(--soft)}
  .mchip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:#f1f6ec;border:1px solid #d9e8cf;color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer}
  .mchip:hover{border-color:var(--green)}
  .coaches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .coach{border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px;display:grid;gap:10px;align-content:start}
  .coach-h{display:flex;gap:12px;align-items:center}
  .coach-h b{display:block;font-size:16px}
  .coach-h small{display:block;font-size:12.5px;color:var(--soft)}
  .coach-mc{display:block;font-size:12px;font-weight:700;color:var(--green);margin-top:2px}
  .coach-mods{list-style:none;margin:0;padding:0;display:grid;gap:0}
  .coach-mods li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
  .coach-mods a{color:var(--ink);font-weight:600;text-decoration:none}
  .coach-mods a:hover{color:var(--green)}
  .coach-mods span{font-size:12px;color:var(--soft);white-space:nowrap}
  .coach-mods-blur{filter:blur(5px);user-select:none;opacity:.8}
  .coach-mod-t{font-size:14px!important;color:var(--ink)!important;font-weight:600}
  .op-cta{background:var(--lime);border-radius:18px;padding:18px 20px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-top:8px}
  .op-cta b{font-size:16px;font-weight:800}
  .op-cta-btn{display:inline-flex;align-items:center;border:0;background:var(--green);color:#fff;border-radius:12px;padding:12px 20px;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
  .op-cta-btn:disabled{opacity:.6;cursor:wait}
  @media(max-width:700px){.promo{grid-template-columns:1fr}.coaches{grid-template-columns:1fr}}
  @media(max-width:520px){.dgr-main{padding:20px 16px 60px}.op-head,.op-sec{padding:16px}}
`;
