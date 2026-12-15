import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";

const state = vi.hoisted(() => ({ locale: "fr", authenticated: false }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: state.locale } }) }));
vi.mock("@/lib/posthog", () => ({ capture: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: state.authenticated }) }));
vi.mock("@/components/RiasecLeadJobSearch", () => ({ RiasecLeadJobSearch: ({ jobTitle }: any) => <span data-job-search={jobTitle} /> }));
vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/components/MarketingNavbar", () => ({ default: () => null }));
vi.mock("@/components/MarketingFooter", () => ({ default: () => null }));

import Landing from "../client/src/pages/OceanLeadLanding";
import { OceanAnswerGuidance, OceanLeadIntro } from "../client/src/components/OceanLeadIntro";
import { OceanQuestionnaire } from "../client/src/components/OceanQuestionnaire";
import { OceanReport } from "../client/src/components/OceanReport";
import { fallbackOceanReport, publicOceanPreview } from "../server/services/oceanLeadInterpretation";
import { oceanTestInitialHtml } from "../server/oceanTestSeoHtml";
import { OCEAN_TEST_FAQS, OCEAN_TEST_FAQ_SCHEMA } from "../shared/oceanTestSeo";
import { OCEAN_MARKETING } from "../shared/oceanMarketingCopy";
import type { OceanResult } from "../shared/ocean";
import {
  isCompleteMemberOcean, isUsableOceanResult, oceanJobSearchTitle, oceanResultPath, oceanUnlockUrl,
  readOceanProgress, writeOceanProgress,
} from "../client/src/lib/oceanLeadJourney";

const html = (s: string) => renderToStaticMarkup(<span>{s}</span>).slice(6, -7);
const render = (element: React.ReactElement) => renderToStaticMarkup(<Router ssrPath="/">{element}</Router>);
const scores = { openness: 82, conscientiousness: 74, extraversion: 45, agreeableness: 58, neuroticism: 51 };
const report = fallbackOceanReport(scores, "fr");
const id = "11111111-1111-4111-8111-111111111111";
const member: OceanResult = { id, completedAt: "2026-12-14T10:00:00Z", origin: "public", unlocked: true, report };
const visitor: OceanResult = { ...member, unlocked: false, report: publicOceanPreview(report) };

