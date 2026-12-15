import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// La lecture IA importe le client Mistral, qui charge la base : inutile ici.
vi.mock("../server/lib/mistralJson", () => ({ mistralJson: vi.fn() }));
import { estimateSalary, publicSalaryPreview, type SalaryProfile } from "../shared/salaryLeadEngine";
import { SalaryNegotiation } from "../client/src/components/SalaryLeadInsights";
import { formatEuros } from "../client/src/lib/salaryLeadJourney";

const NOW = new Date("2026-12-15T12:00:00Z");
const profile = (overrides: Partial<SalaryProfile> = {}): SalaryProfile => ({
  firstName: "Camille", headline: "Key account manager", location: "Lyon", metierKey: "key_account_manager",
  metierLabel: "Key account manager", metierConfidence: "forte",
  experiences: [{ title: "Key account manager", company: "Groupe SEB", start: "2019-01", end: "present", months: null, kind: "emploi" }],
  yearsInRole: 7, management: true, teamSize: 4, international: false, selectiveDegree: false, certifications: [],
  scarceSkills: ["Négociation grands comptes"], companySize: "grand_groupe", levers: [], skills: [],
  evidence: { management: "Équipe de 4", international: "", degree: "", bigEmployers: ["Groupe SEB"] },
  pillars: [], studies: null, ...overrides,
});
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/[ \n\t]+/g, " ");

describe("conseils de négociation du rapport", () => {
  it("donne le chiffre à annoncer, le variable du métier et la réponse sur le salaire actuel", () => {
    const report = estimateSalary(profile(), "cv", NOW);
    const html = text(renderToStaticMarkup(<SalaryNegotiation report={report} />));
    expect(html).toContain(`Visez ${formatEuros(report.range.max)}`);
    expect(html).toContain("Négociez le fixe avant le variable");
    expect(html).toContain(formatEuros(report.withVariable!.min - report.range.min));
    expect(html).toContain("Ne donnez pas votre salaire actuel");
    expect(html).toContain(`soit ${formatEuros(report.range.max)} brut par an`);
  });

  it("parle des avantages, pas du variable, quand le métier n'en a pas", () => {
    const report = estimateSalary(profile({ metierKey: "developpeur", metierLabel: "Développeuse", headline: "Développeuse" }), "cv", NOW);
    const html = text(renderToStaticMarkup(<SalaryNegotiation report={report} />));
    expect(report.withVariable).toBeNull();
    expect(html).toContain("Négociez le fixe avant les avantages");
    expect(html).not.toContain("Négociez le fixe avant le variable");
  });

  it("ne montre aucun montant sans compte", () => {
    const report = estimateSalary(profile(), "cv", NOW);
    const html = text(renderToStaticMarkup(<SalaryNegotiation report={publicSalaryPreview(report)} masked />));
    expect(html).not.toContain(formatEuros(report.range.max));
    expect(html).toContain("Annoncez votre chiffre en premier");
  });
});
