import {
  dominantTraits, isFlatProfile, OCEAN_ORDER, OCEAN_REPORT_VERSION, OCEAN_VERSION,
  oceanLetters, oceanPairKey, readOceanScores,
  type OceanDimension, type OceanLocale, type OceanPairKey, type OceanReport, type OceanScores,
} from "../../shared/ocean";

type Localized<T> = { fr: T; en: T };

// Deterministic editorial reading, like RIASEC: not a claim of aptitude or a diagnosis.
const TRAITS: Record<OceanDimension, Localized<{ keywords: string[]; advice: string }>> = {
  openness: {
    fr: { keywords: ["créativité", "innovation", "curiosité", "adaptabilité"], advice: "Dans vos candidatures, racontez une idée nouvelle que vous avez proposée et ce qu'elle a changé." },
    en: { keywords: ["creativity", "innovation", "curiosity", "adaptability"], advice: "In your applications, describe a new idea you proposed and what it changed." },
  },
  conscientiousness: {
    fr: { keywords: ["rigueur", "organisation", "fiabilité", "sens du détail"], advice: "Montrez votre fiabilité avec des exemples concrets, comme des délais tenus ou des erreurs évitées." },
    en: { keywords: ["rigour", "organisation", "reliability", "attention to detail"], advice: "Show your reliability with concrete examples, such as deadlines met or errors prevented." },
  },
  extraversion: {
    fr: { keywords: ["communication", "aisance relationnelle", "travail en équipe", "prise de parole"], advice: "Préparez vos entretiens comme des échanges. Votre aisance à l'oral est un atout à montrer." },
    en: { keywords: ["communication", "interpersonal skills", "teamwork", "public speaking"], advice: "Treat your interviews as conversations. Your ease when speaking is an asset worth showing." },
  },
  agreeableness: {
    fr: { keywords: ["écoute active", "esprit d'équipe", "médiation", "sens du service"], advice: "Citez une situation où vous avez fait travailler des personnes ensemble, et le résultat obtenu." },
    en: { keywords: ["active listening", "team spirit", "mediation", "customer focus"], advice: "Describe a time you got people working together, and the result." },
  },
  neuroticism: {
    fr: { keywords: ["gestion du stress", "sang-froid", "résilience", "prise de recul"], advice: "Racontez une situation tendue que vous avez gérée avec calme, et ce que vous en avez tiré." },
    en: { keywords: ["stress management", "composure", "resilience", "perspective"], advice: "Describe a tense situation you handled calmly, and what you learned from it." },
  },
};

