import type { OceanDimension, OceanPairKey } from "@shared/ocean";

export type OceanReading = {
  drive: string;
  activities: string;
  strengths: string[];
  seen: string;
  drains: string;
  cvKeywords: string[];
  /** Shown when the trait is one of the two dominant ones. */
  thrive: string;
  /** Shown when the trait is one of the two weakest ones. */
  struggle: string;
  /** What a role must put at its heart when this trait clearly leads. */
  core: string;
};

/** Editorial copy validated in the OCEAN mock-up (Ouverture and Conscience word for word), with a full English translation. */
export const OCEAN_READINGS: Record<OceanDimension, { fr: OceanReading; en: OceanReading }> = {
  openness: {
    fr: {
      drive: "Vous avancez en explorant de nouvelles idées et en sortant des sentiers battus.",
      activities: "Vous aimez apprendre des sujets inédits, imaginer des solutions originales et remettre en question les façons de faire habituelles.",
      strengths: ["Curiosité et appétit pour l'apprentissage", "Créativité et sens de l'innovation", "Capacité à envisager plusieurs angles"],
      seen: "Les autres vous voient comme quelqu'un d'ouvert et de stimulant, parfois imprévisible.",
      drains: "Les tâches répétitives et les environnements figés finissent par vous lasser.",
      cvKeywords: ["créativité", "innovation", "curiosité", "adaptabilité"],
      thrive: "Les environnements qui autorisent l'expérimentation et l'apprentissage continu vous conviennent.",
      struggle: "Les postes où tout change sans cesse et où l'on attend de vous des idées neuves chaque semaine risquent de vous fatiguer.",
      core: "la curiosité intellectuelle",
    },
    en: {
      drive: "You move forward by exploring new ideas and stepping off the beaten track.",
      activities: "You enjoy learning about new subjects, imagining original solutions and questioning the usual ways of doing things.",
      strengths: ["Curiosity and an appetite for learning", "Creativity and a sense of innovation", "Seeing a problem from several angles"],
      seen: "Others see you as open-minded and stimulating, sometimes unpredictable.",
      drains: "Repetitive tasks and rigid environments end up boring you.",
      cvKeywords: ["creativity", "innovation", "curiosity", "adaptability"],
      thrive: "Environments that allow experimentation and continuous learning suit you.",
      struggle: "Roles where everything keeps changing and fresh ideas are expected every week may tire you.",
      core: "intellectual curiosity",
    },
  },
  conscientiousness: {
    fr: {
      drive: "Vous avancez en organisant votre travail et en tenant vos engagements.",
      activities: "Vous aimez planifier, suivre vos objectifs jusqu'au bout et livrer un travail soigné.",
      strengths: ["Fiabilité et sens du détail", "Organisation et respect des délais", "Persévérance sur la durée"],
      seen: "Les autres vous voient comme quelqu'un de sérieux et de fiable, sur qui on peut compter.",
      drains: "Le flou, l'improvisation permanente et les changements de dernière minute vous coûtent de l'énergie.",
      cvKeywords: ["rigueur", "organisation", "fiabilité", "sens du détail"],
      thrive: "Les postes qui laissent de la place à l'organisation et au suivi dans la durée vous conviennent.",
      struggle: "Les postes faits de procédures strictes, de contrôles et de délais serrés risquent de vous peser.",
      core: "l'organisation",
    },
    en: {
      drive: "You move forward by organising your work and keeping your commitments.",
      activities: "You enjoy planning, following your goals through to the end and delivering careful work.",
      strengths: ["Reliability and attention to detail", "Organisation and meeting deadlines", "Perseverance over time"],
      seen: "Others see you as serious and reliable, someone they can count on.",
      drains: "Vagueness, constant improvisation and last-minute changes cost you energy.",
      cvKeywords: ["rigour", "organisation", "reliability", "attention to detail"],
      thrive: "Roles that leave room for organisation and long-term follow-up suit you.",
      struggle: "Roles built on strict procedures, checks and tight deadlines may weigh on you.",
      core: "organisation",
    },
  },
  extraversion: {
    fr: {
      drive: "Vous avancez au contact des autres, en prenant la parole et en entraînant votre entourage.",
      activities: "Vous aimez rencontrer du monde, animer une réunion, convaincre et faire bouger les choses en équipe.",
      strengths: ["Aisance relationnelle et à l'oral", "Énergie communicative", "Goût de l'initiative"],
      seen: "Les autres vous voient comme quelqu'un de chaleureux et d'énergique, qui met de l'ambiance.",
      drains: "Les longues journées seul devant un écran et les postes sans contact vous éteignent peu à peu.",
      cvKeywords: ["communication", "aisance relationnelle", "travail en équipe", "prise de parole"],
      thrive: "Les postes au contact des clients, des équipes ou du public, où l'on échange toute la journée, vous conviennent.",
      struggle: "Les postes qui exigent une exposition sociale permanente peuvent vous coûter plus cher qu'à d'autres.",
      core: "le contact humain",
    },
    en: {
      drive: "You move forward through contact with others, speaking up and bringing people along.",
      activities: "You enjoy meeting people, leading a meeting, persuading others and making things happen as a team.",
      strengths: ["Ease with people and public speaking", "Infectious energy", "A taste for initiative"],
      seen: "Others see you as warm and energetic, someone who lifts the atmosphere.",
      drains: "Long days alone at a screen and roles without contact gradually dim your energy.",
      cvKeywords: ["communication", "interpersonal skills", "teamwork", "public speaking"],
      thrive: "Roles in contact with customers, teams or the public, with conversations all day long, suit you.",
      struggle: "Roles that demand constant social exposure may cost you more than they cost others.",
      core: "human contact",
    },
  },
  agreeableness: {
    fr: {
      drive: "Vous avancez en coopérant, en écoutant et en cherchant ce qui fait du bien au collectif.",
      activities: "Vous aimez aider, rendre service, apaiser les tensions et travailler main dans la main avec les autres.",
      strengths: ["Écoute et empathie", "Sens de la coopération", "Talent pour désamorcer les conflits"],
      seen: "Les autres vous voient comme quelqu'un de bienveillant et d'accessible, à qui l'on se confie volontiers.",
      drains: "La compétition permanente, les rapports de force et les ambiances tendues vous usent.",
      cvKeywords: ["écoute active", "esprit d'équipe", "médiation", "sens du service"],
      thrive: "Les équipes soudées, où l'entraide compte plus que la compétition, vous conviennent.",
      struggle: "Les postes où il faut sans cesse arrondir les angles et faire passer le collectif avant vos idées risquent de vous frustrer.",
      core: "la coopération",
    },
    en: {
      drive: "You move forward by cooperating, listening and looking for what benefits the group.",
      activities: "You enjoy helping, being of service, easing tensions and working hand in hand with others.",
      strengths: ["Listening and empathy", "A cooperative mindset", "A talent for defusing conflict"],
      seen: "Others see you as kind and approachable, someone people readily confide in.",
      drains: "Constant competition, power struggles and tense atmospheres wear you down.",
      cvKeywords: ["active listening", "team spirit", "mediation", "customer focus"],
      thrive: "Close-knit teams, where mutual support matters more than competition, suit you.",
      struggle: "Roles where you constantly have to smooth things over and put the group before your own ideas may frustrate you.",
      core: "cooperation",
    },
  },
  neuroticism: {
    fr: {
      drive: "Vous avancez avec calme, en gardant la tête froide quand la pression monte.",
      activities: "Vous aimez gérer les imprévus, prendre du recul dans les moments tendus et rassurer votre entourage.",
      strengths: ["Calme sous la pression", "Recul face aux critiques", "Capacité à rebondir après un échec"],
      seen: "Les autres vous voient comme quelqu'un de posé et de rassurant, difficile à déstabiliser.",
      drains: "Les ambiances où l'on dramatise chaque difficulté et où l'urgence devient la norme vous fatiguent.",
      cvKeywords: ["gestion du stress", "sang-froid", "résilience", "prise de recul"],
      thrive: "Les postes exposés aux urgences, aux imprévus ou aux situations délicates vous conviennent. Vous y gardez votre calme.",
      struggle: "Les périodes de forte pression continue demandent une vigilance particulière de votre part.",
      core: "le sang-froid",
    },
    en: {
      drive: "You move forward calmly, keeping a cool head when the pressure rises.",
      activities: "You enjoy handling the unexpected, stepping back in tense moments and reassuring the people around you.",
      strengths: ["Calm under pressure", "Perspective in the face of criticism", "Bouncing back after a setback"],
      seen: "Others see you as composed and reassuring, hard to unsettle.",
      drains: "Workplaces that dramatise every difficulty and make urgency the norm tire you out.",
      cvKeywords: ["stress management", "composure", "resilience", "perspective"],
      thrive: "Roles exposed to emergencies, the unexpected or delicate situations suit you. You keep your calm there.",
      struggle: "Periods of sustained high pressure call for particular care on your part.",
      core: "composure",
    },
  },
};

