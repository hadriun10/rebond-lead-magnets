import { useEffect, useRef, useState } from "react";
import { Check, ArrowLeft, ArrowRight, X } from "lucide-react";
import { Link } from "wouter";
import { OceanPentagon } from "@/components/OceanPentagon";
import { OCEAN_ORDER, type OceanDimension } from "@shared/ocean";
import { capture } from "@/lib/posthog";
import logo from "@/assets/rebond-logo-h96.webp";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useTicker(steps: number, ms: number) {
  const [tick, setTick] = useState(() => reducedMotion() ? steps - 1 : 0);
  useEffect(() => {
    if (reducedMotion()) return;
    const id = window.setInterval(() => setTick(value => (value + 1) % steps), ms);
    return () => window.clearInterval(id);
  }, [steps, ms]);
  return tick;
}

export function OceanAnswerGuidance({ locale }: { locale: "fr" | "en" }) {
  const guidance = locale === "fr"
    ? [
      "Répondez spontanément, sans chercher la réponse idéale.",
      "Pensez à qui vous êtes vraiment, pas à qui vous aimeriez être.",
      "Il n'y a ni bonne ni mauvaise réponse.",
    ]
    : [
      "Answer spontaneously, without looking for the ideal answer.",
      "Think about who you really are, not who you would like to be.",
      "There are no right or wrong answers.",
    ];
  return <ul className="oli-guidance">
    {guidance.map(item => <li key={item}>{item}</li>)}
  </ul>;
}

const DEMO_PROFILES: Array<Record<OceanDimension, number>> = [
  { openness: 30, conscientiousness: 30, extraversion: 30, agreeableness: 30, neuroticism: 30 },
  { openness: 58, conscientiousness: 50, extraversion: 62, agreeableness: 44, neuroticism: 40 },
  { openness: 70, conscientiousness: 64, extraversion: 52, agreeableness: 56, neuroticism: 48 },
  { openness: 82, conscientiousness: 74, extraversion: 45, agreeableness: 58, neuroticism: 51 },
];
const DEMO_CODE: OceanDimension[] = ["openness", "conscientiousness"];

function ProfileDemo({ locale }: { locale: "fr" | "en" }) {
  const tick = useTicker(DEMO_PROFILES.length + 3, 900);
  const target = DEMO_PROFILES[Math.min(tick, DEMO_PROFILES.length - 1)];
  const settled = tick >= DEMO_PROFILES.length - 1;
  const [scores, setScores] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reducedMotion()) { setScores(target); return; }
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      const ease = 1 - (1 - t) ** 3;
      const next = Object.fromEntries(OCEAN_ORDER.map(dim => [dim, origin[dim] + (target[dim] - origin[dim]) * ease])) as Record<OceanDimension, number>;
      from.current = next;
      setScores(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <div className="oli-card oli-profile" aria-hidden="true">
    <OceanPentagon scores={scores} highlight={settled ? DEMO_CODE : []} size={210} locale={locale} />
    <div className={`oli-code ${settled ? "on" : ""}`}>{["O", "C"].map((letter, i) =>
      <span key={letter} style={{ transitionDelay: `${i * 140}ms` }}>{letter}</span>)}</div>
  </div>;
}

const DEMO_JOBS = [
  { title: { fr: "Chef·fe de projet innovation", en: "Innovation project manager" }, code: "OC" },
  { title: { fr: "Consultant·e en stratégie", en: "Strategy consultant" }, code: "CE" },
  { title: { fr: "Responsable qualité", en: "Quality manager" }, code: "CA" },
];

function JobsDemo({ locale }: { locale: "fr" | "en" }) {
  const tick = useTicker(8, 600);
  return <div className="oli-card oli-jobs" aria-hidden="true">
    {DEMO_JOBS.map((job, i) => {
      const shown = tick >= i;
      const pressed = i === 0 && tick === 3;
      const sent = i === 0 && tick >= 4;
      return <div key={job.title.fr} className={`oli-job ${shown ? "on" : ""}`}>
        <div><strong>{job.title[locale]}</strong><span className="oli-tags">{job.code.split("").map(letter => <i key={letter}>{letter}</i>)}</span></div>
        <span className={`oli-apply ${pressed ? "press" : ""} ${sent ? "sent" : ""}`}>
          {sent ? <><Check size={14} />{locale === "fr" ? "Envoyée" : "Sent"}</> : locale === "fr" ? "Postuler" : "Apply"}
        </span>
      </div>;
    })}
  </div>;
}

