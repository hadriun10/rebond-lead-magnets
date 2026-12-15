import { createHash } from "node:crypto";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { salaryEstimateInitialHtml } from "../server/salaryEstimateSeoHtml";
import { SALARY_ESTIMATE_CANONICAL, SALARY_ESTIMATE_FAQS } from "../shared/salaryEstimateSeo";
import { SERVER_PUBLIC_PAGES } from "../shared/serverPublicPages";
import { computePageContext } from "../shared/pageAnalytics";
const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
describe("pinned salary content and SEO", () => {
  it("retains the reference extraction prompt verbatim", () => {
    const source = fs.readFileSync("server/services/salaryLeadExtraction.ts", "utf8");
    expect(digest(source.slice(source.indexOf("export const SALARY_EXTRACTION_PROMPT"), source.indexOf("const KINDS"))))
      .toBe("8656744316f031a08e363c9565af21c323d36b3516cf9ecc78b1ac7045466525");
  });
  // Grille v2 recalée sur l'étude Apec 2026 (décembre 2026) : toute retouche doit changer cette empreinte volontairement.
  it("retains the reference salary grid without recalibration", () => {
    expect(digest(fs.readFileSync("shared/salaryGrid.ts"))).toBe("07face9bd037e5c342d4d11ccbc5265d424ebd9588e4e86e48b72b810e127d4b");
  });
  it("declares the landing alone in the sitemap, with initial crawler HTML", () => {
    const pages = SERVER_PUBLIC_PAGES.filter(page => page.path.startsWith("/estimation-salaire"));
    expect(pages).toHaveLength(1);
    expect(pages[0].meta?.canonical).toBe(SALARY_ESTIMATE_CANONICAL);
    expect(pages[0].meta?.initialBody).toBe("salary-estimate");
    expect(pages[0].meta?.h1).toBe("Estimation de salaire gratuite : combien valez-vous sur le marché ?");
    const html = salaryEstimateInitialHtml();
    for (const faq of SALARY_ESTIMATE_FAQS) expect(html).toContain(faq.question.replaceAll("'", "&#39;"));
    expect(html).not.toContain("<script");
  });
  it.each(["/estimation-salaire", "/estimation-salaire/chargement", "/estimation-salaire/resultat/opaque-id"])(
    "classifies %s as public acquisition", path => expect(computePageContext(path)).toEqual({ app_area: "marketing", app_section: "marketing" }),
  );
});
