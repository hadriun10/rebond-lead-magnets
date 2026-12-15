import { DIAGNOSTIC_LEAD_FAQS, DIAGNOSTIC_LEAD_H1, DIAGNOSTIC_LEAD_SUB } from "../shared/diagnosticLeadSeo";

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** HTML lu par les robots avant le chargement de l'application. Textes publics uniquement, jamais de réponse ni d'identifiant. */
export function diagnosticLeadInitialHtml(): string {
  return `<main id="diagnostic-lead-initial">
    <p>Gratuit · 5 minutes · 15 questions</p>
    <h1>${escapeHtml(DIAGNOSTIC_LEAD_H1)}</h1>
    <p>${escapeHtml(DIAGNOSTIC_LEAD_SUB)}</p>
    <h2>L'étape où votre recherche bloque</h2>
    <p>Une recherche d'emploi passe par plusieurs étapes, de la cible jusqu'à l'offre. On repère celle où vous perdez le plus de chances, pour y mettre vos efforts.</p>
    <ul>
      <li>Votre cible. Un poste trop flou fait fuir les recruteurs. Vous apprenez à viser juste.</li>
      <li>Vos opportunités. Peu de candidatures et de contacts donnent peu de réponses. Vous créez plus d'occasions chaque semaine.</li>
      <li>Le tri des CV. Vos candidatures partent sans réponse. Vous passez le premier filtre.</li>
      <li>Vos entretiens. Vous décrochez des entretiens sans aller plus loin. Vous préparez chacun avec méthode.</li>
    </ul>
    <a href="/diagnostic-recherche-emploi/questions">Commencer mon diagnostic</a>
    <section aria-labelledby="diagnostic-faq-title">
      <h2 id="diagnostic-faq-title">Vos questions sur le plan</h2>
      ${DIAGNOSTIC_LEAD_FAQS.map(({ question, answer }) => `<article><h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p></article>`).join("")}
    </section>
  </main>`;
}