export function OceanLeadIntro({ locale, onStart, onLater, embedded = false }: {
  locale: "fr" | "en"; onStart: () => void; onLater: () => void; embedded?: boolean;
}) {
  const [step, setStep] = useState(-1);
  const en = locale === "en";
  useEffect(() => { capture("ocean_lead_intro", { step: step === -2 ? "later" : step < 0 ? "time" : `tuto${step + 1}` }); }, [step]);
  const steps = [
    { title: en ? "You respond to 44 statements" : "Vous répondez à 44 affirmations", text: en ? "Say how much each statement sounds like you. There are no right answers, follow your instinct." : "Dites à quel point chaque affirmation vous ressemble. Aucune bonne réponse, suivez votre instinct." },
    { title: en ? "We build your profile" : "Nous établissons votre profil", text: en ? "Your answers shape your 5 scores and your 2 dominant traits." : "Vos réponses dessinent vos 5 scores et vos 2 traits dominants." },
    { title: en ? "Discover careers that suit you and apply in one click" : "Vous découvrez les métiers qui vous correspondent et pouvez y postuler en 1 clic", text: en ? "Your profile appears after the last question. An account unlocks your career ideas and matching vacancies." : "Votre profil s'affiche dès la dernière question. Votre compte débloque ensuite vos pistes de métiers et les offres qui recrutent." },
  ];
  const tutorialDemo = step === 0 ? <OceanAnswerGuidance locale={locale} /> : step === 1
    ? <ProfileDemo locale={locale} /> : <JobsDemo locale={locale} />;
  const stepTitle = en ? `Step ${step + 1} of 3` : `Étape ${step + 1} sur 3`;

  return <main className={`olq-page olq-page--intro${embedded ? " olq-page--embedded" : ""}`}>
    <style>{INTRO_CSS}</style>
    <div className="olq-bar">
      <button type="button" className="olq-icon" disabled={step === -1} onClick={() => setStep(value => value === -2 ? -1 : Math.max(-1, value - 1))}
        aria-label={en ? "Previous step" : "Retour"}><ArrowLeft size={18} /></button>
      <div className="olq-dots" aria-label={en ? "Tutorial progress" : "Progression de l’introduction"}>
        {step >= 0 && steps.map((item, index) => <span key={item.title} className={step === index ? "on" : ""} />)}
      </div>
      <button type="button" className="olq-icon" onClick={onLater} aria-label={en ? "Leave the test" : "Quitter le test"}><X size={18} /></button>
    </div>
    <img className="olq-logo" src={logo} alt="Rebond" width={132} height={32} />
    {step === -1 ? <section className="olq-intro" key="time">
      <h1>{en ? "Do you have 10 minutes?" : "Avez-vous 10 minutes devant vous ?"}</h1>
      <p className="olq-sub">{en ? "Your profile will be more accurate if you answer in one calm sitting." : "Votre profil sera plus juste si vous répondez d'une traite, au calme."}</p>
      <div className="olq-options olq-time-options">
        <button type="button" className="olq-option" onClick={() => setStep(0)} data-testid="ocean-intro-yes">
          <span className="olq-key">1</span>{en ? "Yes, I have 10 minutes" : "Oui, j'ai 10 minutes"}
        </button>
        <button type="button" className="olq-option" onClick={() => setStep(-2)} data-testid="ocean-intro-no">
          <span className="olq-key">2</span>{en ? "No, not right now" : "Non, pas maintenant"}
        </button>
      </div>
    </section> : step === -2 ? <section className="olq-intro" key="later">
      <h1>{en ? "No problem, come back when you have 10 minutes" : "Pas de souci, revenez quand vous aurez 10 minutes"}</h1>
      <p className="olq-sub">{en ? "Keep this page bookmarked: the test will be waiting, always free." : "Gardez cette page en favori : le test vous attend, toujours gratuit."}</p>
      <Link className="olq-cta" href={`/test-ocean${en ? "?lng=en" : ""}`}>
        {en ? "Back to the test introduction" : "Revenir à la présentation du test"}
      </Link>
    </section> : <section className="olq-intro" key={`tutorial-${step}`}>
      <p className="olq-step-num">{stepTitle}</p>
      <h1>{steps[step].title}</h1>
      <p className="olq-sub">{steps[step].text}</p>
      {tutorialDemo}
      <button type="button" className="olq-cta" onClick={() => step < 2 ? setStep(value => value + 1) : onStart()}
        data-testid={step === 2 ? "ocean-intro-start" : "ocean-intro-next"}>
        {step < 2 ? en ? "Next" : "Suivant" : en ? "Start the test" : "Commencer le test"}<ArrowRight size={20} />
      </button>
    </section>}
  </main>;
}

