import { describe, expect, it } from "vitest";
import {
  buildDiagnosticReport, DELAI_MAX, DELAI_MIN, estimateDays, findBlocage, isDiagnosticReport, publicDiagnosticPreview,
} from "../shared/diagnosticLead";
import { BLOCAGE_KEYS, DIAGNOSTIC_BLOCAGES, DIAGNOSTIC_MODULES, diagnosticModuleUrl } from "../shared/diagnosticLeadContent";
import {
  DIAGNOSTIC_QUESTION_COUNT, DiagnosticAnswersError, parseDiagnosticAnswers, type DiagnosticAnswers,
} from "../shared/diagnosticLeadQuestions";

/** Une recherche où rien ne bloque : chaque cas ne change que ce qui le fait sortir de l'arbre. */
const BASE: DiagnosticAnswers = {
  q1: "1_3_mois", q2: "sans_emploi", q3: "Chef de projet digital", q4: 5, q5: 4, q6: "5_10h",
  q7: "16_30", q8: ["annonces", "recommandations"], q9: "4_10", q10: "3_5", q11: "parfois", q12: "jamais",
  q13: ["cv", "entretiens", "retour"], q14: 2, q15: "aucun",
};
const answers = (patch: Partial<DiagnosticAnswers>): DiagnosticAnswers => ({ ...BASE, ...patch });

describe("arbre de décision : une sortie par blocage", () => {
  it("moins d'un mois de recherche : lancer la machine, avant tout le reste", () => {
    expect(findBlocage(answers({ q1: "moins_1_mois", q4: 1, q7: "0_5", q9: "aucune" }))).toBe("lancer");
  });
  it("cible floue : « Plutôt pas d'accord » à la question 4", () => {
    expect(findBlocage(answers({ q4: 2 }))).toBe("cible");
  });
  it("cible floue : « Neutre » à la question 4 et des postes éloignés de son parcours", () => {
    expect(findBlocage(answers({ q4: 3, q5: 2 }))).toBe("cible");
    expect(findBlocage(answers({ q4: 3, q5: 3 }))).toBe("rythme");
  });
  it("pas assez d'opportunités : moins de 16 candidatures et moins de 4 contacts", () => {
    expect(findBlocage(answers({ q7: "6_15", q9: "1_3" }))).toBe("opportunites");
  });
  it("assez de volume avec 4 contacts réseau, même avec peu de candidatures", () => {
    expect(findBlocage(answers({ q7: "0_5", q9: "4_10", q10: "1_2", q11: "pas_encore", q12: "pas_encore" }))).toBe("rythme");
  });
  it("tri : moins d'une réponse pour 10 candidatures", () => {
    expect(findBlocage(answers({ q7: "16_30", q10: "1_2" }))).toBe("tri");
    expect(findBlocage(answers({ q7: "plus_30", q10: "aucune" }))).toBe("tri");
    expect(findBlocage(answers({ q7: "plus_30", q10: "3_5" }))).not.toBe("tri");
  });
  it("entretiens : jamais passé au tour suivant", () => {
    expect(findBlocage(answers({ q11: "jamais" }))).toBe("entretiens");
  });
  it("pas encore d'entretien : ce n'est pas un échec à l'oral", () => {
    expect(findBlocage(answers({ q11: "pas_encore", q12: "pas_encore" }))).toBe("rythme");
  });
  it("finale : deux finales perdues ou plus", () => {
    expect(findBlocage(answers({ q12: "deux_plus" }))).toBe("finale");
    expect(findBlocage(answers({ q12: "une" }))).toBe("rythme");
  });
  it("rien ne bloque : la méthode marche", () => {
    expect(findBlocage(BASE)).toBe("rythme");
  });
});

describe("délai estimé", () => {
  it("part de la base du blocage avec 5 à 10 h par semaine et 1 à 3 mois de recherche", () => {
    expect(estimateDays("entretiens", { q1: "1_3_mois", q6: "5_10h" })).toBe(43);
    expect(estimateDays("finale", { q1: "1_3_mois", q6: "5_10h" })).toBe(31);
  });
  it("s'allonge avec peu de temps et une recherche longue, raccourcit avec beaucoup de temps", () => {
    expect(estimateDays("tri", { q1: "3_6_mois", q6: "2_5h" })).toBe(52 + 3 + 4);
    expect(estimateDays("entretiens", { q1: "1_3_mois", q6: "plus_10h" })).toBe(38);
  });
  it("reste entre 21 et 60 jours", () => {
    expect(estimateDays("cible", { q1: "plus_6_mois", q6: "moins_2h" })).toBe(DELAI_MAX);
    for (const key of BLOCAGE_KEYS) for (const q6 of ["moins_2h", "2_5h", "5_10h", "plus_10h"] as const)
      for (const q1 of ["moins_1_mois", "1_3_mois", "3_6_mois", "plus_6_mois"] as const) {
        const days = estimateDays(key, { q1, q6 });
        expect(days).toBeGreaterThanOrEqual(DELAI_MIN);
        expect(days).toBeLessThanOrEqual(DELAI_MAX);
      }
  });
});