type PairCopy = { summary: string; jobs: Array<[string, string]>; environment: string; keywords: [string, string] };
const PAIRS: Record<OceanPairKey, Localized<PairCopy>> = {
  "openness+conscientiousness": {
    fr: {
      summary: "Vous avancez en explorant de nouvelles idées tout en les menant à bien avec rigueur. Ce mélange est plus rare qu'il n'y paraît.",
      jobs: [
        ["Chef·fe de projet innovation", "Vous explorez de nouvelles pistes tout en structurant leur mise en œuvre."],
        ["Consultant·e en stratégie", "Vous analysez des problèmes complexes et livrez des recommandations construites."],
        ["Chargé·e de recherche et développement", "Vous testez des hypothèses nouvelles dans un cadre rigoureux et documenté."],
        ["Responsable qualité et amélioration continue", "Vous repérez ce qui peut être amélioré et mettez en place des processus durables."],
      ],
      environment: "Les équipes qui documentent leurs décisions vous mettent particulièrement à l'aise.",
      keywords: ["sens de l'analyse", "autonomie"],
    },
    en: {
      summary: "You move forward by exploring new ideas and seeing them through with rigour. This mix is rarer than it seems.",
      jobs: [
        ["Innovation project manager", "You explore new avenues while structuring how they are delivered."],
        ["Strategy consultant", "You analyse complex problems and deliver well-built recommendations."],
        ["R&D officer", "You test new hypotheses within a rigorous, documented framework."],
        ["Quality and continuous improvement manager", "You spot what can be improved and put lasting processes in place."],
      ],
      environment: "Teams that document their decisions make you feel particularly at ease.",
      keywords: ["analytical thinking", "autonomy"],
    },
  },
  "openness+extraversion": {
    fr: {
      summary: "Vous avancez en lançant des idées neuves et en embarquant les autres avec vous. Votre énergie donne envie de vous suivre.",
      jobs: [
        ["Responsable marketing", "Vous imaginez des campagnes et vous les portez auprès des équipes et des partenaires."],
        ["Chargé·e de communication", "Vous trouvez l'angle qui accroche et vous le défendez à l'oral comme à l'écrit."],
        ["Formateur·rice", "Vous rendez vivants des sujets nouveaux devant un groupe."],
        ["Business developer", "Vous repérez de nouveaux marchés et vous allez à la rencontre des clients."],
      ],
      environment: "Les structures jeunes, où l'on teste vite et où chacun peut proposer, vous donnent de l'élan.",
      keywords: ["force de proposition", "aisance à l'oral"],
    },
    en: {
      summary: "You move forward by launching fresh ideas and bringing others along. Your energy makes people want to follow you.",
      jobs: [
        ["Marketing manager", "You imagine campaigns and champion them with teams and partners."],
        ["Communications officer", "You find the angle that grabs attention and defend it in speech and in writing."],
        ["Trainer", "You bring new subjects to life in front of a group."],
        ["Business developer", "You spot new markets and go out to meet customers."],
      ],
      environment: "Young organisations, where ideas are tested quickly and everyone can make proposals, give you momentum.",
      keywords: ["proactive ideas", "public speaking"],
    },
  },
  "openness+agreeableness": {
    fr: {
      summary: "Vous avancez en imaginant des solutions qui tiennent compte des personnes. Vos idées servent d'abord les autres.",
      jobs: [
        ["UX designer", "Vous imaginez des solutions en partant des besoins réels des utilisateurs."],
        ["Conseiller·ère en évolution professionnelle", "Vous ouvrez des pistes nouvelles à chaque personne que vous accompagnez."],
        ["Chargé·e de projets RSE", "Vous inventez des actions utiles et vous les construisez avec les équipes."],
        ["Éducateur·rice spécialisé·e", "Vous adaptez votre approche à chaque personne pour l'aider à avancer."],
      ],
      environment: "Les organisations qui écoutent leurs équipes avant de décider vous donnent envie de vous investir.",
      keywords: ["sens de l'utilisateur", "bienveillance"],
    },
    en: {
      summary: "You move forward by imagining solutions that take people into account. Your ideas serve others first.",
      jobs: [
        ["UX designer", "You design solutions starting from users' real needs."],
        ["Career development adviser", "You open up new avenues for each person you support."],
        ["CSR project officer", "You invent useful initiatives and build them with the teams."],
        ["Specialist support worker", "You adapt your approach to each person to help them move forward."],
      ],
      environment: "Organisations that listen to their teams before deciding make you want to get involved.",
      keywords: ["user focus", "kindness"],
    },
  },
  "openness+neuroticism": {
    fr: {
      summary: "Vous avancez en explorant de nouvelles idées sans vous laisser déstabiliser par l'inconnu. Le changement vous stimule plus qu'il ne vous inquiète.",
      jobs: [
        ["Chef·fe de projet transformation", "Vous conduisez le changement et vous rassurez les équipes qui le vivent."],
        ["Consultant·e en conduite du changement", "Vous proposez de nouvelles façons de travailler et vous tenez bon face aux résistances."],
        ["Entrepreneur·e", "Vous testez des idées neuves et vous encaissez les échecs sans perdre le cap."],
        ["Journaliste", "Vous découvrez sans cesse de nouveaux sujets et vous gardez la tête froide dans l'urgence."],
      ],
      environment: "Les contextes en mouvement, où les règles s'écrivent en marchant, vous conviennent mieux qu'à beaucoup d'autres.",
      keywords: ["conduite du changement", "prise d'initiative"],
    },
    en: {
      summary: "You move forward by exploring new ideas without being unsettled by the unknown. Change stimulates you more than it worries you.",
      jobs: [
        ["Transformation project manager", "You lead change and reassure the teams living through it."],
        ["Change management consultant", "You propose new ways of working and hold firm in the face of resistance."],
        ["Entrepreneur", "You test fresh ideas and absorb setbacks without losing your direction."],
        ["Journalist", "You keep discovering new subjects and keep a cool head under deadline pressure."],
      ],
      environment: "Fast-moving settings, where the rules are written along the way, suit you better than most.",
      keywords: ["change management", "initiative"],
    },
  },
  "conscientiousness+extraversion": {
    fr: {
      summary: "Vous avancez en fixant un cap clair et en entraînant les autres pour l'atteindre. On peut compter sur vous pour faire avancer un projet.",
      jobs: [
        ["Manager d'équipe", "Vous fixez des objectifs clairs et vous motivez chacun pour les atteindre."],
        ["Chef·fe de projet", "Vous tenez le planning et vous faites le lien entre tous les acteurs."],
        ["Responsable commercial·e", "Vous suivez vos clients avec méthode et vous aimez conclure."],
        ["Responsable événementiel", "Vous organisez chaque détail et vous gérez les intervenants le jour J."],
      ],
      environment: "Les équipes qui ont des objectifs clairs et des rendez-vous réguliers vous permettent de donner le meilleur.",
      keywords: ["pilotage de projet", "leadership"],
    },
    en: {
      summary: "You move forward by setting a clear course and bringing others along to reach it. People can count on you to move a project forward.",
      jobs: [
        ["Team manager", "You set clear goals and motivate everyone to reach them."],
        ["Project manager", "You keep the schedule on track and connect everyone involved."],
        ["Sales manager", "You follow up customers methodically and enjoy closing deals."],
        ["Events manager", "You organise every detail and manage the speakers on the day."],
      ],
      environment: "Teams with clear goals and regular check-ins let you give your best.",
      keywords: ["project leadership", "leadership"],
    },
  },
  "conscientiousness+agreeableness": {
    fr: {
      summary: "Vous avancez avec méthode et en prenant soin des autres. Vous êtes la personne fiable sur qui l'équipe s'appuie.",
      jobs: [
        ["Responsable qualité", "Vous faites respecter les règles avec tact, en expliquant plutôt qu'en imposant."],
        ["Chargé·e de ressources humaines", "Vous gérez les dossiers avec rigueur et vous restez à l'écoute des salariés."],
        ["Infirmier·ère", "Vous suivez les protocoles avec soin et vous prenez le temps pour chaque patient."],
        ["Assistant·e de direction", "Vous organisez le quotidien de l'équipe et vous facilitez la vie de chacun."],
      ],
      environment: "Les organisations stables, où l'on se fait confiance et où chacun tient parole, vous mettent à l'aise.",
      keywords: ["discrétion", "relation de confiance"],
    },
    en: {
      summary: "You move forward methodically while taking care of others. You are the reliable person the team leans on.",
      jobs: [
        ["Quality manager", "You enforce the rules tactfully, explaining rather than imposing."],
        ["HR officer", "You handle files rigorously and stay attentive to employees."],
        ["Nurse", "You follow protocols carefully and take time for each patient."],
        ["Executive assistant", "You organise the team's daily work and make everyone's life easier."],
      ],
      environment: "Stable organisations, where people trust each other and keep their word, put you at ease.",
      keywords: ["discretion", "trusted relationships"],
    },
  },
  "conscientiousness+neuroticism": {
    fr: {
      summary: "Vous avancez avec méthode et sang-froid, même quand la pression monte. Les situations sensibles ne vous font pas perdre vos moyens.",
      jobs: [
        ["Contrôleur·se de gestion", "Vous fiabilisez les chiffres et vous gardez la tête froide lors des clôtures."],
        ["Responsable logistique", "Vous planifiez les flux et vous gérez les imprévus sans paniquer."],
        ["Responsable sécurité", "Vous appliquez les procédures à la lettre, même en situation de crise."],
        ["Chef·fe de chantier", "Vous tenez les délais et vous réglez les problèmes du terrain avec calme."],
      ],
      environment: "Les postes à responsabilités, où il faut décider sous pression avec des règles claires, vous conviennent.",
      keywords: ["gestion des priorités", "gestion de crise"],
    },
    en: {
      summary: "You move forward with method and composure, even when the pressure rises. Sensitive situations do not throw you off balance.",
      jobs: [
        ["Management controller", "You make the figures reliable and keep a cool head at closing time."],
        ["Logistics manager", "You plan the flows and handle the unexpected without panicking."],
        ["Health and safety manager", "You apply procedures to the letter, even in a crisis."],
        ["Site manager", "You meet deadlines and calmly solve problems on the ground."],
      ],
      environment: "Positions of responsibility, where decisions are made under pressure with clear rules, suit you.",
      keywords: ["prioritisation", "crisis management"],
    },
  },
  "extraversion+agreeableness": {
    fr: {
      summary: "Vous avancez au contact des autres, avec l'envie sincère de les aider. Les gens se sentent bien à vos côtés.",
      jobs: [
        ["Chargé·e de relation client", "Vous échangez toute la journée et vous trouvez des solutions qui satisfont chacun."],
        ["Animateur·rice de communauté", "Vous fédérez les gens autour d'un projet et vous faites vivre les échanges."],
        ["Recruteur·se", "Vous rencontrez des candidats et vous savez les mettre en confiance."],
        ["Commercial·e terrain", "Vous construisez des relations durables avec vos clients."],
      ],
      environment: "Les équipes chaleureuses, en contact direct avec le public ou les clients, vous donnent de l'énergie.",
      keywords: ["relation client", "sens de l'accueil"],
    },
    en: {
      summary: "You move forward in contact with others, with a genuine wish to help them. People feel good around you.",
      jobs: [
        ["Customer relations officer", "You talk with people all day and find solutions that satisfy everyone."],
        ["Community manager", "You bring people together around a project and keep the conversation alive."],
        ["Recruiter", "You meet candidates and know how to put them at ease."],
        ["Field sales representative", "You build lasting relationships with your customers."],
      ],
      environment: "Warm teams in direct contact with the public or customers give you energy.",
      keywords: ["customer relations", "hospitality"],
    },
  },
  "extraversion+neuroticism": {
    fr: {
      summary: "Vous avancez avec énergie et assurance, sans vous laisser impressionner. Vous aimez être en première ligne.",
      jobs: [
        ["Responsable des ventes", "Vous allez au contact des clients et vous encaissez les refus sans vous décourager."],
        ["Directeur·rice d'agence", "Vous animez une équipe et vous gardez le cap dans les périodes chargées."],
        ["Chargé·e de relations presse", "Vous prenez la parole en public et vous gérez les situations sensibles."],
        ["Négociateur·rice immobilier", "Vous menez les visites et les négociations avec aplomb."],
      ],
      environment: "Les environnements rythmés, avec des objectifs, du public et une part de défi, vous stimulent.",
      keywords: ["négociation", "aisance en public"],
    },
    en: {
      summary: "You move forward with energy and confidence, without being intimidated. You like being on the front line.",
      jobs: [
        ["Sales manager", "You go out to meet customers and take rejection without losing heart."],
        ["Branch manager", "You lead a team and hold your course through busy periods."],
        ["Press officer", "You speak in public and handle sensitive situations."],
        ["Estate agent", "You lead viewings and negotiations with confidence."],
      ],
      environment: "Fast-paced environments, with targets, an audience and a touch of challenge, stimulate you.",
      keywords: ["negotiation", "public presence"],
    },
  },
  "agreeableness+neuroticism": {
    fr: {
      summary: "Vous avancez avec calme et bienveillance, même dans les moments difficiles. Votre présence apaise les tensions.",
      jobs: [
        ["Médiateur·rice", "Vous aidez les parties à s'entendre sans vous laisser emporter par le conflit."],
        ["Conseiller·ère clientèle", "Vous accueillez les réclamations avec calme et vous cherchez une issue juste."],
        ["Aide-soignant·e", "Vous prenez soin des patients et vous gardez votre calme dans les moments délicats."],
        ["Coach professionnel", "Vous accompagnez des personnes dans des transitions difficiles, avec recul."],
      ],
      environment: "Les métiers d'accompagnement, où il faut écouter sans se laisser submerger, vous conviennent.",
      keywords: ["gestion des conflits", "accompagnement"],
    },
    en: {
      summary: "You move forward calmly and kindly, even in difficult moments. Your presence eases tensions.",
      jobs: [
        ["Mediator", "You help parties reach agreement without getting carried away by the conflict."],
        ["Customer adviser", "You handle complaints calmly and look for a fair outcome."],
        ["Care assistant", "You look after patients and keep your calm in delicate moments."],
        ["Career coach", "You support people through difficult transitions, with perspective."],
      ],
      environment: "Support roles, where you must listen without being overwhelmed, suit you.",
      keywords: ["conflict management", "coaching"],
    },
  },
};

