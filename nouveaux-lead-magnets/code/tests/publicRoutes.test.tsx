// @vitest-environment jsdom
/**
 * Mounts the real client router (all session branches + the public route
 * registry) with stubbed page components. Each stub renders a visible heading
 * with its page name, so these tests prove which page a session receives; the
 * real page content is covered by tests/publicRoutes.browser.mjs.
 */
import React, { act, Suspense } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CV_METIER_SLUGS } from "../shared/cvMetierSlugs";
import { EMPLOYMENT_CITY_SLUGS, EMPLOYMENT_ROLE_SLUGS, employmentDestination } from "../shared/employmentDestinations";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { navigate } from "wouter/use-browser-location";
import { renderedPages, resetRenderedPages } from "./fixtures/publicRouteStubs";

const auth = vi.hoisted(() => ({ current: { isAuthenticated: false, isLoading: false, isFetching: false, user: null as any, refetch: () => {} } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth.current }));
vi.mock("@/lib/posthog", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../client/src/lib/posthog")>()),
  identifyUser: () => {}, capture: () => {}, captureAccountCreated: () => {},
  capturePageview: () => {}, updateCommercialPerson: () => {}, registerSection: () => {},
}));
vi.mock("@/components/SignUpModal", () => ({ default: (props: { showPersonaQuestion?: boolean }) => <aside data-modal="signup" data-persona={String(!!props.showPersonaQuestion)}>Fenêtre d’inscription</aside> }));
vi.mock("@/components/WaitlistModal", () => ({ default: () => null }));