describe("rapport", () => {
  it("écrit l'entonnoir avec les fourchettes choisies et marque l'étape qui bloque", () => {
    const report = buildDiagnosticReport(answers({ q7: "16_30", q10: "1_2", q11: "pas_encore", q12: "pas_encore" }));
    expect(report.blocage).toBe("tri");
    expect(report.funnel.map((step) => step.status)).toEqual(["ok", "ok", "block", "wait", "wait", "wait"]);
    expect(report.funnel[1].phrase).toBe("16 à 30 candidatures le mois dernier. Votre rythme est bon.");
    expect(report.funnel[2].phrase).toBe("1 ou 2 réponses sur 16 à 30 candidatures. Les candidats qui avancent en obtiennent au moins une sur dix.");
    expect(report.funnel[3].phrase).toBe("Vous n'avez pas encore passé d'entretien.");
    expect(report.funnel[5].phrase).toBe(`C'est l'objectif de votre plan, d'ici ${report.days} jours.`);
  });
  it("cite la réponse donnée à la question 4 et le volume réel", () => {
    const cible = buildDiagnosticReport(answers({ q4: 2, q5: 1 }));
    expect(cible.why[0].text).toContain("vous avez répondu « plutôt pas d'accord »");
    expect(cible.why).toHaveLength(3);
    expect(buildDiagnosticReport(answers({ q4: 2, q5: 4 })).why).toHaveLength(2);
    const opportunites = buildDiagnosticReport(answers({ q7: "0_5", q9: "aucune", q8: ["annonces"] }));
    expect(opportunites.why[1].text).toContain("Vous avez envoyé 0 à 5 candidatures le mois dernier et contacté aucune personne de votre réseau.");
    expect(opportunites.why[2].text).toBe("Toutes vos candidatures passent par des annonces. Une recommandation interne vaut des dizaines de candidatures envoyées à froid.");
  });
  it("n'explique le CV non adapté que si la personne ne l'adapte pas (question 13)", () => {
    const adapted = buildDiagnosticReport(answers({ q10: "aucune" }));
    const without = buildDiagnosticReport(answers({ q10: "aucune", q13: [] }));
    expect(adapted.blocage).toBe("tri");
    expect(adapted.once).toHaveLength(4);
    expect(adapted.actionsCount).toBe(6);
    expect(adapted.why).toHaveLength(2);
    expect(without.why.at(-1)?.lead).toBe("Vous n'adaptez pas votre CV à chaque offre.");
  });
  it("« La méthode marche » : l'étape Finale dit combien de processus sont en cours (question 15)", () => {
    expect(buildDiagnosticReport(answers({ q15: "un" })).funnel[4].phrase).toBe("Un processus est en cours.");
    expect(buildDiagnosticReport(answers({ q15: "deux_plus" })).funnel[4].phrase).toBe("Plusieurs processus sont en cours.");
    expect(buildDiagnosticReport(answers({ q15: "aucun" })).funnel[4].phrase).toBe("Une finale est en cours.");
  });
  it("« Lancer la recherche » : relancer les processus en cours remplace le bilan de la semaine", () => {
    const withProcess = buildDiagnosticReport(answers({ q1: "moins_1_mois", q15: "un" }));
    expect(withProcess.routine[0]).toEqual({ title: "Relancer vos processus en cours", freq: "sous 5 jours", modules: ["feedback"] });
    expect(withProcess.routine.map((action) => action.title)).toEqual([
      "Relancer vos processus en cours", "Envoyer 8 candidatures ciblées", "Contacter 5 personnes de votre réseau",
    ]);
    expect(withProcess.actionsCount).toBe(6);
    const none = buildDiagnosticReport(answers({ q1: "moins_1_mois", q15: "aucun" }));
    expect(none.routine[0].title).toBe("Envoyer 8 candidatures ciblées");
    expect(buildDiagnosticReport(answers({ q11: "jamais", q15: "un" })).routine[0].title).not.toBe("Relancer vos processus en cours");
  });
  it("reprend le temps hebdomadaire déclaré dans le plan de départ", () => {
    const report = buildDiagnosticReport(answers({ q1: "moins_1_mois", q6: "2_5h" }));
    expect(report.once[1].title).toBe("Fixer votre rythme de 2 à 5 h par semaine");
    expect(report.funnel.every((step) => step.status === "wait")).toBe(true);
  });
  it("regroupe les modules par coach, avec des liens vers l'espace membre", () => {
    const report = buildDiagnosticReport(answers({ q11: "jamais" }));
    expect(report.coaches.map((group) => group.coach)).toEqual(["vincent", "natacha"]);
    expect(diagnosticModuleUrl("prepa")).toBe("/app/learn/entretien/preparation-entretien/entretien_prepare");
  });
  it("donne 6 actions et un module existant à chaque blocage", () => {
    for (const key of BLOCAGE_KEYS) {
      const content = DIAGNOSTIC_BLOCAGES[key];
      expect(content.once.length + content.routine.length, key).toBe(6);
      for (const module of [...content.resources, ...content.once.flatMap((a) => a.modules), ...content.routine.flatMap((a) => a.modules)]) {
        expect(DIAGNOSTIC_MODULES[module], `${key}:${module}`).toBeDefined();
      }
    }
  });
  it("l'aperçu sans compte ne transporte ni les explications ni les actions cachées", () => {
    const report = buildDiagnosticReport(answers({ q11: "jamais", q13: [] }));
    const preview = publicDiagnosticPreview(report);
    expect(preview.locked).toBe(true);
    expect(preview.why).toEqual(report.why.slice(0, 1));
    expect(preview.hiddenWhy).toBe(2);
    expect(preview.once).toHaveLength(1);
    expect(preview.hiddenOnce).toBe(2);
    expect(preview.routine).toHaveLength(1);
    expect(preview.hiddenRoutine).toBe(2);
    expect(JSON.stringify(preview)).not.toContain(report.why[1].lead);
    expect(JSON.stringify(preview)).not.toContain(report.once[1].title);
    expect(JSON.stringify(preview.coaches)).not.toContain("prepa");
    expect(isDiagnosticReport(preview)).toBe(true);
    expect(isDiagnosticReport(report)).toBe(true);
  });
});

