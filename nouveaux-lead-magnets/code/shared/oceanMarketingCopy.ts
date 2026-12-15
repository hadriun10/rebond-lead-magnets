/** Public OCEAN copy validated in the mock-up (French word for word), with faithful English translations.
 * Shared with the crawler renderer; never used as personal report data. */
export const OCEAN_MARKETING = {
  fr: {
    eyebrow: "Test OCEAN (Big Five)",
    title: "Test OCEAN pour comprendre comment vous fonctionnez au travail",
    subtitle: "Le test de personnalité de référence en entreprise. Vos traits dominants et les métiers où vous vous sentirez à l'aise.",
    gainsTitle: "Ce que vous saurez dans 10 minutes",
    gains: [
      "Votre profil sur les 5 traits OCEAN, et ce qu'il dit de votre façon de travailler",
      "Des pistes de métiers adaptées à votre profil, avec les offres qui recrutent sur Rebond",
      "Les environnements où vous serez à l'aise, et ceux à éviter",
      "Vos points forts et les mots-clés à mettre dans votre CV",
      "Ce qui vous épuise au travail, pour ne plus vous tromper de poste",
    ],
    typesTitle: "Les 5 traits OCEAN. Lequel domine chez vous ?",
    traits: {
      openness: "Curiosité intellectuelle, créativité et goût pour les idées nouvelles",
      conscientiousness: "Organisation, fiabilité et discipline personnelle dans le travail",
      extraversion: "Sociabilité, énergie et goût pour la stimulation extérieure",
      agreeableness: "Coopération, empathie et attention portée aux autres",
      neuroticism: "Calme, résilience et bonne gestion du stress",
    },
    faqTitle: "Questions fréquentes sur le test OCEAN",
    faqs: [
      ["Qu'est-ce que le test OCEAN ?", "C'est le test de personnalité le plus utilisé en psychologie du travail. Il mesure votre profil sur cinq grands traits, de l'ouverture à la stabilité émotionnelle, en passant par la conscience, l'extraversion et l'agréabilité. Vos deux traits les plus marqués forment votre profil."],
      ["Combien de temps dure le test ?", "Une dizaine de minutes. 44 affirmations, une par écran, auxquelles vous répondez de « pas du tout d'accord » à « tout à fait d'accord ». Il n'y a pas de bonne ou de mauvaise réponse."],
      ["Le test OCEAN est-il gratuit ?", "Oui. Votre profil et sa lecture s'affichent dès la dernière réponse. Un compte Rebond gratuit, créé avec LinkedIn ou votre e-mail, débloque vos scores détaillés et les pistes de métiers qui vous correspondent, et garde le résultat dans votre espace."],
      ["À quoi sert mon profil OCEAN dans ma recherche d'emploi ?", "Il vous aide à cibler les postes où vous resterez motivé sur la durée, et à expliquer vos choix en entretien. Un profil « curieuse et rigoureuse », par exemple, oriente vers des métiers qui demandent d'explorer de nouvelles idées tout en livrant un travail fiable."],
      ["Ma personnalité peut-elle changer ?", "Elle reste assez stable à l'âge adulte, mais l'expérience la fait évoluer. Repasser le test après une reconversion ou quelques années dans un poste est utile."],
    ],
  },
  en: {
    eyebrow: "OCEAN test (Big Five)",
    title: "OCEAN test to understand how you work",
    subtitle: "The reference personality test in the workplace. Your dominant traits and the careers where you will feel at ease.",
    gainsTitle: "What you will know in 10 minutes",
    gains: [
      "Your profile across the 5 OCEAN traits, and what it says about how you work",
      "Career ideas suited to your profile, with vacancies recruiting on Rebond",
      "The environments where you will feel at ease, and those to avoid",
      "Your strengths and the keywords to include in your CV",
      "What drains you at work, so you can stop choosing the wrong roles",
    ],
    typesTitle: "The 5 OCEAN traits. Which one leads for you?",
    traits: {
      openness: "Intellectual curiosity, creativity and a taste for new ideas",
      conscientiousness: "Organisation, reliability and personal discipline at work",
      extraversion: "Sociability, energy and a taste for outside stimulation",
      agreeableness: "Cooperation, empathy and attention to others",
      neuroticism: "Calm, resilience and good stress management",
    },
    faqTitle: "Frequently asked questions about the OCEAN test",
    faqs: [
      ["What is the OCEAN test?", "It is the most widely used personality test in work psychology. It measures your profile across five broad traits, from openness to emotional stability, via conscientiousness, extraversion and agreeableness. Your two strongest traits form your profile."],
      ["How long does the test take?", "About ten minutes. 44 statements, one per screen, which you rate from “strongly disagree” to “strongly agree”. There are no right or wrong answers."],
      ["Is the OCEAN test free?", "Yes. Your profile and its interpretation appear after your last answer. A free Rebond account, created with LinkedIn or your email, unlocks your detailed scores and matching career ideas, and keeps the result in your space."],
      ["How does my OCEAN profile help my job search?", "It helps you target roles where you will stay motivated over time, and explain your choices in interviews. A “curious and rigorous” profile, for example, points towards careers that call for exploring new ideas while delivering reliable work."],
      ["Can my personality change?", "It is fairly stable in adulthood, but experience shapes it. Taking the test again after a career change or a few years in a role is useful."],
    ],
  },
} as const;
