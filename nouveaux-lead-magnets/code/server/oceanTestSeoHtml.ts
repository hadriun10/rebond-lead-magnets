import { OCEAN_DIMENSIONS, OCEAN_ORDER } from "../shared/ocean";
import { publicInterfaceText } from "../shared/publicInterfaceCopy";
import { OCEAN_MARKETING } from "../shared/oceanMarketingCopy";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export function oceanTestInitialHtml(language = "fr") {
  const en = language.startsWith("en");
  const copy = OCEAN_MARKETING[en ? "en" : "fr"];
  const t = (s: string) => escapeHtml(publicInterfaceText(s, language));
  return `<main id="ocean-test-initial">
    <p>${escapeHtml(copy.eyebrow)}</p>
    <h1>${escapeHtml(copy.title)}</h1>
    <p>${escapeHtml(copy.subtitle)}</p>
    <p>${en ? "10 minutes · 44 questions · Free" : "10 minutes · 44 questions · Gratuit"}</p>
    <h2>${escapeHtml(copy.gainsTitle)}</h2>
    <ul>${copy.gains.map(gain => `<li>${escapeHtml(gain)}</li>`).join("")}</ul>
    <h2>${escapeHtml(copy.typesTitle)}</h2>
    <ul>${OCEAN_ORDER.map(d => `<li><strong>${escapeHtml(en ? OCEAN_DIMENSIONS[d].labelEn : OCEAN_DIMENSIONS[d].labelFr)}</strong> ${escapeHtml(copy.traits[d])}</li>`).join("")}</ul>
    <a href="/test-ocean/questions${en ? "?lng=en" : ""}">${t("Commencer le test")}</a>
    <section><h2>${escapeHtml(copy.faqTitle)}</h2>
      ${copy.faqs.map(([question, answer]) => `<article><h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p></article>`).join("")}
    </section>
  </main>`;
}