export function fallbackOceanReport(scores: OceanScores, locale: OceanLocale = "fr"): OceanReport {
  readOceanScores(scores);
  const code = dominantTraits(scores);
  const flat = isFlatProfile(scores);
  const pair = PAIRS[oceanPairKey(code[0], code[1])][locale];
  return {
    version: OCEAN_REPORT_VERSION, questionnaireVersion: OCEAN_VERSION, locale, scores, code,
    letters: oceanLetters(code), flat,
    summary: `${flat ? locale === "en"
      ? "Your traits are close together. You may feel at ease in very different roles. "
      : "Vos traits sont proches les uns des autres. Vous pouvez vous sentir à l'aise dans des métiers très différents. " : ""}${pair.summary}`,
    jobs: pair.jobs.map(([title, why]) => ({ title, why })),
    environments: [pair.environment],
    advice: code.map(d => TRAITS[d][locale].advice),
    cvKeywords: [...code.flatMap(d => TRAITS[d][locale].keywords), ...pair.keywords],
    aiWritten: false,
  };
}

/** Editorial and deterministic, like RIASEC: never starts a paid request. */
export async function interpretOcean(scores: OceanScores, locale: OceanLocale = "fr"): Promise<OceanReport> {
  const started = performance.now();
  const report = fallbackOceanReport(scores, locale);
  console.info("[OCEAN] Editorial report", JSON.stringify({
    status: "success", durationMs: Math.round(performance.now() - started),
  }));
  return report;
}

/** No raw answers, precise scores, job names or CV keywords in anonymous payloads. */
export function publicOceanPreview(report: OceanReport): OceanReport {
  const reading = fallbackOceanReport(report.scores, report.locale);
  return {
    version: report.version, questionnaireVersion: report.questionnaireVersion,
    locale: report.locale, locked: true,
    scores: Object.fromEntries(OCEAN_ORDER.map(d => [d, Math.round(report.scores[d] / 10) * 10])) as OceanScores,
    code: report.code, letters: report.letters, flat: report.flat,
    // The editorial explanation of each role describes only the already-visible traits.
    summary: reading.summary, jobs: report.jobs.map((_, index) => ({
      title: "", why: reading.jobs[index % reading.jobs.length].why,
    })),
    environments: reading.environments, advice: reading.advice,
    cvKeywords: [], aiWritten: false,
    ...(report.reconstructed ? { reconstructed: true } : {}),
  };
}

