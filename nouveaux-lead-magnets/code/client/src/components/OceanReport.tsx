import { useId } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { OCEAN_DIMENSIONS, OCEAN_ORDER, oceanPairKey, sortedTraits, type OceanDimension, type OceanResult } from "@shared/ocean";
import { OceanPentagon } from "@/components/OceanPentagon";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { RiasecLeadJobSearch } from "@/components/RiasecLeadJobSearch";
import { OceanReportLocked } from "@/components/OceanReportLocked";
import { OceanMasterclassPromotion } from "@/components/OceanMasterclassPromotion";
import { capture } from "@/lib/posthog";
import { useAuth } from "@/hooks/useAuth";
import { OCEAN_PAIR_READINGS, OCEAN_READINGS } from "@/lib/oceanPresentation";
import { oceanJobSearchTitle } from "@/lib/oceanLeadJourney";
import heroBg from "@/assets/hero-bg-banner-1774607937452.jpg";

const copy = {
  fr: {
    kicker: "Test OCEAN",
    score: "Vos 5 scores", reading: "Ce que dit votre profil",
    drives: "Vos 2 traits dominants, en détail", jobs: "Des pistes de métiers qui vous ressemblent",
    env: "Où vous serez à l'aise", low: "Où vous risquez de ne pas être à l'aise",
    cv: "Mots-clés pour votre CV",
    cvExtra: "Compléments personnalisés",
    locked: "Réservé aux membres",
    retake: "Repasser le test", cvLink: "Vérifier mon CV avec ces mots-clés",
    historical: "Interprétation historique",
    history: "Les psychologues du travail utilisent le modèle OCEAN depuis les années 1980 pour décrire la personnalité sans jugement de valeur. Aucun trait n'y est meilleur qu'un autre.",
    reconstructed: "Rapport reconstruit à partir des scores conservés. Les rubriques manquantes sont des pistes indicatives.",
    originPublic: "Test passé sur Rebond", originMasterclass: "Test passé en masterclass",
    date: "Terminé le", noDate: "Date indisponible",
    interpretation: "Test de personnalité OCEAN. Il décrit votre façon d'être, pas vos compétences. Utilisez-le comme un repère, à croiser avec votre expérience.",
    editorial: "Lecture éditoriale, non rédigée par IA.",
    clarity: ["Un profil net", "Un profil nuancé", "Un profil polyvalent"],
    alternative: "Profils à explorer aussi", flatNote: "Vos scores sont proches, ces écarts restent donc faibles. Prenez ces mises en garde comme des points à vérifier, pas comme des interdits.",
    activities: "Ce que vous aimez faire", strengths: "Vos points forts",
    seen: "Comment les autres vous voient", drains: "Ce qui vous épuise",
    discover: "Découvrir ce métier", seeJobs: "Voir les offres de ce métier",
    hiddenScore: "score caché", hiddenScores: "scores cachés",
    hiddenTip: "conseil caché", hiddenTips: "conseils cachés",
    hiddenRole: "métier caché", hiddenRoles: "métiers cachés",
    hiddenEnvironment: "environnement caché", hiddenCaution: "mise en garde cachée",
    hiddenPoints: "points cachés",
    hiddenJob: "Métier à découvrir", hiddenJobWhy: "Cette piste professionnelle est réservée aux membres.",
    lockedKeyword: "mot-clé métier",
    extraEnvironments: "Autres repères enregistrés",
  },
  en: {
    kicker: "OCEAN test",
    score: "Your 5 scores", reading: "What your profile says",
    drives: "Your 2 dominant traits, in detail", jobs: "Career ideas that may feel like you",
    env: "Where you may feel at ease", low: "Where you may feel less at ease",
    cv: "CV keywords",
    cvExtra: "Personalised additions",
    locked: "Members only",
    retake: "Take the test again", cvLink: "Check my CV with these keywords",
    historical: "Historical interpretation",
    history: "Work psychologists have used the OCEAN model since the 1980s to describe personality without value judgement. No trait is better than another.",
    reconstructed: "Reconstructed from saved scores. Missing sections are indicative guidance.",
    originPublic: "Taken on Rebond", originMasterclass: "Taken in a masterclass",
    date: "Completed", noDate: "Date unavailable",
    interpretation: "OCEAN personality test. It describes how you are, not your skills. Use it as a reference point, alongside your experience.",
    editorial: "Editorial reading, not written by AI.",
    clarity: ["A clear profile", "A nuanced profile", "A versatile profile"],
    alternative: "Nearby profiles to explore", flatNote: "Your scores are close together, so these differences remain small. Treat these cautions as points to check rather than rules.",
    activities: "What you enjoy doing", strengths: "Your strengths",
    seen: "How others see you", drains: "What drains you",
    discover: "Discover this role", seeJobs: "See openings for this role",
    hiddenScore: "hidden score", hiddenScores: "hidden scores",
    hiddenTip: "hidden tip", hiddenTips: "hidden tips",
    hiddenRole: "hidden role", hiddenRoles: "hidden roles",
    hiddenEnvironment: "hidden environment", hiddenCaution: "hidden caution",
    hiddenPoints: "hidden points",
    hiddenJob: "Role to discover", hiddenJobWhy: "This career option is for members.",
    lockedKeyword: "role keyword",
    extraEnvironments: "Other saved pointers",
  },
} as const;

