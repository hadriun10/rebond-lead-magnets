// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const captured = vi.hoisted(() => [] as [string, Record<string, unknown> | undefined][]);
vi.mock("@/lib/posthog", () => ({ capture: (event: string, properties?: Record<string, unknown>) => captured.push([event, properties]) }));
vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/assets/rebond-logo-h96.webp", () => ({ default: "logo.webp" }));

import DiagnosticLeadQuestions from "@/pages/DiagnosticLeadQuestions";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
let host: HTMLDivElement;

const render = () => act(() => { root = createRoot(host); root.render(<DiagnosticLeadQuestions />); });
const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const click = (id: string) => act(() => { byTestId(id)!.click(); });
const heading = () => host.querySelector("h1")?.textContent ?? "";

beforeEach(() => {
  captured.length = 0;
  sessionStorage.clear();
  window.history.replaceState(null, "", "/diagnostic-recherche-emploi/questions");
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => { act(() => root?.unmount()); root = undefined; host.remove(); });

describe("écran d'introduction du diagnostic", () => {
  it("demande d'abord 5 minutes, puis montre les 3 étapes, puis la question 1", () => {
    render();
    expect(heading()).toBe("Avez-vous 5 minutes devant vous ?");
    click("diagnostic-intro-yes");
    expect(byTestId("diagnostic-tuto")?.dataset.step).toBe("1");
    expect(heading()).toContain("Vous répondez à 15 questions");
    click("diagnostic-tuto-next");
    expect(heading()).toContain("Nous repérons l'étape où votre recherche bloque");
    click("diagnostic-tuto-next");
    expect(heading()).toContain("Vous recevez votre plan sur 60 jours");
    click("diagnostic-tuto-start");
    expect(byTestId("diagnostic-question")?.textContent).toBe("Depuis combien de temps cherchez-vous ?");
    expect(captured.map(([event, properties]) => `${event}:${properties?.step ?? ""}`)).toEqual([
      "diagnostic_lead_intro:time", "diagnostic_lead_intro:tuto1", "diagnostic_lead_intro:tuto2",
      "diagnostic_lead_intro:tuto3", "diagnostic_lead_questions_started:",
    ]);
  });

  it("« Non, pas maintenant » propose de revenir plus tard, et le retour ramène à la question du temps", () => {
    render();
    click("diagnostic-intro-no");
    expect(heading()).toBe("Pas de souci, revenez quand vous aurez 5 minutes");
    expect(host.querySelector("a.dgq-cta")?.textContent).toBe("Revenir à la présentation du diagnostic");
    click("diagnostic-back");
    expect(heading()).toBe("Avez-vous 5 minutes devant vous ?");
  });

  it("une progression déjà commencée reprend à sa question, sans repasser par l'introduction", () => {
    sessionStorage.setItem("diagnosticLeadProgress", JSON.stringify({ version: 2, answers: { q1: "1_3_mois", q2: "en_poste" }, index: 2 }));
    render();
    expect(byTestId("diagnostic-question")?.textContent).toBe("Le poste que vous visez");
    expect(captured.filter(([event]) => event === "diagnostic_lead_intro")).toEqual([]);
  });

  it("depuis la question 1, le retour ramène à la dernière étape du tutoriel", () => {
    render();
    click("diagnostic-intro-yes"); click("diagnostic-tuto-next"); click("diagnostic-tuto-next"); click("diagnostic-tuto-start");
    click("diagnostic-back");
    expect(byTestId("diagnostic-tuto")?.dataset.step).toBe("3");
  });
});
