import { describe, expect, it } from "vitest";
import data from "../server/data/big-five-44.json";
import {
  calculateOcean, dominantTraits, isCompleteOcean, OCEAN_DIMENSIONS, OCEAN_ORDER, OCEAN_QUESTIONS,
  oceanLetters, oceanPairKey, previewOceanScores, scoreOcean, type OceanAnswers, type OceanDimension,
} from "../shared/ocean";
import { fallbackOceanReport, interpretOcean, publicOceanPreview } from "../server/services/oceanLeadInterpretation";

const all = (n: number): OceanAnswers => Object.fromEntries(OCEAN_QUESTIONS.map(q => [q.id, n]));
/** The app's generic Likert scoring (quizService.calculateScores), written independently. */
function appBigFiveScores(answers: OceanAnswers) {
  const raw: Record<string, number> = {}, max: Record<string, number> = {};
  for (const q of data.questions) for (const w of q.scoringWeights) {
    const answer = answers[String(q.order)];
    raw[w.dimensionId] = (raw[w.dimensionId] ?? 0) + (w.reversed ? 6 - answer : answer) * w.weight;
    max[w.dimensionId] = (max[w.dimensionId] ?? 0) + 5 * w.weight;
  }
  return Object.fromEntries(Object.keys(raw).map(d => [d, Math.round(raw[d] / max[d] * 100)]));
}

describe("OCEAN scoring", () => {
  it("uses the 44 Big Five statements of the app, in their original order, with the app's trait names", () => {
    expect(OCEAN_QUESTIONS).toHaveLength(44);
    expect(OCEAN_QUESTIONS.map(q => q.id)).toEqual(Array.from({ length: 44 }, (_, i) => String(i + 1)));
    expect(OCEAN_QUESTIONS[4].textFr).toBe("Je me vois comme quelqu'un qui est original, a de nouvelles idées");
    expect(OCEAN_ORDER.map(d => OCEAN_DIMENSIONS[d].label))
      .toEqual(["Ouverture", "Conscience", "Extraversion", "Agréabilité", "Stabilité émotionnelle"]);
    expect(OCEAN_ORDER.map(d => OCEAN_DIMENSIONS[d].letter).join("")).toBe("OCEAN");
  });

  it("reverses the reversed statements (6 - answer), like the app", () => {
    // Extraversion: 8 statements, 3 reversed (6, 21, 31). All « 5 » → 5×5 + 3×1 = 28 / 40.
    expect(scoreOcean(all(5)).extraversion).toBe(70);
    // Emotional stability: 8 statements, 5 reversed (4, 14, 19, 29, 39). All « 5 » → 3×5 + 5×1 = 20 / 40.
    expect(scoreOcean(all(5)).neuroticism).toBe(50);
    expect(scoreOcean(all(3))).toEqual({ openness: 60, conscientiousness: 60, extraversion: 60, agreeableness: 60, neuroticism: 60 });
    // « Déprimé, cafardeux » fully agreed lowers stability; « décontracté » fully agreed raises it.
    const anxious = { ...all(3), "4": 5 }, relaxed = { ...all(3), "9": 5 };
    expect(scoreOcean(anxious).neuroticism).toBeLessThan(60);
    expect(scoreOcean(relaxed).neuroticism).toBeGreaterThan(60);
    expect(calculateOcean(all(4)).openness).toMatchObject({ questionsCount: 10, maxPossible: 50 });
  });

  it("gives exactly the scores of the app's Big Five quiz, so public and masterclass results compare", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const answers = Object.fromEntries(OCEAN_QUESTIONS.map(q => [q.id, 1 + (q.order * seed + seed) % 5]));
      expect(scoreOcean(answers)).toEqual(appBigFiveScores(answers));
    }
  });

  it("refuses an incomplete or invalid questionnaire", () => {
    expect(isCompleteOcean(all(3))).toBe(true);
    const missing = all(3); delete missing["44"];
    expect(isCompleteOcean(missing)).toBe(false);
    expect(isCompleteOcean({ ...all(3), "7": 6 })).toBe(false);
    expect(isCompleteOcean({ ...all(3), "45": 3 })).toBe(false);
    expect(() => scoreOcean(missing)).toThrow();
    expect(previewOceanScores({})).toEqual(scoreOcean(all(3)));
  });

  it("reads a profile through its two dominant traits, ties broken in OCEAN order", () => {
    const scores = { openness: 82, conscientiousness: 74, extraversion: 45, agreeableness: 58, neuroticism: 51 };
    expect(dominantTraits(scores)).toEqual(["openness", "conscientiousness"]);
    expect(oceanLetters(dominantTraits(scores))).toBe("OC");
    expect(dominantTraits({ ...scores, conscientiousness: 82 })).toEqual(["openness", "conscientiousness"]);
    expect(oceanPairKey("neuroticism", "openness")).toBe("openness+neuroticism");
  });
});