describe("toujours 6 actions", () => {
  it("chaque blocage donne exactement 6 actions, quelles que soient les réponses qui modulent le plan", () => {
    // Toutes les réponses qui changent le plan sans changer le blocage, croisées avec une entrée par blocage.
    const exits: Partial<DiagnosticAnswers>[] = [
      { q1: "moins_1_mois" }, { q4: 2 }, { q7: "6_15", q9: "1_3" }, { q10: "aucune" },
      { q11: "jamais" }, { q12: "deux_plus" }, {},
    ];
    const seen = new Set<string>();
    for (const exit of exits) for (const q15 of ["aucun", "un", "deux_plus"] as const)
      for (const q13 of [[], ["cv"], ["cv", "entretiens", "retour"]] as DiagnosticAnswers["q13"][])
        for (const q6 of ["moins_2h", "plus_10h"] as const) for (const q5 of [1, 5] as const)
          for (const q8 of [["annonces"], ["recommandations"]] as DiagnosticAnswers["q8"][]) {
            const report = buildDiagnosticReport(answers({ ...exit, q15, q13, q6, q5, q8 }));
            seen.add(report.blocage);
            expect(report.once.length + report.routine.length, `${report.blocage} ${JSON.stringify({ ...exit, q15 })}`).toBe(6);
            expect(report.actionsCount).toBe(6);
            const preview = publicDiagnosticPreview(report);
            expect(preview.once.length + preview.hiddenOnce + preview.routine.length + preview.hiddenRoutine).toBe(6);
          }
    expect([...seen].sort()).toEqual([...BLOCAGE_KEYS].sort());
  });
});

describe("validation des réponses", () => {
  it("accepte les 15 réponses, normalise le poste et les choix multiples", () => {
    expect(DIAGNOSTIC_QUESTION_COUNT).toBe(15);
    const parsed = parseDiagnosticAnswers({ ...BASE, q3: "  Chef   de projet ", q8: ["recommandations", "annonces", "annonces"] });
    expect(parsed.q3).toBe("Chef de projet");
    expect(parsed.q8).toEqual(["annonces", "recommandations"]);
  });
  it("refuse une réponse absente, hors liste ou mal formée", () => {
    const cases: [unknown, string][] = [
      [null, "answers"], [[], "answers"],
      [{ ...BASE, q1: undefined }, "q1"],
      [{ ...BASE, q7: "beaucoup" }, "q7"],
      [{ ...BASE, q4: 6 }, "q4"],
      [{ ...BASE, q14: 2.5 }, "q14"],
      [{ ...BASE, q15: undefined }, "q15"],
      [{ ...BASE, q13: ["linkedin"] }, "q13"],
      [{ ...BASE, q3: " " }, "q3"],
      [{ ...BASE, q3: "x".repeat(121) }, "q3"],
      [{ ...BASE, q8: "annonces" }, "q8"],
      [{ ...BASE, q13: ["cv", "toString"] }, "q13"],
      [{ ...BASE, q2: "constructor" }, "q2"],
    ];
    for (const [input, question] of cases) {
      expect(() => parseDiagnosticAnswers(input), question).toThrow(DiagnosticAnswersError);
      try { parseDiagnosticAnswers(input); } catch (error) { expect((error as DiagnosticAnswersError).question).toBe(question); }
    }
  });
});