describe("OCEAN screens, word for word from the validated mock-up", () => {
  it("landing", () => {
    state.locale = "fr";
    const markup = render(<Landing onOpenLogin={() => {}} onOpenRegister={() => {}} />);
    for (const text of [
      "Test OCEAN (Big Five)", "Test OCEAN pour comprendre comment vous fonctionnez au travail",
      "Le test de personnalité de référence en entreprise. Vos traits dominants et les métiers où vous vous sentirez à l'aise.",
      "44 questions", "Ce que vous saurez dans 10 minutes", ...OCEAN_MARKETING.fr.gains,
      "Vos 2 traits dominants s'affichent ici à la fin du test.", "Commencer le test",
      "Vous découvrez votre profil dès la dernière question. Créez ensuite votre compte pour débloquer vos pistes de métiers et vos scores détaillés.",
      "Les 5 traits OCEAN. Lequel domine chez vous ?", "Stabilité émotionnelle", "Calme, résilience et bonne gestion du stress",
      "Questions fréquentes sur le test OCEAN", ...OCEAN_MARKETING.fr.faqs.flat(),
    ]) expect(markup, text).toContain(html(text));
    expect(markup).not.toMatch(/RIASEC|48 questions/);
  });

  it("introduction and answering advice", () => {
    const guidance = renderToStaticMarkup(<OceanAnswerGuidance locale="fr" />);
    for (const text of ["Répondez spontanément, sans chercher la réponse idéale.",
      "Pensez à qui vous êtes vraiment, pas à qui vous aimeriez être.", "Il n'y a ni bonne ni mauvaise réponse."]) {
      expect(guidance).toContain(html(text));
    }
    const intro = render(<OceanLeadIntro locale="fr" onStart={() => {}} onLater={() => {}} />);
    expect(intro).toContain(html("Avez-vous 10 minutes devant vous ?"));
    expect(intro).toContain(html("Oui, j'ai 10 minutes"));
  });

  it("question screen: statement 1 of 44, five answers and the masterclass during the test", () => {
    const markup = render(<OceanQuestionnaire locale="fr" onAnswer={async () => {}} onComplete={async () => {}} onExit="/test-ocean" />);
    expect(markup).toContain("Affirmation 1");
    expect(markup).toContain("1 / 44");
    expect(markup).toContain(html("Je me vois comme quelqu'un qui est bavard"));
    expect(markup.match(/role="radio"/g)).toHaveLength(5);
    expect(markup).toContain(html("Répondez à l'instinct. Touches 1 à 5 pour aller plus vite."));
    expect(markup).toContain('href="/app/learn/decouvrir-mon-ikigai/qualities/intro-qualities"');
  });

  it("loading screen", () => {
    const answers = Object.fromEntries(Array.from({ length: 44 }, (_, i) => [String(i + 1), 4]));
    const markup = render(<OceanQuestionnaire locale="fr" initialAnswers={answers} busy onAnswer={async () => {}} onComplete={async () => {}} />);
    expect(markup).toContain("Nous dessinons votre profil");
    expect(markup).toContain(html("Vos 5 scores, vos 2 traits dominants et les pistes de métiers qui vont avec."));
  });

  it("result without an account: blurred, unlock pills, « Savoir se valoriser »", () => {
    state.authenticated = false;
    const markup = render(<OceanReport result={visitor} locale="fr" showMasterclassPromotion />);
    for (const text of ["Test OCEAN", "Ouverture · Conscience", "Vos 5 scores", "4 scores cachés",
      "Ce que dit votre profil", "Un profil net",
      "Votre ouverture se détache clairement. Visez des postes où la curiosité intellectuelle est au cœur du travail, pas un simple bonus.",
      "1 conseil caché", "Vos 2 traits dominants, en détail", "5 points cachés",
      "Des pistes de métiers qui vous ressemblent", "Métier à découvrir", "2 métiers cachés",
      "Où vous serez à l'aise", "1 environnement caché", "Où vous risquez de ne pas être à l'aise", "1 mise en garde cachée",
      "Lecture éditoriale, non rédigée par IA.", "Débloquer gratuitement", "Des formats courts. Chaque masterclass vous fait avancer d'un pas concret.",
    ]) expect(markup, text).toContain(html(text));
    expect(markup).toContain('href="/app/learn/decouvrir-mon-ikigai/remarkable/intro-value"');
    expect(markup).not.toContain("Chef·fe de projet innovation");
    expect(markup).not.toContain("Interprétation historique");
    expect(markup).not.toContain(">82<");
  });

  it("result with an account: everything visible, interview masterclasses", () => {
    state.authenticated = true;
    const markup = render(<OceanReport result={member} locale="fr" showMasterclassPromotion />);
    for (const text of ["Vous avancez en explorant de nouvelles idées tout en les menant à bien avec rigueur. Ce mélange est plus rare qu'il n'y paraît.",
      "Interprétation historique", "Deux traits qui se combinent bien",
      "L'ouverture et la conscience se combinent bien. Vous explorez de nouvelles idées tout en les menant à bien, ce qui est plus rare qu'il n'y paraît.",
      "Ouverture · 82/100", "Conscience · 74/100", "Extraversion · 45/100", "Stabilité émotionnelle · 51/100",
      "Chef·fe de projet innovation", "Responsable qualité et amélioration continue",
      "Compléments personnalisés", "sens de l'analyse", "Autres repères enregistrés",
      "Les équipes qui documentent leurs décisions vous mettent particulièrement à l'aise.",
      "Les postes qui exigent une exposition sociale permanente peuvent vous coûter plus cher qu'à d'autres.",
      "Les périodes de forte pression continue demandent une vigilance particulière de votre part.",
      "Test de personnalité OCEAN. Il décrit votre façon d'être, pas vos compétences. Utilisez-le comme un repère, à croiser avec votre expérience.",
    ]) expect(markup, text).toContain(html(text));
    expect(markup).toContain('href="/app/learn/entretien/presentez-vous/repondre-a-la-question-presentez-vous"');
    expect(markup).toContain('href="/app/learn/entretien/valeur-comp%C3%A9tences-entretien/intro-show-skills"');
    expect(markup).toContain('data-job-search="Chef de projet innovation"');
    expect(markup).not.toContain("cachés");
  });
});

describe("OCEAN journey helpers", () => {
  it("keeps progress in the tab and validates results", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) });
    writeOceanProgress({ answers: { "1": 4, "2": 2 }, index: 2 });
    expect(readOceanProgress()).toEqual({ answers: { "1": 4, "2": 2 }, index: 2 });
    storage.set("oceanLeadProgress", JSON.stringify({ questionnaireVersion: "rebond-riasec-48-v1", answers: {}, index: 0 }));
    expect(readOceanProgress()).toBeNull();
    vi.unstubAllGlobals();
    expect(isUsableOceanResult(visitor)).toBe(true);
    expect(isCompleteMemberOcean(visitor, id)).toBe(false);
    expect(isCompleteMemberOcean(member, id)).toBe(true);
    expect(oceanResultPath(id)).toBe(`/test-ocean/resultat/${id}`);
    expect(oceanUnlockUrl(id, "en")).toBe(`/signup?returnPath=%2Ftest-ocean%2Fresultat%2F${id}%3Flng%3Den`);
    expect(oceanJobSearchTitle("Éducateur·rice spécialisé·e")).toBe("Éducateur spécialisé");
  });
});

describe("OCEAN crawler content", () => {
  it("exposes the landing copy, FAQ and start link without JavaScript", () => {
    const page = oceanTestInitialHtml("fr");
    expect(page).toContain("<h1>Test OCEAN pour comprendre comment vous fonctionnez au travail</h1>");
    expect(page).toContain("44 questions");
    expect(page).toContain('href="/test-ocean/questions"');
    expect(page).toContain("Stabilité émotionnelle");
    expect(OCEAN_TEST_FAQS).toHaveLength(5);
    expect(OCEAN_TEST_FAQ_SCHEMA.mainEntity).toHaveLength(5);
    for (const q of OCEAN_TEST_FAQS) expect(page).toContain(q.question.replaceAll("'", "&#39;"));
    const english = oceanTestInitialHtml("en");
    expect(english).toContain('href="/test-ocean/questions?lng=en"');
    expect(english).toContain("What is the OCEAN test?");
    expect(english).not.toContain("Combien de temps dure le test");
  });
});