describe("OCEAN editorial report", () => {
  const scores = { openness: 82, conscientiousness: 74, extraversion: 45, agreeableness: 58, neuroticism: 51 };
  it("writes the validated mock-up reading for Ouverture + Conscience, without AI", async () => {
    const report = await interpretOcean(scores, "fr");
    expect(report).toMatchObject({ letters: "OC", code: ["openness", "conscientiousness"], aiWritten: false, flat: false });
    expect(report.summary).toBe("Vous avancez en explorant de nouvelles idées tout en les menant à bien avec rigueur. Ce mélange est plus rare qu'il n'y paraît.");
    expect(report.jobs.map(job => job.title)).toEqual(["Chef·fe de projet innovation", "Consultant·e en stratégie",
      "Chargé·e de recherche et développement", "Responsable qualité et amélioration continue"]);
    expect(report.environments).toEqual(["Les équipes qui documentent leurs décisions vous mettent particulièrement à l'aise."]);
    expect(report.cvKeywords).toEqual(expect.arrayContaining(["créativité", "rigueur", "sens de l'analyse", "autonomie"]));
  });
  it("covers every pair of dominant traits in both languages, with no colon or em dash in new French copy", () => {
    for (const a of OCEAN_ORDER) for (const b of OCEAN_ORDER) if (a !== b) for (const locale of ["fr", "en"] as const) {
      const top: Record<OceanDimension, number> = { openness: 40, conscientiousness: 40, extraversion: 40, agreeableness: 40, neuroticism: 40 };
      top[a] = 90; top[b] = 80;
      const report = fallbackOceanReport(top, locale);
      expect(report.code).toEqual([a, b]);
      expect(report.jobs).toHaveLength(4);
      expect(report.summary.length).toBeGreaterThan(20);
      if (locale === "fr") for (const text of [report.summary, ...report.jobs.map(job => job.why), ...report.environments, ...report.advice]) {
        expect(text).not.toMatch(/ :|—/);
      }
    }
  });
  it("never sends precise scores, job titles or CV keywords without an account", () => {
    const preview = publicOceanPreview(fallbackOceanReport(scores, "fr"));
    expect(preview.locked).toBe(true);
    expect(preview.scores).toEqual({ openness: 80, conscientiousness: 70, extraversion: 50, agreeableness: 60, neuroticism: 50 });
    expect(preview.jobs.every(job => job.title === "")).toBe(true);
    expect(preview.cvKeywords).toEqual([]);
    expect(JSON.stringify(preview)).not.toContain("Chef·fe de projet innovation");
    expect(preview.letters).toBe("OC");
  });
  it("flags a flat profile", () => {
    const flat = fallbackOceanReport({ openness: 60, conscientiousness: 58, extraversion: 55, agreeableness: 52, neuroticism: 50 });
    expect(flat.flat).toBe(true);
    expect(flat.summary).toMatch(/^Vos traits sont proches/);
  });
});
