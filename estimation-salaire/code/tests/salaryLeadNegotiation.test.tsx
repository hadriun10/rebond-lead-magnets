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
  it("donne la cible, le plancher, la fourchette à annoncer et la réponse sur le salaire actuel", () => {
    const report = estimateSalary(profile(), "cv", NOW);
    const markup = renderToStaticMarkup(<SalaryNegotiation report={report} />);
    const html = text(markup);
    expect(html).toContain(`Votre cible est de ${formatEuros(report.range.max)} brut annuel fixe`);
    expect(html).toContain(`Votre plancher est de ${formatEuros(report.range.min)}`);
    expect(html).toContain(`Je vise entre ${formatEuros(report.range.max)} et`);
    expect(html).toContain(formatEuros(report.withVariable!.min - report.range.min));
    expect(html).toContain("Mon salaire actuel correspond à un autre périmètre");
    expect(markup).toContain('href="/app/learn/entretien/negociation/nego-intro"');
  });

  it("ne parle pas de variable quand le métier n'en a pas", () => {
    const report = estimateSalary(profile({ metierKey: "developpeur", metierLabel: "Développeuse", headline: "Développeuse" }), "cv", NOW);
    const html = text(renderToStaticMarkup(<SalaryNegotiation report={report} />));
    expect(report.withVariable).toBeNull();
    expect(html).not.toContain("Le variable de votre métier");
  });

  it("ne montre aucun montant sans compte, mais garde le lien vers la masterclass", () => {
    const report = estimateSalary(profile(), "cv", NOW);
    const html = text(renderToStaticMarkup(<SalaryNegotiation report={publicSalaryPreview(report)} masked />));
    expect(html).not.toContain(formatEuros(report.range.max));
    expect(html).toContain("Fixez votre cible et votre plancher");
    expect(html).toContain("Suivre la masterclass");
  });
});
