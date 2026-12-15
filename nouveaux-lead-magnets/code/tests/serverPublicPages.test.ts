import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  SERVER_PUBLIC_PAGES, PUBLIC_PAGE_META, PUBLIC_SITEMAP_PAGES,
  PUBLIC_IMAGE_SITEMAP_PAGES,
} from "../shared/serverPublicPages";
import {
  MARKETING_FEATURE_SLUGS, MARKETING_SSR_PATHS, isMarketingSsrPath,
} from "../shared/marketingSsrRoutes";
import { CV_METIER_SLUGS, cvMetierPath } from "../shared/cvMetierSlugs";
import { pagesSitemapXml } from "../server/seo/pagesSitemap";

const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("shared server public pages", () => {
  it("declares each static URL once, with consistent canonical metadata", () => {
    expect(new Set(SERVER_PUBLIC_PAGES.map(page => page.path)).size).toBe(SERVER_PUBLIC_PAGES.length);
    for (const page of PUBLIC_PAGE_META) {
      expect(new URL(page.canonical).pathname, page.path).toBe(page.path);
      expect(page.title.length, page.path).toBeGreaterThan(0);
      expect(page.description.length, page.path).toBeGreaterThan(0);
    }
  });

  it("never advertises a static page without metadata or marked noindex", () => {
    expect(PUBLIC_SITEMAP_PAGES).toHaveLength(44);
    for (const page of PUBLIC_SITEMAP_PAGES) {
      const meta = PUBLIC_PAGE_META.find(entry => entry.path === page.path);
      expect(meta, page.path).toBeDefined();
      expect(meta?.noindex, page.path).not.toBe(true);
    }
    for (const page of PUBLIC_IMAGE_SITEMAP_PAGES) {
      expect(PUBLIC_SITEMAP_PAGES.some(entry => entry.path === page.path), page.path).toBe(true);
    }
  });

  it("includes the CV hub and every métier page in the page sitemap", () => {
    const expectedPaths = ["/cv", ...CV_METIER_SLUGS.map(cvMetierPath)];
    expect(PUBLIC_SITEMAP_PAGES.filter(page => page.path === "/cv" || page.path.startsWith("/cv/"))
      .map(page => page.path)).toEqual(expectedPaths);

    const xml = pagesSitemapXml([]);
    for (const route of expectedPaths) expect(xml).toContain(`<loc>https://rebond.pro${route}</loc>`);
    expect(xml).not.toContain("/cv/share/");
  });

  it("preserves all pre-refactor metadata and sitemap values, including ordering", () => {
    // Keep the existing page set stable; new pages are asserted separately.
    expect(digest(PUBLIC_PAGE_META.filter(page => page.path !== "/claude" && page.path !== "/test-riasec" && page.path !== "/test-ocean" && page.path !== "/estimation-salaire" && page.path !== "/diagnostic-recherche-emploi" &&
      page.path !== "/cv" && !page.path.startsWith("/cv/")).map(({ initialBody, ...meta }) => meta)))
      .toBe("d8890cccc2469aed3e93bd0cc11be475c3023a22c2cac2bd476683a665381626");
    expect(digest(PUBLIC_SITEMAP_PAGES.filter(page => page.path !== "/claude" && page.path !== "/test-riasec" && page.path !== "/test-ocean" && page.path !== "/estimation-salaire" && page.path !== "/diagnostic-recherche-emploi" &&
      page.path !== "/cv" && !page.path.startsWith("/cv/"))))
      .toBe("fe41849730250fdd9d03347d6544f2a5c0394a4fbc3d11e1d90d490e241b9f89");
  });

  it("advertises only the RIASEC landing, never questionnaires or private results", () => {
    expect(PUBLIC_PAGE_META.find(page => page.path === "/test-riasec")).toMatchObject({
      canonical: "https://rebond.pro/test-riasec", initialBody: "riasec-test", suppressKeywords: true,
    });
    expect(PUBLIC_SITEMAP_PAGES.filter(page => page.path.startsWith("/test-riasec")).map(page => page.path))
      .toEqual(["/test-riasec"]);
  });

  it("advertises only the OCEAN landing, never its questions or private results", () => {
    expect(PUBLIC_PAGE_META.find(page => page.path === "/test-ocean")).toMatchObject({
      canonical: "https://rebond.pro/test-ocean", initialBody: "ocean-test", suppressKeywords: true,
    });
    expect(PUBLIC_SITEMAP_PAGES.filter(page => page.path.startsWith("/test-ocean")).map(page => page.path))
      .toEqual(["/test-ocean"]);
  });

  it("advertises only the job search diagnostic landing, never its questions or private results", () => {
    expect(PUBLIC_PAGE_META.find(page => page.path === "/diagnostic-recherche-emploi")).toMatchObject({
      canonical: "https://rebond.pro/diagnostic-recherche-emploi", initialBody: "diagnostic-recherche-emploi", suppressKeywords: true,
    });
    expect(PUBLIC_SITEMAP_PAGES.filter(page => page.path.startsWith("/diagnostic-recherche-emploi")).map(page => page.path))
      .toEqual(["/diagnostic-recherche-emploi"]);
  });

  it("advertises the public Claude connector page with French indexable metadata", () => {
    expect(PUBLIC_PAGE_META.find(page => page.path === "/claude")).toMatchObject({
      title: expect.stringContaining("Rebond dans Claude"),
      description: expect.stringContaining("offres d’emploi"),
      canonical: "https://rebond.pro/claude",
      h1: "Rebond dans Claude",
    });
    expect(PUBLIC_SITEMAP_PAGES.find(page => page.path === "/claude")).toBeDefined();
  });

  it("preserves the marketing SSR route and feature order", () => {
    expect(MARKETING_SSR_PATHS).toEqual([
      "/", "/pricing", "/faq", "/a-propos", "/fonctionnalites", "/temoignages",
      "/bande-a-rebond", "/presse", "/plan-du-site", "/blog", "/emploi",
      "/legal", "/cgu", "/cgv", "/confidentialite", "/mcp-doc",
      "/claude",
      "/cv", ...CV_METIER_SLUGS.map(cvMetierPath),
    ]);
    expect(MARKETING_FEATURE_SLUGS).toEqual([
      "suivirechercheemploi", "masterclass", "offres-emploi", "CRM",
      "agent-candidature", "profil-professionnel", "coach-ia",
    ]);
    for (const page of SERVER_PUBLIC_PAGES) {
      expect(isMarketingSsrPath(page.path), page.path).toBe(!!page.marketingSsr);
    }
  });

  it("preserves dedicated HTML and noindex exclusions rather than enabling marketing SSR", () => {
    expect(PUBLIC_PAGE_META.filter(page => page.initialBody).map(page => [page.path, page.initialBody]))
      .toEqual([["/estimation-salaire", "salary-estimate"], ["/analyse-cv", "cv-analysis"], ["/analyse-linkedin", "linkedin-analysis"], ["/test-riasec", "riasec-test"], ["/test-ocean", "ocean-test"], ["/diagnostic-recherche-emploi", "diagnostic-recherche-emploi"]]);
    expect(PUBLIC_PAGE_META.find(page => page.path === "/signin")?.noindex).toBe(true);
    for (const path of ["/signin", "/legal", "/cgu", "/cgv", "/confidentialite", "/plan-du-site", "/emploi/metiers"]) {
      expect(PUBLIC_SITEMAP_PAGES.some(page => page.path === path), path).toBe(false);
    }
  });

  it("does not expand the dynamic crawler route contract", () => {
    for (const path of ["/blog/article", "/auteur/auteur", "/blog/auteur/auteur"]) {
      expect(isMarketingSsrPath(path), path).toBe(true);
    }
    for (const path of [
      "/inconnue", "/app", "/emploi/o/offre", "/blog/article/suite",
      "/blog/", "/auteur/", "/fonctionnalites/crm", "/fonctionnalites/inconnue",
    ]) {
      expect(isMarketingSsrPath(path), path).toBe(false);
    }
  });
});