const INTRO_CSS = `
  .olq-page{--ink:#123d28;--deep:#082b1b;--green:#2d9326;--line:#dbe3d5;min-height:100dvh;background:#fbf8f1;color:var(--ink);font-family:Figtree,sans-serif;display:flex;flex-direction:column}
  .olq-page *{box-sizing:border-box}
  .olq-bar{display:flex;align-items:center;gap:16px;max-width:760px;width:100%;margin:0 auto;padding:20px 24px 0}
  .olq-icon{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}
  .olq-icon:disabled{opacity:.35;cursor:default}
  .olq-dots{flex:1;display:flex;justify-content:center;gap:8px}.olq-dots span{width:8px;height:8px;border-radius:999px;background:var(--line);transition:width .3s,background-color .3s}.olq-dots span.on{width:26px;background:var(--green)}
  .olq-logo{display:block;height:26px;width:auto;margin:10px auto 0}
  .olq-page--intro{height:100dvh;min-height:0}
  .olq-page--embedded.olq-page--intro{height:auto;min-height:min(850px,calc(100dvh - 190px));border:1px solid var(--line);border-radius:18px;overflow:hidden}
  .olq-intro{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;max-width:620px;width:100%;margin:0 auto;padding:12px 24px 24px;text-align:center;animation:olq-in .3s ease both}
  .olq-intro h1{margin:0 0 8px;font-size:clamp(24px,3.4vw,34px);line-height:1.12;letter-spacing:-.04em;color:var(--deep)}
  .olq-sub{margin:0 auto 20px;max-width:520px;font-size:16px;line-height:1.5;color:#526a59}
  .olq-time-options{max-width:520px;margin:0 auto}
  .olq-options{display:grid;gap:10px}
  .olq-option{display:flex;align-items:center;gap:14px;width:100%;padding:16px 18px;border:1.5px solid var(--line);border-radius:14px;background:#fff;font:inherit;font-size:17px;color:var(--ink);text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,transform .12s}
  .olq-option:hover{border-color:#9fc792;background:#f6fbf2}
  .olq-key{width:28px;height:28px;flex:0 0 auto;border-radius:8px;display:grid;place-items:center;background:#eef3ea;font-size:13px;font-weight:700;color:#526a59}
  .olq-step-num{margin:0 0 6px;font-size:14px;font-weight:600;color:var(--green)}
  .olq-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:440px;height:54px;margin-top:20px;border:0;border-radius:16px;background:var(--green);color:#fff;font:inherit;font-size:18px;font-weight:700;cursor:pointer;text-decoration:none;box-shadow:0 10px 24px rgba(45,147,38,.28)}
  .oli-card{width:100%;max-width:420px;margin:0 auto;background:#fff;border:1px solid var(--line);border-radius:20px;padding:16px 18px;box-shadow:0 18px 44px rgba(8,43,27,.10);text-align:left}
  .oli-guidance{width:100%;max-width:440px;margin:0 auto;padding:0;list-style:none;text-align:left;color:var(--ink)}
  .oli-guidance li{padding:12px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.45}
  .oli-guidance li:last-child{border-bottom:0}
  .oli-profile{display:flex;flex-direction:column;align-items:center;padding:12px 18px 16px}.oli-profile svg{width:min(210px,32vh);height:auto}
  .oli-code{display:flex;gap:8px;margin-top:4px}.oli-code span{width:40px;height:44px;display:grid;place-items:center;border-radius:12px;background:var(--deep);color:#fff;font-size:23px;font-weight:700;opacity:0;transform:translateY(10px);transition:opacity .35s,transform .35s cubic-bezier(.2,.8,.2,1)}.oli-code.on span{opacity:1;transform:none}
  .oli-jobs{display:grid;gap:10px}.oli-job{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;opacity:0;transform:translateX(-14px);transition:opacity .4s,transform .4s cubic-bezier(.2,.8,.2,1)}.oli-job.on{opacity:1;transform:none}
  .oli-job strong{display:block;font-size:15px;line-height:1.3;color:var(--deep)}.oli-tags{display:flex;gap:4px;margin-top:6px}.oli-tags i{font-style:normal;width:22px;height:22px;display:grid;place-items:center;border-radius:6px;background:#e3f2d8;font-size:12px;font-weight:700;color:var(--deep)}
  .oli-apply{flex:none;display:inline-flex;align-items:center;gap:5px;height:36px;padding:0 14px;border-radius:10px;background:var(--green);color:#fff;font-size:14px;font-weight:700;transition:transform .15s,background-color .25s}.oli-apply.press{transform:scale(.9)}.oli-apply.sent{background:var(--deep)}
  @keyframes olq-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @media(max-height:700px){.olq-logo{display:none}.olq-intro{padding-top:6px}.oli-guidance li{padding:8px 0}.oli-job{padding:9px 12px}}
  @media(max-width:520px){.olq-intro{padding:8px 16px 16px}.olq-sub{font-size:15px;margin-bottom:16px}.oli-card{padding:14px}.oli-guidance li{font-size:14px;padding:9px 0}.olq-page--embedded.olq-page--intro{min-height:calc(100dvh - 260px);margin-bottom:88px}}
  @media(prefers-reduced-motion:reduce){.olq-intro{animation:none}.olq-dots span,.oli-code span,.oli-job,.oli-apply{transition:none}}
`;