/** How the two dominant traits work together, for « Ce que dit votre profil ». */
export const OCEAN_PAIR_READINGS: Record<OceanPairKey, { fr: { title: string; text: string }; en: { title: string; text: string } }> = {
  "openness+conscientiousness": {
    fr: { title: "Deux traits qui se combinent bien", text: "L'ouverture et la conscience se combinent bien. Vous explorez de nouvelles idées tout en les menant à bien, ce qui est plus rare qu'il n'y paraît." },
    en: { title: "Two traits that combine well", text: "Openness and conscientiousness combine well. You explore new ideas and see them through, which is rarer than it seems." },
  },
  "openness+extraversion": {
    fr: { title: "Deux traits qui se renforcent", text: "L'ouverture et l'extraversion se renforcent. Vous trouvez des idées et vous savez les défendre devant les autres, ce qui les fait avancer plus vite." },
    en: { title: "Two traits that reinforce each other", text: "Openness and extraversion reinforce each other. You come up with ideas and know how to champion them, which moves them forward faster." },
  },
  "openness+agreeableness": {
    fr: { title: "Deux traits qui se complètent", text: "L'ouverture et l'agréabilité se complètent. Vous cherchez des idées nouvelles et vous les mettez au service des personnes qui vous entourent." },
    en: { title: "Two complementary traits", text: "Openness and agreeableness complement each other. You look for new ideas and put them to work for the people around you." },
  },
  "openness+neuroticism": {
    fr: { title: "Deux traits qui se renforcent", text: "L'ouverture et la stabilité émotionnelle se renforcent. Vous aimez la nouveauté et vous gardez votre calme quand elle bouscule vos repères." },
    en: { title: "Two traits that reinforce each other", text: "Openness and emotional stability reinforce each other. You like novelty and stay calm when it shakes up your bearings." },
  },
  "conscientiousness+extraversion": {
    fr: { title: "Deux traits qui se renforcent", text: "La conscience et l'extraversion se renforcent. Vous savez organiser le travail et mobiliser les autres, deux qualités recherchées pour piloter une équipe." },
    en: { title: "Two traits that reinforce each other", text: "Conscientiousness and extraversion reinforce each other. You can organise work and mobilise people, two qualities sought after to lead a team." },
  },
  "conscientiousness+agreeableness": {
    fr: { title: "Deux traits qui se complètent", text: "La conscience et l'agréabilité se complètent. Vous tenez vos engagements avec égard pour les autres, ce qui inspire confiance." },
    en: { title: "Two complementary traits", text: "Conscientiousness and agreeableness complement each other. You keep your commitments with consideration for others, which inspires trust." },
  },
  "conscientiousness+neuroticism": {
    fr: { title: "Deux traits qui se renforcent", text: "La conscience et la stabilité émotionnelle se renforcent. Vous gardez votre méthode dans l'urgence, une qualité précieuse quand tout s'accélère." },
    en: { title: "Two traits that reinforce each other", text: "Conscientiousness and emotional stability reinforce each other. You keep your method in an emergency, a valuable quality when everything speeds up." },
  },
  "extraversion+agreeableness": {
    fr: { title: "Deux traits qui se renforcent", text: "L'extraversion et l'agréabilité se renforcent. Vous allez vers les autres et vous savez les mettre à l'aise, un atout dans tous les métiers de la relation." },
    en: { title: "Two traits that reinforce each other", text: "Extraversion and agreeableness reinforce each other. You reach out to people and put them at ease, an asset in every people-facing role." },
  },
  "extraversion+neuroticism": {
    fr: { title: "Deux traits qui se renforcent", text: "L'extraversion et la stabilité émotionnelle se renforcent. Vous aimez prendre la lumière et vous gardez votre calme face aux objections, ce qui rassure ceux qui vous écoutent." },
    en: { title: "Two traits that reinforce each other", text: "Extraversion and emotional stability reinforce each other. You enjoy the spotlight and stay calm when challenged, which reassures your audience." },
  },
  "agreeableness+neuroticism": {
    fr: { title: "Deux traits qui se complètent", text: "L'agréabilité et la stabilité émotionnelle se complètent. Vous écoutez les autres et vous gardez votre calme quand l'émotion monte, ce qui fait de vous une présence rassurante." },
    en: { title: "Two complementary traits", text: "Agreeableness and emotional stability complement each other. You listen to others and stay calm when emotions run high, which makes you a reassuring presence." },
  },
};

/** Masterclasses linked from the journey (relative app links). */
export const OCEAN_MASTERCLASSES = {
  duringTest: { href: "/app/learn/decouvrir-mon-ikigai/qualities/intro-qualities", fr: "Mes qualités personnelles dominantes au travail", en: "My dominant personal qualities at work" },
  locked: { href: "/app/learn/decouvrir-mon-ikigai/remarkable/intro-value", fr: "Savoir se valoriser", en: "Knowing how to showcase yourself" },
  pitch: { href: "/app/learn/entretien/presentez-vous/repondre-a-la-question-presentez-vous", fr: "Répondre à la question « présentez-vous »", en: "Answering “tell me about yourself”" },
  skills: { href: `/app/learn/entretien/${encodeURIComponent("valeur-compétences-entretien")}/intro-show-skills`, fr: "Savoir montrer ses compétences en entretien", en: "Showing your skills in an interview" },
} as const;
