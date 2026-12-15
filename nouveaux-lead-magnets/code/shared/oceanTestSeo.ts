import { OCEAN_MARKETING } from "./oceanMarketingCopy";
/** Shared public copy: rendered FAQ, crawler HTML and structured data. */
export const OCEAN_TEST_PATH = "/test-ocean";
export const OCEAN_TEST_CANONICAL = "https://rebond.pro/test-ocean";
export const OCEAN_TEST_TITLE = `${OCEAN_MARKETING.fr.title} | Rebond`;
export const OCEAN_TEST_DESCRIPTION = "Passez gratuitement le test de personnalité OCEAN (Big Five). En 44 affirmations, découvrez vos 5 traits, vos 2 traits dominants et les métiers où vous serez à l'aise.";
export const OCEAN_TEST_FAQS = OCEAN_MARKETING.fr.faqs.map(([question, answer]) => ({ question, answer }));
export const OCEAN_TEST_FAQ_SCHEMA = {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: OCEAN_TEST_FAQS.map(({ question, answer }) => ({
    "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};
export const OCEAN_TEST_WEB_APPLICATION_SCHEMA = {
  "@context": "https://schema.org", "@type": "WebApplication", name: "Test OCEAN (Big Five) gratuit Rebond",
  url: OCEAN_TEST_CANONICAL, applicationCategory: "EducationalApplication", operatingSystem: "Web",
  inLanguage: ["fr", "en"], offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};