function dimensionName(dim: OceanDimension, locale: "fr" | "en") {
  return locale === "en" ? OCEAN_DIMENSIONS[dim].labelEn : OCEAN_DIMENSIONS[dim].label;
}

function dateLabel(value: string | undefined, locale: "fr" | "en") {
  if (!value || Number.isNaN(Date.parse(value))) return copy[locale].noDate;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric", month: "long", year: "numeric",
  }).format(new Date(value));
}

function roundedScore(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value / 10) * 10));
}

export function OceanReport({ result, locale: interfaceLocale, onOpenLogin, onSearchJob, showMasterclassPromotion = false, retakeHref, embedded = false }: {
  result: OceanResult; onOpenLogin?: () => void; onOpenRegister?: () => void;
  locale?: "fr" | "en";
  onSearchJob?: (title: string, withCity: boolean) => void;
  showMasterclassPromotion?: boolean;
  retakeHref?: string;
  embedded?: boolean;
}) {
  const { isAuthenticated } = useAuth();
  const unlockId = useId();
  const report = result.report;
  const locale = interfaceLocale || (report.locale === "en" ? "en" : "fr");
  const t = copy[locale];
  const locked = Boolean(report.locked);
  const scores = Object.fromEntries(OCEAN_ORDER.map(dim => [
    dim, locked ? roundedScore(report.scores[dim]) : report.scores[dim],
  ])) as Record<OceanDimension, number>;
  const sorted = sortedTraits(scores);
  // Canonical O-C-E-A-N bar order, like RIASEC keeps Holland's order.
  const scoreOrder = [...OCEAN_ORDER];
  const top = report.code.slice(0, 2);
  const bottom = sorted.slice(-2).reverse();
  const clarityLevel = report.flat ? 2 : report.scores[sorted[0]] - report.scores[sorted[2]] >= 15 ? 0 : 1;
  const pair = OCEAN_PAIR_READINGS[oceanPairKey(top[0], top[1])][locale];
  // The second trait is nearly tied with the third: the neighbouring profile is worth a look.
  const alternatives = report.scores[sorted[1]] - report.scores[sorted[2]] < 8
    ? [[sorted[0], sorted[2]].map(dim => OCEAN_DIMENSIONS[dim].letter).join("")].filter(code => code !== report.letters) : [];
  const scrollToUnlock = () => {
    const panel = document.getElementById(unlockId);
    panel?.scrollIntoView({ behavior: "smooth", block: "center" });
    panel?.focus({ preventScroll: true });
  };
  const inlinePlural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const lockRest = (
    items: ReactNode[],
    label: string,
    options: { first?: boolean; list?: boolean; partial?: boolean; keep?: number } = {},
  ): ReactNode[] => {
    const { first = false, list = false, partial = false, keep = 1 } = options;
    if (!locked || items.length <= keep) return items;
    return [
      ...items.slice(0, keep),
      <OceanReportLocked
        key="locked-rest"
        label={label}
        list={list}
        partial={partial}
        first={first}
        id={first ? unlockId : undefined}
        onUnlock={onOpenLogin}
        locale={locale}
      >
        {items.slice(keep)}
      </OceanReportLocked>,
    ];
  };
  const fake = (value: string) => <span aria-label={t.locked} className="olr-masked">{value}</span>;
  const scoreLabel = (dim: OceanDimension) => locked ? fake("00") : String(report.scores[dim]);
  const reportDate = dateLabel(result.completedAt, locale);
  const profileKeywords = new Set(top.flatMap(dim => OCEAN_READINGS[dim][locale].cvKeywords));
  const personalizedKeywords = [...new Set(report.cvKeywords || [])].filter(word => !profileKeywords.has(word));
  const extraEnvironments = report.environments || [];
  const firstName = dimensionName(top[0], locale).toLowerCase();
  const clarityText = clarityLevel === 2
    ? locale === "fr"
      ? "Vos traits sont proches les uns des autres. Vous pouvez vous sentir à l'aise dans des métiers très différents. Choisissez plutôt sur l'équipe, l'ambiance et les conditions de travail."
      : "Your traits are close together. You may feel at ease in very different kinds of work. Choose based on the team, atmosphere and working conditions instead."
    : clarityLevel === 0
      ? locale === "fr"
        ? `Votre ${firstName} se détache clairement. Visez des postes où ${OCEAN_READINGS[top[0]].fr.core} est au cœur du travail, pas un simple bonus.`
        : `Your ${firstName} clearly stands out. Aim for roles where ${OCEAN_READINGS[top[0]].en.core} is at the heart of the work, not just a simple bonus.`
      : locale === "fr"
        ? "Votre premier trait mène, mais d'autres comptent presque autant. Un poste qui n'en sollicite qu'un risque de vous lasser. Cherchez ceux qui en combinent deux."
        : "Your first trait leads, but others matter almost as much. A role that draws on only one may tire you. Look for roles that combine two.";

  const readingItems: ReactNode[] = [
    <article key="clarity"><h3>{t.clarity[clarityLevel]}</h3><p>{clarityText}</p></article>,
    <article key="pair"><h3>{pair.title}</h3><p>{pair.text}</p></article>,
    ...(alternatives.length > 0 ? [
      <article key="alternatives">
        <h3>{t.alternative} : {locked ? fake("AB") : alternatives.join(", ")}</h3>
        <p>{locale === "fr"
          ? "Votre deuxième trait est presque à égalité avec un autre. Regardez aussi les pistes de métiers de ce profil voisin."
          : "Your second trait is nearly tied with another. The career ideas of this nearby profile are worth a look too."}</p>
      </article>,
    ] : []),
  ];
  const jobCards = (report.jobs || []).map((job, index) => (
    <li key={`job-${index}`}>
      <strong>{locked ? fake(t.hiddenJob) : job.title}</strong>
      <p className={locked && index >= 2 ? "olr-masked-block" : undefined}>
        {locked && index >= 2 ? t.hiddenJobWhy : job.why}
      </p>
      {locked
        ? <button type="button" onClick={scrollToUnlock} className="olr-discover">{t.discover}<ArrowRight size={16} /></button>
        : <div className="olr-job-search"><RiasecLeadJobSearch jobTitle={oceanJobSearchTitle(job.title)} signedIn={isAuthenticated} locale={locale} onLocked={scrollToUnlock}
          onSearch={withCity => { onSearchJob?.(job.title, withCity); capture("ocean_lead_job_clicked", { with_city: withCity }); }}
          label={t.seeJobs} /></div>}
    </li>
  ));
  const jobRows: ReactNode[] = [];
  if (locked) {
    for (let start = 2; start < jobCards.length; start += 2) {
      const row = jobCards.slice(start, start + 2);
      jobRows.push(
        <OceanReportLocked
          key={`jobs-${start}`}
          label={inlinePlural(row.length, t.hiddenRole, t.hiddenRoles)}
          list
          partial
          onUnlock={onOpenLogin}
          locale={locale}
        >
          {row}
        </OceanReportLocked>,
      );
    }
  }

  return <article className={`olr-report${embedded ? " olr-report--embedded" : ""}`} key={result.id} data-testid="ocean-report">
    <style>{OCEAN_REPORT_CSS + OCEAN_REPORT_EXTRA_CSS}</style>
    <header className="olr-top" style={{ backgroundImage: `url(${heroBg})` }}>
      <div className="olr-top-inner">
        <div>
          <p className="olr-kicker">{t.kicker}</p>
          <div className="olr-letters" data-testid="ocean-letters" aria-label={`${locale === "fr" ? "Profil" : "Profile"} ${report.letters}`}>
            {report.code.map(dim => <span key={dim}>{OCEAN_DIMENSIONS[dim].letter}</span>)}
          </div>
          <p className="olr-names">{top.map(d => dimensionName(d, locale)).join(" · ")}</p>
          <p className="olr-summary">{report.summary}</p>
          {report.reconstructed && <p className="olr-reconstructed">{t.reconstructed}</p>}
          {!locked && <section className="olr-history">
            <h2>{t.historical}</h2>
            {report.historicalInterpretation
              ? <SafeMarkdown className="olr-history-content">{report.historicalInterpretation}</SafeMarkdown>
              : <div className="olr-history-content"><p>{t.history}</p></div>}
          </section>}
        </div>
        <div className="olr-hex"><OceanPentagon scores={scores} highlight={top} size={340} animate locale={locale} dark /></div>
      </div>
    </header>

    <main className="olr-main">
    <section className="olr-block olr-score-section">
      <h2>{t.score}</h2>
      <div className="olr-bars">
        {lockRest(scoreOrder.map((dim, index) => <div key={dim} className="olr-bar-row">
          <span className={top.includes(dim) ? "is-top" : ""}>{dimensionName(dim, locale)}</span>
          <div className={`olr-bar-track ${locked && index > 0 ? "olr-masked-block" : ""}`}>
            <div className={`olr-bar-fill ${top.includes(dim) ? "top" : ""}`} style={{ width: `${scores[dim]}%` }} />
          </div>
          <span className="olr-score-value">{scoreLabel(dim)}</span>
        </div>), inlinePlural(scoreOrder.length - 1,
          t.hiddenScore, t.hiddenScores), { first: true, partial: true })}
      </div>
    </section>

    <section className="olr-block">
      <h2>{t.reading}</h2>
      <div className="olr-reading">{lockRest(
        readingItems,
        inlinePlural(readingItems.length - 1, t.hiddenTip, t.hiddenTips),
      )}</div>
    </section>

    {showMasterclassPromotion && <OceanMasterclassPromotion locale={locale} letters={report.letters} locked={locked} />}

    <section className="olr-block">
      <h2>{t.drives}</h2>
      <div className="olr-profiles">
        {top.map(dim => {
          const reading = OCEAN_READINGS[dim][locale];
          return <article key={dim} className="olr-profile">
            <header>
              <span aria-hidden="true" className="olr-letter">{OCEAN_DIMENSIONS[dim].letter}</span>
              <div><h3>{dimensionName(dim, locale)} · {scoreLabel(dim)}/100</h3><p>{reading.drive}</p></div>
            </header>
            <OceanReportLocked
              label={inlinePlural(5, t.hiddenPoints, t.hiddenPoints)}
              partial
              onUnlock={onOpenLogin}
              locale={locale}
              enabled={locked}
            >
              <dl>
                <dt>{t.activities}</dt><dd className={locked ? "olr-masked-block" : undefined}>{reading.activities}</dd>
                <dt>{t.strengths}</dt><dd className={locked ? "olr-masked-block" : undefined}><ul>{reading.strengths.map(item => <li key={item}>{item}</li>)}</ul></dd>
                <dt>{t.seen}</dt><dd className={locked ? "olr-masked-block" : undefined}>{reading.seen}</dd>
                <dt>{t.drains}</dt><dd className={locked ? "olr-masked-block" : undefined}>{reading.drains}</dd>
                <dt>{t.cv}</dt>
                <dd className={`olr-chips ${locked ? "olr-masked-block" : ""}`}>
                  {reading.cvKeywords.map((word, index) => <span key={`${word}-${index}`}>{locked ? t.lockedKeyword : word}</span>)}
                </dd>
              </dl>
            </OceanReportLocked>
          </article>;
        })}
      </div>
      {!locked && personalizedKeywords.length > 0 && <div className="olr-personalized">
        <h3>{t.cvExtra}</h3>
        <div>{personalizedKeywords.map(word => <span key={word}>{word}</span>)}</div>
      </div>}
    </section>

    <section className="olr-block">
      <h2>{t.jobs}</h2>
      <ul className="olr-jobs">{locked ? [...jobCards.slice(0, 2), ...jobRows] : jobCards}</ul>
    </section>

    <section className="olr-block">
      <h2>{t.env}</h2>
      <div className="olr-env">
        {lockRest(top.map(dim => <article key={dim}>
          <span aria-hidden="true" className="olr-letter">{OCEAN_DIMENSIONS[dim].letter}</span>
          <div><h3>{dimensionName(dim, locale)} · {scoreLabel(dim)}/100</h3><p>{OCEAN_READINGS[dim][locale].thrive}</p></div>
        </article>), `1 ${t.hiddenEnvironment}`)}
      </div>
      {!locked && extraEnvironments.length > 0 && <p className="olr-extra-label">{t.extraEnvironments}</p>}
      {!locked && extraEnvironments.map((item, index) => (
        <p key={`environment-${index}`} className="olr-extra">{item}</p>
      ))}
    </section>

    <section className="olr-block">
      <h2>{t.low}</h2>
      <div className="olr-env olr-env--low">{lockRest(bottom.map(dim => <article key={dim}>
        <span aria-hidden="true" className="olr-letter">{OCEAN_DIMENSIONS[dim].letter}</span>
        <div>
        <h3>{dimensionName(dim, locale)} · {scoreLabel(dim)}/100</h3>
        <p>{OCEAN_READINGS[dim][locale].struggle}</p>
        </div>
      </article>), `1 ${t.hiddenCaution}`)}</div>
      {report.flat && <p className="olr-aside">{t.flatNote}</p>}
    </section>

    <footer className="olr-actions">
      <a href="/analyse-cv" target="_blank" rel="noopener noreferrer" className="olr-primary">{t.cvLink}<ArrowRight size={16} /></a>
      <a href={retakeHref ?? `/test-ocean${locale === "en" ? "?lng=en" : ""}`}
        {...(retakeHref ? {} : { target: "_blank", rel: "noopener noreferrer" })} className="olr-link"><RotateCcw size={14} />{t.retake}</a>
      <p className="olr-note">{t.interpretation}</p>
    </footer>
    <div className="olr-origin">
      <span>{result.origin === "masterclass" ? t.originMasterclass : t.originPublic}</span><span>{t.date} {reportDate}</span>
      {!report.aiWritten && <span data-testid="ocean-editorial-notice">{t.editorial}</span>}
    </div>
    </main>
  </article>;
}