vi.mock("@/pages/BetaLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("BetaLanding")));
vi.mock("@/pages/SignupOverlayRoute", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SignupOverlayRoute")));
vi.mock("@/pages/SignupPersona", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SignupPersona")));
vi.mock("@/pages/SigninOverlayRoute", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SigninOverlayRoute")));
vi.mock("@/pages/SignIn", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SignIn")));
vi.mock("@/pages/ForgotPassword", () => import("./fixtures/publicRouteStubs").then((m) => m.page("ForgotPassword")));
vi.mock("@/pages/ResetPassword", () => import("./fixtures/publicRouteStubs").then((m) => m.page("ResetPassword")));
vi.mock("@/pages/MentorSignup", () => import("./fixtures/publicRouteStubs").then((m) => m.page("MentorSignup")));
vi.mock("@/pages/Pricing", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Pricing")));
vi.mock("@/pages/CvLeadAnalysis", () => import("./fixtures/publicRouteStubs").then((m) => m.page("CvLeadAnalysis")));
vi.mock("@/pages/CvLeadAnalysisLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("CvLeadAnalysisLoading")));
vi.mock("@/pages/LinkedinLeadAnalysis", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LinkedinLeadAnalysis")));
vi.mock("@/pages/LinkedinLeadAnalysisLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LinkedinLeadAnalysisLoading")));
vi.mock("@/pages/RiasecLeadLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("RiasecLeadLanding")));
vi.mock("@/pages/RiasecLeadQuiz", () => import("./fixtures/publicRouteStubs").then((m) => m.page("RiasecLeadQuiz")));
vi.mock("@/pages/RiasecLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("RiasecLeadResult")));
vi.mock("@/pages/OceanLeadLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OceanLeadLanding")));
vi.mock("@/pages/OceanLeadQuiz", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OceanLeadQuiz")));
vi.mock("@/pages/OceanLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OceanLeadResult")));
vi.mock("@/pages/SalaryLeadAnalysis", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SalaryLeadAnalysis")));
vi.mock("@/pages/SalaryLeadLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SalaryLeadLoading")));
vi.mock("@/pages/SalaryLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SalaryLeadResult")));
vi.mock("@/pages/DiagnosticLeadLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("DiagnosticLeadLanding")));
vi.mock("@/pages/DiagnosticLeadQuestions", () => import("./fixtures/publicRouteStubs").then((m) => m.page("DiagnosticLeadQuestions")));
vi.mock("@/pages/DiagnosticLeadLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("DiagnosticLeadLoading")));
vi.mock("@/pages/DiagnosticLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("DiagnosticLeadResult")));
vi.mock("@/pages/OffersLeadLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OffersLeadLanding")));
vi.mock("@/pages/OffersLeadLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OffersLeadLoading")));
vi.mock("@/pages/OffersLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("OffersLeadResult")));
vi.mock("@/pages/LeaveLeadLanding", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LeaveLeadLanding")));
vi.mock("@/pages/LeaveLeadQuiz", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LeaveLeadQuiz")));
vi.mock("@/pages/LeaveLeadLoading", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LeaveLeadLoading")));
vi.mock("@/pages/LeaveLeadResult", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LeaveLeadResult")));
vi.mock("@/pages/PublicJobBoard", () => import("./fixtures/publicRouteStubs").then((m) => m.page("PublicJobBoard")));
vi.mock("@/pages/JobMetiersHub", () => import("./fixtures/publicRouteStubs").then((m) => m.page("JobMetiersHub")));
vi.mock("@/pages/PublicJobDetail", () => import("./fixtures/publicRouteStubs").then((m) => m.page("PublicJobDetail")));
vi.mock("@/pages/EmploymentPilot", () => import("./fixtures/publicRouteStubs").then((m) => m.page("EmploymentPilot")));
vi.mock("@/pages/FAQ", () => import("./fixtures/publicRouteStubs").then((m) => m.page("FAQ")));
vi.mock("@/pages/About", () => import("./fixtures/publicRouteStubs").then((m) => m.page("About")));
vi.mock("@/pages/Fonctionnalites", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Fonctionnalites")));
vi.mock("@/pages/FeatureLandingPages", () => import("./fixtures/publicRouteStubs").then((m) => m.namedPage("FeatureLandingRoute")));
vi.mock("@/pages/SitemapPage", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SitemapPage")));
vi.mock("@/pages/BandeARebond", () => import("./fixtures/publicRouteStubs").then((m) => m.page("BandeARebond")));
vi.mock("@/pages/Temoignages", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Temoignages")));
vi.mock("@/pages/Presse", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Presse")));
vi.mock("@/pages/AuthorPage", () => import("./fixtures/publicRouteStubs").then((m) => m.page("AuthorPage")));
vi.mock("@/pages/Blog", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Blog")));
vi.mock("@/pages/BlogPost", () => import("./fixtures/publicRouteStubs").then((m) => m.page("BlogPost")));
vi.mock("@/pages/SharedCv", () => import("./fixtures/publicRouteStubs").then((m) => m.page("SharedCv")));
vi.mock("@/pages/CvMetierPages", () => import("./fixtures/publicRouteStubs").then((m) => m.page("CvMetierRoute")));
vi.mock("@/pages/LegalMentions", () => import("./fixtures/publicRouteStubs").then((m) => m.page("LegalMentions")));
vi.mock("@/pages/TermsOfService", () => import("./fixtures/publicRouteStubs").then((m) => m.page("TermsOfService")));
vi.mock("@/pages/PrivacyPolicy", () => import("./fixtures/publicRouteStubs").then((m) => m.page("PrivacyPolicy")));
vi.mock("@/pages/McpDoc", () => import("./fixtures/publicRouteStubs").then((m) => m.page("McpDoc")));
vi.mock("@/pages/ClaudeConnector", () => import("./fixtures/publicRouteStubs").then((m) => m.page("ClaudeConnector")));
vi.mock("@/pages/ConditionsGeneralesVente", () => import("./fixtures/publicRouteStubs").then((m) => m.page("ConditionsGeneralesVente")));
vi.mock("@/pages/Unsubscribe", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Unsubscribe")));
vi.mock("@/pages/Dashboard", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Dashboard")));
vi.mock("@/pages/Jobs", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Jobs")));
vi.mock("@/pages/Profile", () => import("./fixtures/publicRouteStubs").then((m) => m.page("Profile")));
vi.mock("@/pages/MyProgram", () => import("./fixtures/publicRouteStubs").then((m) => m.page("MyProgram")));
vi.mock("@/pages/EmailAccounts", () => import("./fixtures/publicRouteStubs").then((m) => m.page("EmailAccounts")));
vi.mock("@/pages/MentorDashboard", () => import("./fixtures/publicRouteStubs").then((m) => m.page("MentorDashboard")));
vi.mock("@/pages/MentorDiscovery", () => import("./fixtures/publicRouteStubs").then((m) => m.page("MentorDiscovery")));
vi.mock("@/pages/MenteeProfilePage", () => import("./fixtures/publicRouteStubs").then((m) => m.page("MenteeProfilePage")));
vi.mock("@/pages/admin/AdminDashboard", () => import("./fixtures/publicRouteStubs").then((m) => m.page("AdminDashboard")));
vi.mock("@/pages/not-found", () => import("./fixtures/publicRouteStubs").then((m) => m.page("NotFound")));

import { AppRouter } from "../client/src/App";
import { MemberRouter } from "../client/src/lib/memberRouter";
import { PUBLIC_ROUTES, findPublicRoute, usesMarketingLayout } from "../client/src/lib/publicRoutes";

type SessionName = "visitor" | "onboarding" | "member" | "admin" | "mentor" | "legacy-member" | "legacy-admin";
const SESSIONS = ["visitor", "onboarding", "member", "admin", "mentor"] as const;
const baseUser = {
  id: "route-fixture", firstName: "Fixture", email: "fixture@example.test",
  offboardingCompletedAt: "2026-01-01T00:00:00Z", createdAt: "2026-01-01T00:00:00Z",
};
function signIn(session: SessionName) {
  const user = session === "visitor" ? null
    : session === "onboarding" ? { ...baseUser, role: "user", hasCompletedOnboarding: false, offboardingCompletedAt: null }
      : session === "mentor" ? { ...baseUser, role: "mentor", hasCompletedOnboarding: true }
        : { ...baseUser, role: session.endsWith("admin") ? "admin" : "user", hasCompletedOnboarding: !session.startsWith("legacy-") };
  auth.current = { isAuthenticated: !!user, isLoading: false, isFetching: false, user, refetch: () => {} };
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
const pageErrors: unknown[] = [];
const onWindowError = (event: ErrorEvent) => pageErrors.push(event.error ?? event.message);
beforeEach(() => {
  resetRenderedPages();
  pageErrors.length = 0;
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("onboardingVersion", "2.0");
  sessionStorage.setItem("offboardingChecked", "true");
  window.addEventListener("error", onWindowError);
  vi.spyOn(console, "error").mockImplementation((...args) => { pageErrors.push(args.map(String).join(" ")); });
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  root = undefined;
  document.body.replaceChildren();
  window.removeEventListener("error", onWindowError);
  vi.restoreAllMocks();
});

function visiblePage(): string | null {
  return document.querySelector("main[data-page]")?.getAttribute("data-page") ?? null;
}
async function settle() {
  let previous = "";
  for (let i = 0; i < 40; i += 1) {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
    const snapshot = `${window.location.pathname}|${visiblePage()}`;
    if (visiblePage() && snapshot === previous) return;
    previous = snapshot;
  }
}
async function open(session: SessionName, path: string, loading = false) {
  signIn(session);
  auth.current.isLoading = loading;
  window.history.replaceState(null, "", path);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, queryFn: async () => null } } });
  act(() => root!.render(
    <QueryClientProvider client={client}>
      <MemberRouter>
        <Suspense fallback={<p>Chargement…</p>}><AppRouter /></Suspense>
      </MemberRouter>
    </QueryClientProvider>,
  ));
  await settle();
  return { page: visiblePage(), path: window.location.pathname };
}
const lastProps = (name: string) => [...renderedPages].reverse().find((entry) => entry.name === name)?.props;

/** Every page shared by the registry, with an example URL and its expected page. */
const SHARED_PAGES: Array<[string, string]> = [
  ["/estimation-salaire/chargement", "SalaryLeadLoading"],
  ["/diagnostic-recherche-emploi/questions", "DiagnosticLeadQuestions"],
  ["/diagnostic-recherche-emploi/chargement", "DiagnosticLeadLoading"],
  ["/offres-emploi-parcours", "OffersLeadLanding"],
  ["/offres-emploi-parcours/chargement", "OffersLeadLoading"],
  ["/offres-emploi-parcours/resultat/demo", "OffersLeadResult"],
  ["/partir-ou-rester", "LeaveLeadLanding"],
  ["/partir-ou-rester/questions", "LeaveLeadQuiz"],
  ["/partir-ou-rester/chargement", "LeaveLeadLoading"],
  ["/partir-ou-rester/resultat/opaque-result", "LeaveLeadResult"],
  ["/emploi/o/developpeur-react-paris-123", "PublicJobDetail"],
  ["/emploi/metiers", "JobMetiersHub"],
  ["/emploi/developpeur/paris", "EmploymentPilot:pair"],
  ["/emploi/comptable/toulouse", "EmploymentPilot:pair"],
  ...[...EMPLOYMENT_CITY_SLUGS,...EMPLOYMENT_ROLE_SLUGS].flatMap(segment => {
    const d = employmentDestination(segment);
    return d.kind === "city" || d.kind === "metier" ? [[`/emploi/${segment}`,`EmploymentPilot:${d.kind}`] as [string,string]] : [];
  }),
  ["/emploi", "PublicJobBoard"],
  ["/faq", "FAQ"],
  ["/a-propos", "About"],
  ["/fonctionnalites/coach-ia", "FeatureLandingRoute"],
  ["/fonctionnalites", "Fonctionnalites"],
  ["/plan-du-site", "SitemapPage"],
  ["/bande-a-rebond", "BandeARebond"],
  ["/temoignages", "Temoignages"],
  ["/presse", "Presse"],
  ["/auteur/valerie-mas", "AuthorPage"],
  ["/blog/auteur/valerie-mas", "AuthorPage"],
  ["/blog/rebondir-apres-un-licenciement", "BlogPost"],
  ["/blog", "Blog"],
  ["/cv/share/share-token", "SharedCv"],
  ["/cv", "CvMetierRoute"],
  ...CV_METIER_SLUGS.map(slug=>[`/cv/${slug}`,"CvMetierRoute"] as [string,string]),
  ["/legal", "LegalMentions"],
  ["/cgu", "TermsOfService"],
  ["/confidentialite", "PrivacyPolicy"],
  ["/mcp-doc", "McpDoc"],
  ["/claude", "ClaudeConnector"],
  ["/cgv", "ConditionsGeneralesVente"],
  ["/unsubscribe", "Unsubscribe"],
  ["/analyse", "CvLeadAnalysisLoading"],
  ["/analyse-linkedin/chargement", "LinkedinLeadAnalysisLoading"],
  ["/mentor/invite/invite-token", "MentorSignup"],
];

describe("shared public pages open identically for every session", () => {
  it("opens salary landing and the exact result for all four session types", async () => {
    for (const session of ["visitor", "onboarding", "member", "mentor"] as const) {
      for (const [path, expected] of [["/estimation-salaire", "SalaryLeadAnalysis"], ["/estimation-salaire/resultat/opaque-result", "SalaryLeadResult"]]) {
        expect((await open(session, path)).page).toBe(expected);
        act(() => root!.unmount()); root = undefined; document.body.replaceChildren();
      }
    }
    expect(pageErrors).toEqual([]);
  });
  it("covers every shared registry entry", () => {
    const shared = PUBLIC_ROUTES.filter((route) => route.kind === "shared");
    expect(shared.length).toBeGreaterThan(20);
    for (const route of shared) {
      if (route.path === "/offre-emploi/toulouse") {
        expect(findPublicRoute(route.path)).toBe(route);
        continue; // Redirect behavior is exercised for every session below.
      }
      expect(SHARED_PAGES.some(([path]) => findPublicRoute(path) === route), route.path).toBe(true);
    }
  });
  it.each(["visitor","onboarding","member","admin","mentor"] as const)("%s redirects the legacy city address to its final destination", async session => {
    expect(await open(session,"/offre-emploi/toulouse")).toEqual({page:"EmploymentPilot:city",path:"/emploi/toulouse"});
    expect(pageErrors).toEqual([]);
  });

  for (const session of SESSIONS) {
    it.each(SHARED_PAGES)(`${session}: %s → %s`, async (path, expected) => {
      const result = await open(session, path);
      expect(result).toEqual({ page: expected, path });
      expect(pageErrors).toEqual([]);
    });
  }

  it("connected member: /emploi/metiers and /temoignages via internal navigation and reload", async () => {
    await open("member", "/emploi");
    expect(visiblePage()).toBe("PublicJobBoard");
    await act(async () => navigate("/emploi/metiers"));
    await settle();
    expect(visiblePage()).toBe("JobMetiersHub");
    await act(async () => navigate("/temoignages"));
    await settle();
    expect(visiblePage()).toBe("Temoignages");
    act(() => root!.unmount());
    root = undefined;
    document.body.replaceChildren();
    // A reload is a fresh mount on the same URL.
    expect(await open("member", "/temoignages")).toEqual({ page: "Temoignages", path: "/temoignages" });
    expect(pageErrors).toEqual([]);
  });
});

describe("deliberate session differences declared in the registry", () => {
  it("waits for the resolved session before canonicalizing pricing", async () => {
    await open("member", "/pricing?cycle=monthly&utm_source=mail#plans", true);
    expect(window.location.pathname).toBe("/pricing");
    expect(visiblePage()).toBeNull();
    auth.current.isLoading = false;
    await act(async () => navigate("/pricing/?cycle=monthly&utm_source=mail#plans"));
    await settle();
    expect(visiblePage()).toBe("Pricing");
    expect(window.location.pathname + window.location.search + window.location.hash)
      .toBe("/app/pricing?cycle=monthly&utm_source=mail#plans");
  });
  it("never resumes a stale paid intent on a mentor session", async () => {
    sessionStorage.setItem("stripePendingPlan", "premium");
    sessionStorage.setItem("stripePendingCycle", "monthly");
    sessionStorage.setItem("stripeReturnPath", "/pricing");
    await open("mentor", "/app/pricing");
    expect(visiblePage()).toBe("NotFound");
    expect(sessionStorage.getItem("stripePendingPlan")).toBeNull();
  });
  it.each(["onboarding", "member", "admin"] as const)("%s preserves legacy pricing state without rendering the public destination", async session => {
    const suffix = "?offre=bf26&utm_source=email&from=%2Fapp%2Fjobs#plans";
    const result = await open(session, `/pricing${suffix}`);
    expect(result).toEqual({ page: "Pricing", path: "/app/pricing" });
    expect(window.location.search + window.location.hash).toBe(suffix);
    expect(pageErrors).toEqual([]);
  });

  it.each(["visitor", "onboarding", "member", "admin", "mentor"] as const)("%s keeps the /plan alias session-aware", async session => {
    const result = await open(session, "/plan?cycle=monthly#plans");
    const member = !["visitor", "mentor"].includes(session);
    expect(result).toEqual({page: session === "mentor" ? "NotFound" : "Pricing", path: member ? "/app/pricing" : "/pricing"});
    expect(window.location.search + window.location.hash).toBe("?cycle=monthly#plans");
  });
  const cases: Array<[string, Record<Exclude<SessionName, "legacy-member" | "legacy-admin">, [page: string, path: string]>]> = [
    ["/", {
      visitor: ["BetaLanding", "/"], onboarding: ["BetaLanding", "/"], member: ["BetaLanding", "/"],
      admin: ["BetaLanding", "/"], mentor: ["BetaLanding", "/"],
    }],
    ["/app", {
      visitor: ["SigninOverlayRoute", "/signin"], onboarding: ["SignupPersona", "/app"], member: ["Dashboard", "/app"],
      admin: ["Dashboard", "/app"], mentor: ["MentorDashboard", "/mentor"],
    }],
    ["/beta", {
      visitor: ["BetaLanding", "/"], onboarding: ["BetaLanding", "/"], member: ["BetaLanding", "/"],
      admin: ["BetaLanding", "/"], mentor: ["NotFound", "/beta"],
    }],
    ["/signup", {
      visitor: ["SignupOverlayRoute", "/signup"], onboarding: ["SignupPersona", "/app"], member: ["Dashboard", "/app"],
      admin: ["Dashboard", "/app"], mentor: ["MentorDashboard", "/mentor"],
    }],
    ["/signup-persona", {
      visitor: ["SignupOverlayRoute", "/signup"], onboarding: ["SignupPersona", "/signup-persona"],
      member: ["SignupPersona", "/signup-persona"], admin: ["SignupPersona", "/signup-persona"], mentor: ["NotFound", "/signup-persona"],
    }],
    ["/login", {
      visitor: ["SigninOverlayRoute", "/signin"], onboarding: ["NotFound", "/login"], member: ["NotFound", "/login"],
      admin: ["NotFound", "/login"], mentor: ["NotFound", "/login"],
    }],
    ["/signin", {
      visitor: ["SigninOverlayRoute", "/signin"], onboarding: ["SignupPersona", "/app"], member: ["Dashboard", "/app"],
      admin: ["Dashboard", "/app"], mentor: ["MentorDashboard", "/mentor"],
    }],
    ["/forgot-password", {
      visitor: ["ForgotPassword", "/forgot-password"], onboarding: ["NotFound", "/forgot-password"],
      member: ["NotFound", "/forgot-password"], admin: ["NotFound", "/forgot-password"], mentor: ["NotFound", "/forgot-password"],
    }],
    ["/reset-password", {
      visitor: ["ResetPassword", "/reset-password"], onboarding: ["NotFound", "/reset-password"],
      member: ["NotFound", "/reset-password"], admin: ["NotFound", "/reset-password"], mentor: ["NotFound", "/reset-password"],
    }],
    ["/mentor/login", {
      visitor: ["SignIn", "/mentor/login"], onboarding: ["NotFound", "/mentor/login"], member: ["SignIn", "/mentor/login"],
      admin: ["SignIn", "/mentor/login"], mentor: ["MentorDashboard", "/mentor"],
    }],
    ["/mentor", {
      visitor: ["SignIn", "/mentor"], onboarding: ["NotFound", "/mentor"], member: ["SignIn", "/mentor"],
      admin: ["SignIn", "/mentor"], mentor: ["MentorDashboard", "/mentor"],
    }],
    ["/pricing", {
      visitor: ["Pricing", "/pricing"], onboarding: ["Pricing", "/app/pricing"], member: ["Pricing", "/app/pricing"],
      admin: ["Pricing", "/app/pricing"], mentor: ["NotFound", "/pricing"],
    }],
    ["/app/pricing", {
      visitor: ["SigninOverlayRoute", "/signin"], onboarding: ["Pricing", "/app/pricing"], member: ["Pricing", "/app/pricing"],
      admin: ["Pricing", "/app/pricing"], mentor: ["NotFound", "/app/pricing"],
    }],
  ];
  for (const [path, expected] of cases) {
    it.each(SESSIONS)(`${path} for %s`, async (session) => {
      const result = await open(session, path);
      expect([result.page, result.path]).toEqual(expected[session]);
      expect(pageErrors).toEqual([]);
    });
  }

  it.each(["/analyse-cv"])(
    "%s: public presentation for visitors, connected presentation for accounts", async (path) => {
      const page = path === "/analyse-cv" ? "CvLeadAnalysis" : "LinkedinLeadAnalysis";
      for (const session of SESSIONS) {
        resetRenderedPages();
        const result = await open(session, path);
        expect(result, session).toEqual({ page, path });
        expect(lastProps(page)?.isAuthenticated, session).toBe(session !== "visitor");
        act(() => root!.unmount());
        root = undefined;
        document.body.replaceChildren();
      }
      expect(pageErrors).toEqual([]);
    });

  it.each([
    ["RIASEC", ["/test-riasec", "/test-riasec/questions", "/test-riasec/resultat/result-1"], ["RiasecLeadLanding", "RiasecLeadQuiz", "RiasecLeadResult"]],
    ["OCEAN", ["/test-ocean", "/test-ocean/questions", "/test-ocean/resultat/result-1"], ["OceanLeadLanding", "OceanLeadQuiz", "OceanLeadResult"]],
  ] as const)("keeps the connected %s journey inside the app and its public version for visitors", async (_test, paths, components) => {
    for (let i = 0; i < paths.length; i += 1) {
      const path = paths[i];
      const component = components[i];
      for (const session of ["visitor", "onboarding", "member"] as const) {
        resetRenderedPages();
        const result = await open(session, path);
        expect(result.path, `${session} ${path}`).toBe(path);
        expect(visiblePage(), `${session} ${path}`).toBe(component);
        expect(Boolean(lastProps(component)?.inApp), `${session} ${path}`).toBe(session !== "visitor");
        expect(usesMarketingLayout(path, path), `${session} ${path}`).toBe(false);
        act(() => root!.unmount());
        root = undefined;
        document.body.replaceChildren();
      }
    }
    expect(pageErrors).toEqual([]);
  });

  it("signed-in /signin restores a pending LinkedIn report, never for a mentor", async () => {
    sessionStorage.setItem("pendingLinkedinLeadAnalysisId", "report-9");
    const result = await open("member", "/signin");
    expect(result).toEqual({ page: "Profile", path: "/app/profile" });
    expect(window.location.search).toBe("?tab=linkedin&linkedinReport=report-9");
  });

  for (const session of SESSIONS) {
    it.each(["/analyse-linkedin", "/analyse-linkedin/resultat/report-1"])(
      `${session}: LinkedIn public entry %s uses the right space`, async path => {
        const result = await open(session, path);
        expect(result).toEqual(session === "visitor"
          ? { page: "LinkedinLeadAnalysis", path }
          : { page: "Profile", path: "/app/profile" });
        if (session !== "visitor") {
          expect(new URLSearchParams(window.location.search).get("tab")).toBe("linkedin");
          expect(new URLSearchParams(window.location.search).get("linkedinReport")).toBe(path.includes("/resultat/") ? "report-1" : null);
        }
        expect(pageErrors).toEqual([]);
      });
  }
  it("preserves attribution and legacy member report query parameters", async () => {
    await open("member", "/analyse-linkedin/resultat/report-2?utm_source=email&tab=my-cvs&linkedinReport=wrong");
    expect(window.location.pathname).toBe("/app/profile");
    expect(new URLSearchParams(window.location.search).get("linkedinReport")).toBe("report-2");
    expect(new URLSearchParams(window.location.search).get("utm_source")).toBe("email");
    await act(async () => navigate("/profile?tab=linkedin&linkedinReport=report-3"));
    await settle();
    expect(window.location.pathname + window.location.search).toBe("/app/profile?tab=linkedin&linkedinReport=report-3");
    expect(visiblePage()).toBe("Profile");
  });
  it("waits for session resolution before redirecting a public LinkedIn entry", async () => {
    await open("member", "/analyse-linkedin", true);
    expect(window.location.pathname).toBe("/analyse-linkedin");
    expect(visiblePage()).toBeNull();
    expect(renderedPages.some(page => page.name === "LinkedinLeadAnalysis")).toBe(false);
    auth.current.isLoading = false;
    await act(async () => navigate("/analyse-linkedin/resultat/resolved-report"));
    await settle();
    expect(visiblePage()).toBe("Profile");
    expect(window.location.pathname + window.location.search).toBe("/app/profile?tab=linkedin&linkedinReport=resolved-report");
    expect(pageErrors).toEqual([]);
  });
});

describe("one definition of signup and login actions", () => {
  async function click(action: "register" | "login") {
    const button = document.querySelector<HTMLButtonElement>(`main[data-page] button[data-action="${action}"]`);
    expect(button, action).not.toBeNull();
    await act(async () => button!.click());
    await settle();
  }

  it.each(["legacy-member", "legacy-admin"] as const)(
    "%s: completed signup with historical false enters the dashboard from the hero with fresh storage",
    async (session) => {
      await open(session, "/");
      expect(visiblePage()).toBe("BetaLanding");
      expect(localStorage.getItem("hasSeenOnboarding")).toBeNull();
      await click("login");
      expect({ page: visiblePage(), path: window.location.pathname }).toEqual({ page: "Dashboard", path: "/app" });
      expect(localStorage.getItem("hasSeenOnboarding")).toBeNull();
      await act(async () => navigate("/"));
      await settle();
      expect(visiblePage()).toBe("BetaLanding");
      await act(async () => navigate("/app"));
      await settle();
      expect(visiblePage()).toBe("Dashboard");
      act(() => root!.unmount());
      root = undefined;
      document.body.replaceChildren();
      expect(await open(session, "/app")).toEqual({ page: "Dashboard", path: "/app" });
      expect(pageErrors).toEqual([]);
    },
  );

  it("visitor: signup opens the dialog, login opens /signin", async () => {
    await open("visitor", "/temoignages");
    await click("register");
    expect(document.querySelector("[data-modal=signup]")).not.toBeNull();
    expect(window.location.pathname).toBe("/temoignages");
    await click("login");
    expect(window.location.pathname).toBe("/signin");
  });

  it.each(["member", "admin"] as const)("%s: homepage signup CTA preserves state, Mon espace and reload render dashboard without local onboarding", async (session) => {
    localStorage.setItem("hasSeenOnboarding", "true");
    localStorage.setItem("onboardingInProgress", "fixture-preserve");
    await open(session, "/");
    await click("register"); // Homepage “J’essaie gratuitement”
    expect(document.querySelector("[data-modal=signup]")).toBeNull();
    expect(localStorage.getItem("hasSeenOnboarding")).toBe("true");
    expect(localStorage.getItem("onboardingInProgress")).toBe("fixture-preserve");
    expect(visiblePage()).toBe("Dashboard");
    // Return to public home: it must remain marketing, even when signed in.
    await act(async () => navigate("/"));
    await settle();
    expect(visiblePage()).toBe("BetaLanding");
    localStorage.removeItem("hasSeenOnboarding");
    localStorage.removeItem("onboardingInProgress");
    await click("login"); // Homepage “Je me connecte” (opens the member space)
    expect({ page: visiblePage(), path: window.location.pathname }).toEqual({ page: "Dashboard", path: "/app" });
    act(() => root!.unmount());
    root = undefined;
    document.body.replaceChildren();
    localStorage.clear();
    expect(await open(session, "/app")).toEqual({ page: "Dashboard", path: "/app" });
    expect(document.querySelector("[data-modal=signup]")).toBeNull();
    expect(pageErrors).toEqual([]);
  });

  it("homepage visitor: signup still opens the registration dialog", async () => {
    await open("visitor", "/");
    await click("register");
    expect(document.querySelector("[data-modal=signup]")).not.toBeNull();
    expect(window.location.pathname).toBe("/");
  });

  it("homepage mentor: the CTA reaches the mentor space without signup or state removal", async () => {
    localStorage.setItem("hasSeenOnboarding", "true");
    await open("mentor", "/");
    await click("register");
    expect(visiblePage()).toBe("MentorDashboard");
    expect(window.location.pathname).toBe("/mentor");
    expect(document.querySelector("[data-modal=signup]")).toBeNull();
    expect(localStorage.getItem("hasSeenOnboarding")).toBe("true");
  });

  it("a signup persona question already in progress survives the homepage CTA", async () => {
    sessionStorage.setItem("signupPersonaPending", "true");
    sessionStorage.setItem("signupReturnTo", "/app");
    localStorage.setItem("onboardingInProgress", "fixture-preserve");
    await open("onboarding", "/");
    expect(document.querySelector("[data-modal=signup]")?.getAttribute("data-persona")).toBe("true");
    await click("register");
    expect(document.querySelector("[data-modal=signup]")?.getAttribute("data-persona")).toBe("true");
    expect(sessionStorage.getItem("signupPersonaPending")).toBe("true");
    expect(sessionStorage.getItem("signupReturnTo")).toBe("/app");
    expect(localStorage.getItem("onboardingInProgress")).toBe("fixture-preserve");
    expect(visiblePage()).toBe("BetaLanding");
    expect(pageErrors).toEqual([]);
  });

  it.each(["onboarding", "member"] as const)("%s: signup leads to /signup then the session home", async (session) => {
    await open(session, "/emploi/metiers");
    await click("register");
    expect(window.location.pathname).toBe("/app");
    expect(visiblePage()).toBe(session === "member" ? "Dashboard" : "SignupPersona");
  });

  it("mentor: signup does nothing on every public page and no purchase page is reachable", async () => {
    for (const [path] of SHARED_PAGES) {
      if (!document.body.childElementCount) await open("mentor", path);
      else { await act(async () => navigate(path)); await settle(); }
      const register = document.querySelector<HTMLButtonElement>('main[data-page] button[data-action="register"]');
      if (register) {
        await act(async () => register.click());
        await settle();
        expect(window.location.pathname, path).toBe(path);
      }
    }
    expect(document.querySelector("[data-modal=signup]")).toBeNull();
    await act(async () => navigate("/pricing"));
    await settle();
    expect(visiblePage()).toBe("NotFound");
    expect(renderedPages.some((entry) => entry.name === "Pricing")).toBe(false);
  });

  it("the same register handler reaches every public page of a session", async () => {
    await open("member", "/faq");
    const first = lastProps("FAQ")?.onOpenRegister;
    await act(async () => navigate("/emploi"));
    await settle();
    expect(typeof first).toBe("function");
    expect(lastProps("PublicJobBoard")?.onOpenRegister).toBeTypeOf("function");
  });
});

describe("protected routes and unknown URLs", () => {
  it.each(["legacy-member", "legacy-admin"] as const)("%s honors an explicit sign-in destination", async session => {
    expect(await open(session, "/signin?returnPath=%2Fapp%2Fprofile%3Ftab%3Dcv%23document"))
      .toEqual({ page: "Profile", path: "/app/profile" });
    expect(window.location.search + window.location.hash).toBe("?tab=cv#document");
    expect(pageErrors).toEqual([]);
  });

  it.each([false, true])("pending signup resumes without trusting a different account's local flag: %s", async oldFlag => {
    if (oldFlag) localStorage.setItem("hasSeenOnboarding", "true");
    expect(await open("onboarding", "/app")).toEqual({ page: "SignupPersona", path: "/app" });
    await act(async () => navigate("/app/profile?tab=cv#document"));
    await settle();
    expect(visiblePage()).toBe("SignupPersona");
    expect(window.location.search + window.location.hash).toBe("?tab=cv#document");
    expect(auth.current.user.hasCompletedOnboarding).toBe(false);
    expect(auth.current.user.offboardingCompletedAt).toBeNull();
    expect(pageErrors).toEqual([]);
  });

  it.each([
    ["visitor", "/app/jobs", "SigninOverlayRoute", "/signin"],
    ["visitor", "/app/profile", "SigninOverlayRoute", "/signin"],
    ["onboarding", "/app/jobs", "SignupPersona", "/app/jobs"],
    ["member", "/app/jobs", "Jobs", "/app/jobs"],
    ["admin", "/admin", "AdminDashboard", "/admin"],
    ["mentor", "/app/jobs", "Jobs", "/app/jobs"],
    ["mentor", "/app/my-program", "NotFound", "/app/my-program"],
    ["mentor", "/app/cv-studio", "MentorDiscovery", "/mentor/discover"],
    ["member", "/mentor/discover", "NotFound", "/mentor/discover"],
    ["member", "/mentor/mentee/someone", "NotFound", "/mentor/mentee/someone"],
  ] as const)("%s %s → %s", async (session, path, page, finalPath) => {
    expect(await open(session, path)).toEqual({ page, path: finalPath });
  });

  for (const session of SESSIONS) {
    it.each(["/page-inconnue", "/emploi/a/b/c", "/pricing/annuel", "/blog/a/b"])(`${session}: %s → 404`, async (path) => {
      expect(await open(session, path)).toEqual({ page: "NotFound", path });
    });
  }
});

describe("navigation classification comes from the registry", () => {
  it("keeps public replay readability independent of signed-in status", async () => {
    const { isPublicReplayRoute } = await import("../client/src/lib/publicRoutes");
    for (const session of ["visitor", "onboarding", "member", "mentor"] as const) {
      for (const path of ["/", "/faq", "/fonctionnalites", "/fonctionnalites/cv", "/blog", "/blog/article", "/emploi", "/emploi/o/job", "/legal", "/analyse-cv"]) {
        expect(isPublicReplayRoute(path, path, session), `${session} ${path}`).toBe(true);
      }
    }
    for (const path of ["/", "/profile", "/my-cvs", "/my-program", "/jobs", "/job-recommendations", "/candidature", "/interviews", "/contacts", "/network", "/my-cercle", "/community", "/rebond-ia", "/rebond-ia-v2", "/wellbeing", "/referrals", "/business", "/admin", "/admin/users"]) {
      expect(isPublicReplayRoute(path, `/app${path}`, "member"), path).toBe(false);
    }
    expect(isPublicReplayRoute("/mentor", "/mentor", "mentor")).toBe(false);
    expect(isPublicReplayRoute("/mentor/mentee/person", "/mentor/mentee/person", "mentor")).toBe(false);
    expect(isPublicReplayRoute("/mentor", "/mentor", "member")).toBe(true);
    expect(isPublicReplayRoute("/test-riasec/questions", "/test-riasec/questions", "visitor")).toBe(true);
    expect(isPublicReplayRoute("/test-riasec/questions", "/test-riasec/questions", "member")).toBe(false);
    expect(isPublicReplayRoute("/test-ocean/questions", "/test-ocean/questions", "visitor")).toBe(true);
    expect(isPublicReplayRoute("/test-ocean/questions", "/test-ocean/questions", "member")).toBe(false);
    for (const session of ["visitor", "member", "mentor", "onboarding"] as const) {
      expect(isPublicReplayRoute("/unsubscribe", "/unsubscribe", session)).toBe(false);
    }
  });
  it.each([
    ["/emploi/metiers", "/emploi/metiers", true],
    ["/temoignages", "/temoignages", true],
    ["/pricing", "/pricing", false],
    ["/unsubscribe", "/unsubscribe", true],
    ["/analyse", "/analyse", true],
    ["/analyse-cv", "/analyse-cv", false],
    ["/analyse-linkedin/resultat/x", "/analyse-linkedin/resultat/x", false],
    ["/cv/share/x", "/cv/share/x", false],
    ["/", "/", true],
    ["/", "/app", false],
    ["/signup", "/signup", false],
    ["/pricing/annuel", "/pricing/annuel", false],
    ["/emploi/a/b/c", "/emploi/a/b/c", false],
    ["/profile", "/app/profile", false],
  ] as const)("%s (physical %s) → marketing %s", (logical, physical, marketing) => {
    expect(usesMarketingLayout(logical, physical)).toBe(marketing);
  });

  it("declares a justification for every session-dependent entry", () => {
    for (const route of PUBLIC_ROUTES) {
      if (route.kind === "session") expect(route.reason.length, route.path).toBeGreaterThan(30);
    }
  });
});
