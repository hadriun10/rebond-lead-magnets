import { isAppPath, logicalAppPath } from "./appPaths";
import { isCvMetierPath } from "./cvMetierSlugs";

export type AnalyticsSection = "marketing" | "dashboard" | "crm" | "jobs" | "learn"
  | "network" | "companies" | "offboarding" | "admin" | "mentor" | "rebond_ia"
  | "cv" | "account" | "extension" | "not_found";
export type AnalyticsArea = "marketing" | "app" | "extension" | "not_found";
export interface AnalyticsPageContext {
  app_section: AnalyticsSection;
  app_area: AnalyticsArea;
}
export interface AnalyticsPageSession { mentor?: boolean }

// Exact route shapes, not startsWith: a misspelled URL must not count as app use.
// Coverage against the public registry and App router lives in the analytics tests.
const marketingRoutes = [
  "/", "/beta", "/signup", "/signup-persona", "/login", "/signin",
  "/forgot-password", "/reset-password", "/mentor/login", "/mentor/invite/:token",
  "/analyse-cv", "/analyse", "/analyse-linkedin", "/analyse-linkedin/chargement",
  "/analyse-linkedin/resultat/:id", "/pricing", "/emploi", "/emploi/metiers",
  "/estimation-salaire", "/estimation-salaire/chargement", "/estimation-salaire/resultat/:id",
  "/diagnostic-recherche-emploi", "/diagnostic-recherche-emploi/questions",
  "/diagnostic-recherche-emploi/chargement", "/diagnostic-recherche-emploi/resultat/:id",
  "/emploi/o/:id", "/emploi/:metier/:ville", "/offre-emploi/toulouse",
  "/faq", "/a-propos", "/fonctionnalites", "/fonctionnalites/:featureSlug",
  "/plan-du-site", "/bande-a-rebond", "/temoignages", "/presse",
  "/auteur/:slug", "/blog", "/blog/:slug", "/blog/auteur/:slug", "/cv/share/:token",
  "/legal", "/cgu", "/confidentialite", "/cgv", "/unsubscribe",
];

const memberRoutes: Partial<Record<AnalyticsSection, readonly string[]>> = {
  dashboard: ["/dashboard"],
  crm: ["/jobs", "/jobs/:slug", "/contacts", "/interviews", "/actions"],
  jobs: ["/job-recommendations", "/application-agent", "/candidature/new",
    "/candidature/:id", "/candidature/:id/ready"],
  learn: ["/my-program", "/learn", "/learn/:masterclassSlug",
    "/learn/:masterclassSlug/:classSlug",
    "/learn/:masterclassSlug/:classSlug/:lessonSlug",
    "/learn/:masterclassSlug/:classSlug/module/:moduleSlug",
    "/wellbeing", "/bootcamp", "/resielience", "/test-learning"],
  network: ["/network", "/community", "/community/:id", "/cercles"],
  companies: ["/business", "/target-companies"],
  offboarding: ["/offboarding"],
  rebond_ia: ["/rebond-ia-v2", "/rebond-ia"],
  cv: ["/cv-studio", "/my-cvs", "/cv-launch"],
  account: ["/profile", "/email-accounts", "/referrals", "/help-guide"],
  mentor: ["/mentor/discover", "/mentor/mentee/:menteeId"],
  extension: ["/extension/save", "/extension/profile"],
  admin: [
    "/admin", "/admin/microlearning", "/admin/wellbeing", "/admin/onboarding",
    "/admin/offboarding", "/admin/ab-testing", "/admin/users",
    "/admin/simulated-user-view", "/admin/referrals", "/admin/workflows",
    "/admin/emails", "/admin/automation", "/admin/email-templates", "/admin/artifacts",
    "/admin/digital-assets", "/admin/blog/posts", "/admin/blog/categories",
    "/admin/press", "/admin/social-posts", "/admin/daily-suggestions",
    "/admin/ai-logs", "/admin/robot-logs", "/admin/ats-health", "/admin/workday-health",
    "/admin/sitemap-health", "/admin/cv-enrichments", "/admin/bootcamps",
    "/admin/activation", "/admin/user-journeys", "/admin/module-feedback",
    "/admin/google-reviews", "/admin/help-guide", "/admin/job-sources",
  ],
};

function matches(pattern: string, path: string): boolean {
  const expected = pattern.split("/");
  const actual = path.split("/");
  return actual.length === expected.length && expected.every((part, index) =>
    part.startsWith(":") ? actual[index].length > 0 : actual[index] === part);
}

export function computePageContext(
  physicalPath: string,
  session: AnalyticsPageSession = {},
): AnalyticsPageContext {
  const physical = (physicalPath.split(/[?#]/)[0].replace(/\/+$/, "") || "/").toLowerCase();
  const path = logicalAppPath(physical);
  let section: AnalyticsSection = "not_found";
  if (isAppPath(physical) && path === "/") section = "dashboard";
  else if (physical === "/app/pricing") section = "account";
  else if (path === "/mentor") section = session.mentor ? "mentor" : "marketing";
  else if (isCvMetierPath(path) || marketingRoutes.some(pattern => matches(pattern, path))) section = "marketing";
  else {
    for (const [candidate, patterns] of Object.entries(memberRoutes)) {
      if (patterns.some(pattern => matches(pattern, path))) {
        section = candidate as AnalyticsSection;
        break;
      }
    }
  }
  return {
    app_section: section,
    app_area: section === "marketing" || section === "extension" || section === "not_found"
      ? section : "app",
  };
}