const OCEAN_REPORT_CSS = `
  .olr-report{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--muted:#5d6f60;--line:#dbe3d5;--paper:#fbf8f1;display:block;min-height:100dvh;background:var(--paper);color:var(--ink);font-family:Figtree,sans-serif}
  .olr-report *{box-sizing:border-box}
  .olr-top{margin-top:-85px;padding:140px 24px 60px;background-color:#0b3a13;background-position:center;background-size:cover;background-repeat:no-repeat;color:#fff}
  .olr-top-inner{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:32px;align-items:center;max-width:960px;margin:0 auto}
  .olr-kicker{margin:0;color:#fff;font-size:18px}
  .olr-letters{display:flex;gap:12px;margin:16px 0 0}
  .olr-letters span{display:grid;width:76px;height:88px;place-items:center;border-radius:18px;background:#fff;color:var(--deep);font-size:46px;font-weight:700;animation:olr-pop .5s cubic-bezier(.2,.8,.2,1) both}
  .olr-letters span:nth-child(2){animation-delay:.25s}.olr-letters span:nth-child(3){animation-delay:.5s}
  @keyframes olr-pop{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
  .olr-names{margin:14px 0 0;color:#fff;font-size:19px;font-weight:600}
  .olr-summary{max-width:520px;margin:16px 0 0;color:#e3eedc;font-size:17px;line-height:1.6}
  .olr-hex{display:flex;justify-content:center}.olr-hex svg{color:#e3eedc}
  .olr-reconstructed{margin:14px 0 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.12);font-size:13px;line-height:1.5;color:#e3eedc}
  .olr-history{margin-top:18px;padding-left:14px;border-left:2px solid rgba(255,255,255,.45)}
  .olr-history>h2{margin:0;color:#fff;font-size:14px;font-weight:700}
  .olr-history-content{margin-top:10px;color:#e3eedc;font-size:14px;line-height:1.65;overflow-wrap:anywhere}
  .olr-history-content :is(h1,h2,h3,h4,h5,h6){margin:18px 0 8px;color:#fff;font-size:16px;line-height:1.4;font-weight:700}
  .olr-history-content p{margin:8px 0}
  .olr-history-content :is(strong,b){color:#fff;font-weight:700}
  .olr-history-content :is(ul,ol){margin:10px 0;padding-left:24px}
  .olr-history-content ul{list-style:disc}.olr-history-content ol{list-style:decimal}
  .olr-history-content li{margin:6px 0;padding-left:3px}
  .olr-history-content li::marker{color:#fff}
  .olr-history-content a{color:#fff;text-decoration:underline;text-underline-offset:3px}
  .olr-history-content blockquote{margin:12px 0;padding-left:12px;border-left:2px solid #e3eedc}
  .olr-history-content pre{max-width:100%;overflow-x:auto;white-space:pre-wrap}
  .olr-history-content img{max-width:100%;height:auto}
  .olr-history-content>:first-child{margin-top:0}.olr-history-content>:last-child{margin-bottom:0}
  .olr-main{position:relative;max-width:860px;margin:0 auto;padding:0 24px 100px}
  .olr-origin{display:flex;flex-wrap:wrap;gap:6px 20px;margin:18px 0 0;color:#7b8c7e;font-size:12px}
  .olr-block{margin-top:64px}.olr-block h2{margin:0 0 18px;color:var(--deep);font-size:28px;letter-spacing:-.035em}
  .olr-bars{display:grid;gap:12px}
  .olr-bar-row{display:grid;grid-template-columns:150px minmax(0,1fr) 44px;gap:12px;align-items:center;font-size:15px}
  .olr-bar-row>span:first-child{color:#405b47}.olr-bar-row>span:first-child.is-top{color:var(--deep);font-weight:600}
  .olr-bar-track{height:10px;overflow:hidden;border-radius:999px;background:#e4ebdf}
  .olr-bar-fill{height:100%;border-radius:inherit;background:#9fc792;transition:width .45s ease}.olr-bar-fill.top{background:var(--green)}
  .olr-score-value{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
  .olr-masked{display:inline-block;filter:blur(7px);user-select:none;pointer-events:none}
  .olr-jobs strong .olr-masked{filter:blur(9px)}
  .olr-locked{position:relative;grid-column:1/-1;min-height:120px}
  .olr-locked-content{display:grid;gap:inherit;filter:blur(7px);opacity:.7;user-select:none;pointer-events:none}
  .olr-locked-partial{user-select:none}
  .olr-masked-block{filter:blur(6px);opacity:.75;user-select:none}
  .olr-lock-stack{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 8px}
  .olr-lock-pill{position:relative;display:flex;max-width:100%;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 10px;padding:5px 5px 5px 14px;border:1px solid #b9d3ad;border-radius:999px;background:#fff;box-shadow:0 10px 24px rgba(8,43,27,.12);color:var(--deep)}
  .olr-lock-pill>span{font-size:14px;font-weight:700}
  .olr-lock-pill>button{padding:8px 16px;border:0;border-radius:999px;background:var(--green);color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:background-color .15s}
  .olr-lock-pill>button:hover:not(:disabled){background:#247a1f}
  .olr-lock-pill>button:disabled{cursor:not-allowed;opacity:.55}
  .olr-lock-pill button:focus-visible{outline:3px solid #9fc792;outline-offset:2px}
  .olr-lock-pill:focus-visible{outline:3px solid #9fc792;outline-offset:3px}
  .olr-bars .olr-locked-partial{display:grid;gap:12px}
  .olr-bars .olr-lock-stack{left:162px;padding:0}
  .olr-profile .olr-lock-stack{left:220px;padding:0}
  .olr-jobs .olr-locked-partial,.olr-jobs .olr-locked-content{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:0;padding:0;list-style:none}
  .olr-jobs li.olr-locked{display:block;padding:0;border:0;border-radius:0;background:none}
  .olr-jobs .olr-locked-partial{grid-column:1/-1}
  .olr-profiles .olr-locked-content{gap:18px}
  .olr-env .olr-locked-content{gap:22px}
  .olr-reading .olr-locked-content{display:grid;gap:0}
  .olr-reading{display:grid;border-top:1px solid var(--line)}
  .olr-reading article{padding:16px 0;border-bottom:1px solid var(--line)}
  .olr-reading h3,.olr-profile h3,.olr-env h3{margin:0;color:var(--deep);font-size:17px;font-weight:700}
  .olr-reading p{margin:4px 0 0;color:var(--muted);line-height:1.6}
  .olr-profiles{display:grid;gap:18px}
  .olr-profile{padding:22px;border:1px solid var(--line);border-radius:18px;background:#fff}
  .olr-profile header,.olr-env article{display:grid;grid-template-columns:48px 1fr;gap:14px;align-items:start}
  .olr-profile header>span:first-child,.olr-letter{display:grid;width:48px;height:48px;place-items:center;border-radius:14px;background:var(--deep);color:#fff;font-size:22px;font-weight:700}
  .olr-profile header p{margin:4px 0 0;color:var(--muted);line-height:1.55}
  .olr-profile dl{display:grid;grid-template-columns:200px 1fr;gap:12px 20px;margin:20px 0 0;padding-top:18px;border-top:1px solid #edf1ea}
  .olr-profile dt{color:var(--deep);font-size:14px;font-weight:600}
  .olr-profile dd{margin:0;color:#405b47;font-size:15px;line-height:1.55}
  .olr-profile dd ul{margin:0;padding-left:18px;list-style:disc}
  .olr-chips{display:flex;flex-wrap:wrap;gap:6px}.olr-chips span{padding:3px 10px;border-radius:999px;background:#eef4ea;color:var(--deep);font-size:13px}
  .olr-personalized{margin-top:18px;padding:18px;border:1px solid var(--line);border-radius:14px;background:#f4f6ef}
  .olr-personalized h3{margin:0;color:var(--deep);font-size:15px}
  .olr-personalized>div{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .olr-personalized span{padding:4px 10px;border:1px solid var(--line);border-radius:999px;background:#fff;font-size:13px}
  .olr-jobs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:0;padding:0;list-style:none}
  .olr-jobs>li,.olr-jobs .olr-locked-partial>li{display:flex;flex-direction:column;padding:18px;border:1px solid var(--line);border-radius:16px;background:#fff}
  .olr-jobs strong{display:block;color:var(--deep);font-size:17px;font-weight:700}.olr-jobs li:not(.olr-locked)>p{flex:1;margin:8px 0 14px;color:#405b47;font-size:15px;line-height:1.55}
  .olr-job-search{margin-top:auto}.olr-job-search>div{max-width:none}
  .olr-discover{display:flex;width:100%;min-height:46px;align-items:center;justify-content:center;gap:8px;margin-top:auto;padding:11px 16px;border:0;border-radius:12px;background:var(--green);color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
  .olr-env{display:grid;gap:22px}.olr-env p{margin:6px 0 0;color:#405b47;font-size:16px;line-height:1.7}
  .olr-env--low .olr-letter{background:#e4ebdf;color:var(--deep)}.olr-aside{margin:18px 0 0;color:var(--muted);font-size:14px;line-height:1.6}
  .olr-extra-label{margin:18px 0 0;color:#7b8c7e;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.07em}
  .olr-extra{margin:8px 0 0;color:#405b47;font-size:15px;line-height:1.6}
  .olr-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px 28px;margin-top:28px}
  .olr-primary{display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:12px;background:var(--green);color:#fff;font-weight:600;text-decoration:none}
  .olr-link{display:inline-flex;align-items:center;gap:6px;color:var(--ink);font-size:15px;text-decoration:underline;text-underline-offset:3px}
  .olr-note{width:100%;margin:0;color:#7b8c7e;font-size:12px;line-height:1.6}
  .olr-promo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px;align-items:center;margin-top:64px;padding:40px;border-radius:24px;background-color:#0b3a13;background-position:center;background-size:cover;color:#fff}
  .olr-promo h2{margin:0;color:#fff;font-size:30px;line-height:1.2;letter-spacing:-.035em}
  .olr-promo h2 span{display:block;color:#b8e388}
  .olr-promo ul{display:grid;gap:14px;margin:24px 0 0;padding:0;list-style:none}
  .olr-promo li{display:grid;grid-template-columns:26px 1fr;gap:12px;color:#e3eedc;font-size:16px;line-height:1.55}
  .olr-promo li svg{width:26px;height:26px;padding:5px;border-radius:50%;background:#2d9326;color:#fff}
  .olr-promo-cta{display:inline-flex;align-items:center;gap:8px;margin-top:28px;padding:13px 20px;border-radius:12px;background:#fff;color:var(--deep);font-size:16px;font-weight:700;text-decoration:none;transition:background-color .15s}
  .olr-promo-cta:hover{background:#e9f4e1}.olr-promo-cta:focus-visible{outline:3px solid #b8e388;outline-offset:2px}
  .olr-promo-video{display:flex;justify-content:center}
  .olr-promo-video figure{position:relative;width:100%;max-width:300px;margin:0}
  .olr-promo-video figcaption{position:absolute;z-index:1;top:14px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:6px 14px;border-radius:999px;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.18);color:var(--deep);font-size:13px;font-weight:700}
  .olr-promo-video video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:18px;background:#082b1b;box-shadow:0 20px 44px rgba(0,0,0,.35)}
  @media(max-width:800px){.olr-promo{grid-template-columns:1fr;padding:28px 22px}.olr-promo h2{font-size:25px}.olr-promo-video figure{max-width:260px}.olr-profile .olr-lock-stack,.olr-bars .olr-lock-stack{left:0}.olr-top-inner{grid-template-columns:1fr}.olr-jobs,.olr-jobs .olr-locked-content,.olr-jobs .olr-locked-partial{grid-template-columns:1fr}.olr-profile dl{grid-template-columns:1fr;gap:4px}.olr-profile dd{margin-bottom:10px}}
  @media(max-width:520px){.olr-lock-pill{gap:8px;padding-left:12px}.olr-lock-pill>span{font-size:13px}.olr-lock-pill>button{padding:8px 12px;font-size:13px}.olr-top{padding:110px 16px 40px}.olr-main{padding:0 16px 60px}.olr-letters span{width:62px;height:72px;font-size:38px}.olr-bar-row{grid-template-columns:110px minmax(0,1fr) 36px;font-size:14px}}
  .olr-report--embedded{min-height:0}
  .olr-report--embedded .olr-top{margin-top:0;padding:32px 24px}
  @media(max-width:520px){.olr-report--embedded .olr-top{padding:24px 16px}}
  @media(prefers-reduced-motion:reduce){.olr-letters span{animation:none}.olr-bar-fill{transition:none}}
`;
const OCEAN_REPORT_EXTRA_CSS = `
  .olr-promo-more{display:block;width:fit-content;margin-top:14px;color:#fff;font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
  .olr-promo-more:focus-visible{outline:3px solid #b8e388;outline-offset:2px}
`;
