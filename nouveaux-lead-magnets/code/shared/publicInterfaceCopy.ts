import english from "../client/src/locales/interface.en.json";
import publicEnglish from "../client/src/locales/public-marketing.en.json";
import supplement from "../client/src/locales/public-supplement.en.json";
import metadata from "../client/src/locales/public-metadata.en.json";
import taxonomy from "../client/src/locales/public-taxonomy.en.json";
import dashboard from "../client/src/locales/dashboard.en.json";
import accessibility from "../client/src/locales/accessibility.en.json";
import cvReportInterface from "../client/src/locales/cv-report-interface.en.json";
import mentor from "../client/src/locales/mentor.en.json";
import publicState from "../client/src/locales/public-state.en.json";
import publicJobV4 from "../client/src/locales/public-job-v4.en.json";
import { OCEAN_MARKETING } from "./oceanMarketingCopy";

// Code-owned interface copy only, never CMS responses or personal documents.
export const publicInterfaceEnglish: Record<string, string> = {
  ...publicEnglish, ...supplement, ...metadata, ...taxonomy, ...english, ...dashboard, ...accessibility, ...cvReportInterface, ...mentor, ...publicState, ...publicJobV4,
  "Nom de famille": "Last name",
  "Test RIASEC : trouvez les métiers qui sont faits pour vous | Rebond": "RIASEC test: find the careers that are right for you | Rebond",
  "Test OCEAN pour comprendre comment vous fonctionnez au travail | Rebond": "OCEAN test to understand how you work | Rebond",
  "Passez gratuitement le test de personnalité OCEAN (Big Five). En 44 affirmations, découvrez vos 5 traits, vos 2 traits dominants et les métiers où vous serez à l'aise.": "Take the free OCEAN (Big Five) personality test. In 44 statements, discover your 5 traits, your 2 dominant traits and the careers where you will feel at ease.",
  "Test OCEAN (Big Five) gratuit Rebond": "Free Rebond OCEAN (Big Five) test",
  // OCEAN FAQ structured data, translated from the shared marketing copy.
  ...Object.fromEntries(OCEAN_MARKETING.fr.faqs.flatMap((pair, i) => pair.map((text, j) => [text, OCEAN_MARKETING.en.faqs[i][j]]))),
  "Découvrir {{feature}} dans Rebond": "Explore {{feature}} in Rebond",
  "{{count}} étoiles sur 5": "{{count}} stars out of 5",
  "Avis Google {{number}}": "Google review {{number}}",
  "Avis récemment synchronisés : {{count}}": "Recently synced reviews: {{count}}",
  "Étape {{number}}": "Step {{number}}",
  "Format non pris en charge. Utilisez {{formats}}.": "Unsupported format. Use {{formats}}.",
  "Sélectionnez votre profil : {{count}}": "Select your profile: {{count}}",
  "Analyser le profil de {{name}}": "Analyse {{name}}'s profile",
  "Afficher : {{label}}": "Show: {{label}}",
  "{{total}} € pour 6 mois · ou {{price}} € par mois": "€{{total}} for 6 months · or €{{price}} per month",
  "/mois": "/month",
  "Analyse de {{count}}+ offres en temps réel": "Analysing {{count}}+ jobs in real time",
  " · statistiques calculées le {{date}}{{pending}}": " · statistics calculated on {{date}}{{pending}}",
  "Recherches gratuites restantes : {{count}}": "Free searches remaining: {{count}}",
  "Offres correspondantes : {{count}}": "Matching jobs: {{count}}",
  "sur {{count}}+ offres analysées": "out of {{count}}+ jobs analysed",
  "Vous avez utilisé vos {{count}} recherches gratuites. Créez votre compte Rebond pour accéder à des fonctionnalités exclusives :": "You have used your {{count}} free searches. Create your Rebond account to access exclusive features:",
  "Explorez {{jobs}} métiers et {{cities}} villes en France. Trouvez votre prochaine opportunité professionnelle avec Rebond — CDI, CDD, télétravail.": "Explore {{jobs}} occupations and {{cities}} cities in France. Find your next career opportunity with Rebond — permanent, fixed-term and remote jobs.",
  "{{count}} métiers indexés dans de nombreuses villes françaises, avec des offres actualisées chaque jour.": "{{count}} occupations across French cities, with jobs updated daily.",
  "Développeur à {{city}}": "Developer in {{city}}",
  "Articles de {{author}}": "Articles by {{author}}",
  "{{author}} — Auteur sur Rebond": "{{author}} — Rebond author",
  "Reprendre": "Resume",
  "candidatures": "applications",
  "entretien": "interview",
  "fr": "en",
  "fr-FR": "en-GB",
  "TARIFS": "PRICING",
  "Je décris le job de mes rêves\u00a0!": "I describe my dream job!",
  "Durée de lecture : {{count}} min": "Reading time: {{count}} min",
  "Cet article n’est pas disponible dans cette langue.": "This article is not available in this language.",
  "Les articles en anglais ne sont pas encore disponibles.": "English articles are not available yet.",
  "Biographie affichée dans sa langue d’origine.": "Biography shown in its original language.",
  "Plan du site": "Sitemap",
  "Presse": "Press",
  "Impossible de charger les articles pour le moment.": "Articles could not be loaded right now.",
  "Tous les métiers": "All occupations",
  "Voir toutes les offres": "View all jobs",
  "Rechercher une autre ville": "Search another city",
  "S'inscrire gratuitement": "Sign up for free",
  "votre.email@exemple.com": "your.email@example.com",
  "Activer/désactiver {{label}}": "Enable/disable {{label}}",
  "Analyse du profil : {{progress}}%": "Profile analysis: {{progress}}%",
  "Analyse du CV : {{progress}}%": "CV analysis: {{progress}}%",
  "Analyse du profil de {{name}} en cours": "Analysing {{name}}'s profile",
  "Le poste": "The role",
  "Le profil": "Your profile",
  "Offre d'emploi | Rebond": "Job opportunity | Rebond",
  "Durée : {{count}} mois": "Duration: {{count}} months",
  "{{hours}} h/semaine": "{{hours}} hours/week",
  "Date limite : {{date}}": "Deadline: {{date}}",
  "Temps plein": "Full-time",
  "Temps partiel": "Part-time",
  "Connectez-vous à votre compte Rebond": "Log in to your Rebond account",
  "Connectez-vous à votre compte Rebond.": "Log in to your Rebond account.",
  "Télétravail": "Remote work",
  "Comptable Paris": "Accountant Paris",
  "Commercial Paris": "Sales Representative Paris",
  "Responsable Commercial Bordeaux": "Sales Manager Bordeaux",
  "Technico-Commercial Toulouse": "Technical Sales Representative Toulouse",
  "Gestionnaire de Paie Lyon": "Payroll Administrator Lyon",
  "Auditeur Paris": "Auditor Paris",
  "Juriste Paris": "Legal Adviser Paris",
  "Responsable RH Paris": "HR Manager Paris",
  "Chef de Projet Digital Paris": "Digital Project Manager Paris",
  "Chef de Chantier Paris": "Site Supervisor Paris",
  "Conducteur de Travaux Paris": "Construction Manager Paris",
  "Technicien de Maintenance Lyon": "Maintenance Technician Lyon",
  "Infirmier Paris": "Nurse Paris",
  "Aide-Soignant Lyon": "Healthcare Assistant Lyon",
  "Pharmacien Marseille": "Pharmacist Marseille",
  "Psychologue Paris": "Psychologist Paris",
  "Commerce & Vente": "Sales & Commerce",
  "Finance & Gestion": "Finance & Management",
  "RH & Marketing": "HR & Marketing",
  "Mensuel": "Monthly",
  "6 mois": "6 months",
  "2 mois offerts": "2 months free",
};

export function publicInterfaceText(source: string, language: string): string {
  return language.toLowerCase().startsWith("en") ? publicInterfaceEnglish[source] ?? source : source;
}

/** Only for code-owned static SEO schemas, never user/CMS schema values. */
export function publicInterfaceSchema<T>(schema: T, language: string): T {
  if (!language.startsWith("en")) return schema;
  const visit = (value: unknown): unknown => {
    if (typeof value === "string") return publicInterfaceText(value, language);
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === "object") return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, key === "inLanguage" ? "en" : visit(item)]),
    );
    return value;
  };
  return visit(schema) as T;
}
