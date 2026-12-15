/**
 * Grille salariale du lead magnet « Quel salaire puis-je prétendre ? ».
 *
 * Unité : k€ brut annuel, CDI, salaire FIXE (hors variable, primes, intéressement).
 * Base : moyenne des régions françaises hors Île-de-France. Le coefficient régional
 * (SALARY_REGIONS) s'applique ensuite.
 *
 * Origine des chiffres (v2, décembre 2026) :
 *  - métiers cadres et tertiaires : Apec, « Les rémunérations des cadres dans 111 familles
 *    de métiers », édition 2026 (cadres en poste, fixe + variable, par âge et par région).
 *    Pour chaque métier : médiane « autres régions » de sa famille Apec, part variable moyenne
 *    retirée (part des cadres concernés × montant médian), puis niveaux d'expérience calés sur
 *    les tranches d'âge (junior : bas de fourchette des moins de 35 ans ; confirmé : médiane des
 *    moins de 35 ans ; senior : 35-45 ans ; expert : plus de 45 ans), ±10 % autour.
 *    Calcul reproductible : generated-artifacts/apec/ (hors Git).
 *  - architecte SI et directeur général : pas de famille Apec assez proche, repères Rebond v1 gardés.
 *  - métiers ouvriers, techniciens, santé, hôtellerie : grille Alteris TT 2.1 (CCN Métallurgie
 *    2026, baromètres Hays / Michael Page / Page Personnel 2026, SMIC 2026), relevée de
 *    Franche-Comté à la moyenne des régions (+4 %).
 */

export const SALARY_GRID_VERSION = "rebond-2.0-apec-2026";

export type SalaryTier = "execution" | "technicien" | "cadre" | "manager" | "direction" | "c_level";
export type SalaryLevel = "junior" | "confirme" | "senior" | "expert";
export type SalaryBand = { min: number; max: number };

export interface SalaryMetier {
  label: string;
  family: string;
  /** Niveau de poste minimum que le parcours doit prouver pour être payé sur cette ligne. */
  tierMin: SalaryTier;
  levels: Partial<Record<SalaryLevel, SalaryBand>>;
  /** Part variable habituelle (Apec 2026) : % des cadres qui en ont une, montant médian en k€. */
  variable?: { share: number; median: number };
  /** Métier où les primes (équipe, nuit, astreinte, dimanche) pèsent lourd. */
  frequentBonuses?: boolean;
}

const b = (min: number, max: number): SalaryBand => ({ min, max });

export const SALARY_METIERS: Record<string, SalaryMetier> = {
  // ── Tech et data ───────────────────────────────────────────────────────────
  developpeur: { label: "Développeur / Ingénieur logiciel", family: "Tech et data", tierMin: "cadre",
    variable: { share: 33, median: 3 },
    levels: { junior: b(33, 40), confirme: b(36, 44), senior: b(42, 52), expert: b(47, 58) } },
  devops_cloud: { label: "Ingénieur DevOps / Cloud / SRE", family: "Tech et data", tierMin: "cadre",
    variable: { share: 48, median: 5 },
    levels: { junior: b(36, 44), confirme: b(39, 48), senior: b(46, 56), expert: b(51, 62) } },
  data_scientist: { label: "Data scientist / Ingénieur IA", family: "Tech et data", tierMin: "cadre",
    variable: { share: 47, median: 4 },
    levels: { junior: b(34, 42), confirme: b(39, 47), senior: b(46, 56), expert: b(58, 70) } },
  data_engineer: { label: "Data engineer", family: "Tech et data", tierMin: "cadre",
    variable: { share: 47, median: 4 },
    levels: { junior: b(34, 42), confirme: b(39, 47), senior: b(46, 56), expert: b(58, 70) } },
  data_analyst: { label: "Data analyst / Analyste BI", family: "Tech et data", tierMin: "cadre",
    variable: { share: 52, median: 4.5 },
    levels: { junior: b(36, 44), confirme: b(40, 48), senior: b(46, 57), expert: b(50, 61) } },
  cybersecurite: { label: "Ingénieur cybersécurité", family: "Tech et data", tierMin: "cadre",
    variable: { share: 47, median: 4 },
    levels: { junior: b(38, 47), confirme: b(42, 52), senior: b(50, 61), expert: b(59, 72) } },
  architecte_si: { label: "Architecte logiciel / SI / solutions", family: "Tech et data", tierMin: "cadre",
    variable: { share: 47, median: 4 },
    levels: { confirme: b(50, 60), senior: b(58, 73), expert: b(68, 88) } },
  chef_projet_it: { label: "Chef de projet informatique / digital", family: "Tech et data", tierMin: "cadre",
    variable: { share: 43, median: 4 },
    levels: { junior: b(35, 43), confirme: b(39, 48), senior: b(48, 59), expert: b(50, 62) } },
  product_manager: { label: "Product manager", family: "Tech et data", tierMin: "cadre",
    variable: { share: 61, median: 5 },
    levels: { junior: b(37, 45), confirme: b(41, 50), senior: b(50, 61), expert: b(57, 69) } },
  product_owner: { label: "Product owner", family: "Tech et data", tierMin: "cadre",
    variable: { share: 47, median: 4 },
    levels: { junior: b(35, 42), confirme: b(38, 46), senior: b(48, 58), expert: b(50, 61) } },
  ux_ui_designer: { label: "UX / UI designer", family: "Tech et data", tierMin: "technicien",
    levels: { junior: b(30, 36), confirme: b(35, 43), senior: b(41, 51), expert: b(47, 59) } },
  technicien_informatique: { label: "Technicien informatique / support", family: "Tech et data", tierMin: "technicien",
    levels: { junior: b(26, 30), confirme: b(30, 35), senior: b(34, 41), expert: b(38, 47) } },
  ingenieur_embarque: { label: "Ingénieur systèmes embarqués / électronique", family: "Tech et data", tierMin: "cadre",
    variable: { share: 41, median: 3 },
    levels: { junior: b(36, 45), confirme: b(40, 49), senior: b(47, 57), expert: b(53, 64) } },
  directeur_technique: { label: "Directeur technique / DSI / CTO", family: "Tech et data", tierMin: "direction",
    variable: { share: 57, median: 7.5 },
    levels: { confirme: b(40, 49), senior: b(51, 62), expert: b(62, 75) } },

  // ── Commerce et marketing ──────────────────────────────────────────────────
  commercial_b2b: { label: "Commercial B2B / Business developer", family: "Commerce et marketing", tierMin: "technicien",
    variable: { share: 66, median: 8 },
    levels: { junior: b(35, 43), confirme: b(41, 50), senior: b(49, 60), expert: b(54, 66) } },
  key_account_manager: { label: "Key account manager / Responsable grands comptes", family: "Commerce et marketing", tierMin: "cadre",
    variable: { share: 79, median: 10 },
    levels: { junior: b(35, 43), confirme: b(38, 47), senior: b(48, 58), expert: b(55, 67) } },
  technico_commercial: { label: "Technico-commercial B2B", family: "Commerce et marketing", tierMin: "cadre",
    variable: { share: 78, median: 8.5 },
    levels: { junior: b(32, 40), confirme: b(36, 43), senior: b(44, 54), expert: b(44, 54) } },
  customer_success: { label: "Customer success / Chargé de clientèle", family: "Commerce et marketing", tierMin: "technicien",
    variable: { share: 62, median: 6 },
    levels: { junior: b(32, 39), confirme: b(36, 44), senior: b(42, 51), expert: b(46, 56) } },
  vendeur_conseiller: { label: "Vendeur / Conseiller de vente / Assistant commercial", family: "Commerce et marketing", tierMin: "execution",
    levels: { junior: b(23, 26), confirme: b(25, 29), senior: b(28, 33), expert: b(31, 36) } },
  responsable_magasin: { label: "Responsable de magasin / Manager retail", family: "Commerce et marketing", tierMin: "manager",
    variable: { share: 66, median: 5 },
    levels: { junior: b(30, 36), confirme: b(32, 39), senior: b(38, 46), expert: b(39, 48) } },
  marketing_digital: { label: "Chargé de marketing / Marketing digital / Growth", family: "Commerce et marketing", tierMin: "technicien",
    variable: { share: 50, median: 4.3 },
    levels: { junior: b(32, 39), confirme: b(36, 44), senior: b(43, 53), expert: b(49, 60) } },
  chef_de_produit: { label: "Chef de produit / Brand manager", family: "Commerce et marketing", tierMin: "cadre",
    variable: { share: 61, median: 5 },
    levels: { junior: b(37, 45), confirme: b(41, 50), senior: b(50, 61), expert: b(57, 69) } },
  communication: { label: "Chargé de communication", family: "Commerce et marketing", tierMin: "technicien",
    variable: { share: 40, median: 2.5 },
    levels: { junior: b(30, 36), confirme: b(33, 40), senior: b(40, 49), expert: b(40, 49) } },
  responsable_marketing: { label: "Responsable marketing / communication", family: "Commerce et marketing", tierMin: "manager",
    variable: { share: 62, median: 5 },
    levels: { confirme: b(35, 42), senior: b(44, 53), expert: b(49, 60) } },
  directeur_commercial: { label: "Directeur commercial / marketing", family: "Commerce et marketing", tierMin: "direction",
    variable: { share: 77, median: 15 },
    levels: { confirme: b(49, 60), senior: b(59, 72), expert: b(69, 84) } },

  // ── Finance, gestion, juridique ────────────────────────────────────────────
  comptable_paie: { label: "Comptable / Gestionnaire de paie", family: "Finance, gestion, juridique", tierMin: "technicien",
    levels: { junior: b(25, 29), confirme: b(29, 35), senior: b(34, 42), expert: b(40, 48) } },
  responsable_comptable: { label: "Responsable comptable", family: "Finance, gestion, juridique", tierMin: "manager",
    variable: { share: 41, median: 3 },
    levels: { confirme: b(35, 43), senior: b(41, 50), expert: b(42, 51) } },
  controleur_gestion: { label: "Contrôleur de gestion", family: "Finance, gestion, juridique", tierMin: "cadre",
    variable: { share: 56, median: 4 },
    levels: { junior: b(35, 43), confirme: b(40, 49), senior: b(47, 57), expert: b(50, 61) } },
  auditeur_finance: { label: "Auditeur / Analyste financier", family: "Finance, gestion, juridique", tierMin: "cadre",
    variable: { share: 62, median: 4.5 },
    levels: { junior: b(39, 47), confirme: b(43, 53), senior: b(46, 57), expert: b(54, 66) } },
  daf_raf: { label: "DAF / Responsable administratif et financier", family: "Finance, gestion, juridique", tierMin: "direction",
    variable: { share: 53, median: 10 },
    levels: { confirme: b(51, 63), senior: b(60, 73), expert: b(62, 76) } },
  juriste: { label: "Juriste", family: "Finance, gestion, juridique", tierMin: "cadre",
    variable: { share: 39, median: 4 },
    levels: { junior: b(33, 40), confirme: b(37, 45), senior: b(42, 51), expert: b(45, 55) } },
  assistante_administrative: { label: "Assistant(e) de direction / administratif(ve)", family: "Finance, gestion, juridique", tierMin: "technicien",
    levels: { junior: b(24, 27), confirme: b(26, 30), senior: b(29, 34), expert: b(32, 38) } },

  // ── Ressources humaines ────────────────────────────────────────────────────
  charge_rh: { label: "Chargé RH / Chargé de recrutement", family: "Ressources humaines", tierMin: "technicien",
    variable: { share: 58, median: 4 },
    levels: { junior: b(32, 39), confirme: b(36, 43), senior: b(42, 51), expert: b(43, 52) } },
  responsable_rh: { label: "Responsable RH / RRH", family: "Ressources humaines", tierMin: "manager",
    variable: { share: 50, median: 5 },
    levels: { junior: b(37, 45), confirme: b(42, 51), senior: b(46, 56), expert: b(49, 60) } },
  drh: { label: "DRH / Directeur des ressources humaines", family: "Ressources humaines", tierMin: "direction",
    variable: { share: 62, median: 10 },
    levels: { confirme: b(45, 55), senior: b(56, 69), expert: b(72, 88) } },
  formateur: { label: "Formateur / Conseiller formation", family: "Ressources humaines", tierMin: "technicien",
    variable: { share: 33, median: 4 },
    levels: { junior: b(30, 37), confirme: b(34, 42), senior: b(36, 44), expert: b(41, 50) } },

  // ── Conseil et gestion de projet ──────────────────────────────────────────
  consultant: { label: "Consultant", family: "Conseil et projet", tierMin: "cadre",
    variable: { share: 53, median: 4 },
    levels: { junior: b(34, 42), confirme: b(39, 48), senior: b(42, 51), expert: b(46, 56) } },
  chef_projet: { label: "Chef de projet / PMO", family: "Conseil et projet", tierMin: "cadre",
    variable: { share: 48, median: 4 },
    levels: { junior: b(36, 44), confirme: b(41, 50), senior: b(46, 56), expert: b(55, 67) } },
  charge_affaires: { label: "Chargé d'affaires", family: "Conseil et projet", tierMin: "cadre",
    variable: { share: 65, median: 6.8 },
    levels: { junior: b(34, 42), confirme: b(38, 47), senior: b(45, 55), expert: b(47, 58) } },

  // ── Industrie, qualité, maintenance ───────────────────────────────────────
  ingenieur_methodes: { label: "Ingénieur méthodes / industrialisation", family: "Industrie", tierMin: "cadre",
    variable: { share: 48, median: 4 },
    levels: { junior: b(35, 42), confirme: b(38, 47), senior: b(48, 59), expert: b(54, 66) } },
  ingenieur_qhse: { label: "Ingénieur qualité / QHSE", family: "Industrie", tierMin: "cadre",
    variable: { share: 46, median: 4 },
    levels: { junior: b(34, 42), confirme: b(38, 47), senior: b(45, 55), expert: b(50, 61) } },
  ingenieur_production: { label: "Ingénieur / Responsable de production", family: "Industrie", tierMin: "cadre",
    variable: { share: 38, median: 5 },
    levels: { junior: b(36, 44), confirme: b(40, 49), senior: b(48, 58), expert: b(54, 66) } },
  ingenieur_rd: { label: "Ingénieur R&D / conception mécanique", family: "Industrie", tierMin: "cadre",
    variable: { share: 37, median: 3 },
    levels: { junior: b(34, 42), confirme: b(38, 46), senior: b(45, 55), expert: b(49, 60) } },
  ingenieur_automatisme: { label: "Ingénieur automatisme / électrotechnique", family: "Industrie", tierMin: "cadre",
    variable: { share: 34, median: 4 },
    levels: { junior: b(35, 43), confirme: b(38, 46), senior: b(46, 57), expert: b(50, 62) } },
  responsable_maintenance: { label: "Responsable maintenance", family: "Industrie", tierMin: "cadre",
    variable: { share: 63, median: 5 },
    levels: { junior: b(37, 45), confirme: b(43, 52), senior: b(53, 65), expert: b(58, 71) } },
  responsable_achats: { label: "Acheteur / Responsable achats", family: "Industrie", tierMin: "cadre",
    variable: { share: 52, median: 4 },
    levels: { junior: b(36, 44), confirme: b(40, 49), senior: b(47, 57), expert: b(50, 61) } },
  supply_chain: { label: "Supply chain / Logistique (cadre)", family: "Industrie", tierMin: "cadre",
    variable: { share: 54, median: 4 },
    levels: { junior: b(37, 45), confirme: b(41, 50), senior: b(47, 57), expert: b(50, 61) } },
  directeur_supply_chain: { label: "Directeur supply chain / logistique", family: "Industrie", tierMin: "direction",
    variable: { share: 63, median: 6 },
    levels: { confirme: b(42, 51), senior: b(53, 65), expert: b(54, 66) } },
  directeur_usine: { label: "Directeur d'usine / de site", family: "Industrie", tierMin: "direction",
    variable: { share: 65, median: 9.5 },
    levels: { confirme: b(47, 57), senior: b(58, 71), expert: b(68, 83) } },
  responsable_atelier: { label: "Responsable d'atelier / Superviseur", family: "Industrie", tierMin: "manager",
    levels: { junior: b(30, 37), confirme: b(35, 46), senior: b(42, 56), expert: b(48, 62) }, frequentBonuses: true },
  chef_equipe_production: { label: "Chef d'équipe production", family: "Industrie", tierMin: "technicien",
    levels: { junior: b(28, 34), confirme: b(33, 41), senior: b(38, 47), expert: b(43, 52) }, frequentBonuses: true },
  technicien_maintenance: { label: "Technicien de maintenance / SAV", family: "Industrie", tierMin: "technicien",
    levels: { junior: b(26, 30), confirme: b(30, 37), senior: b(35, 45), expert: b(42, 50) }, frequentBonuses: true },
  technicien_qualite: { label: "Technicien qualité / HSE / Contrôleur", family: "Industrie", tierMin: "technicien",
    levels: { junior: b(25, 30), confirme: b(29, 36), senior: b(34, 42), expert: b(39, 48) } },
  technicien_methodes: { label: "Technicien méthodes / Dessinateur-projeteur", family: "Industrie", tierMin: "technicien",
    levels: { junior: b(26, 31), confirme: b(31, 38), senior: b(36, 45), expert: b(41, 50) } },
  automaticien: { label: "Automaticien / Électricien industriel", family: "Industrie", tierMin: "technicien",
    levels: { junior: b(28, 34), confirme: b(33, 43), senior: b(40, 51), expert: b(45, 58) }, frequentBonuses: true },
  operateur_production: { label: "Opérateur de production / Ouvrier qualifié", family: "Industrie", tierMin: "execution",
    levels: { junior: b(23, 26), confirme: b(25, 30), senior: b(28, 34), expert: b(31, 37) }, frequentBonuses: true },
  usineur_soudeur: { label: "Usineur / Soudeur / Chaudronnier", family: "Industrie", tierMin: "execution",
    levels: { junior: b(25, 29), confirme: b(29, 36), senior: b(34, 43), expert: b(38, 47) }, frequentBonuses: true },

  // ── Logistique et transport ───────────────────────────────────────────────
  logistique_exploitation: { label: "Technicien logistique / Exploitant transport", family: "Logistique et transport", tierMin: "execution",
    levels: { junior: b(24, 28), confirme: b(28, 34), senior: b(33, 41), expert: b(37, 47) } },
  magasinier_cariste: { label: "Magasinier / Cariste / Préparateur de commandes", family: "Logistique et transport", tierMin: "execution",
    levels: { junior: b(23, 26), confirme: b(25, 28), senior: b(27, 31), expert: b(29, 34) }, frequentBonuses: true },
  chauffeur_livreur: { label: "Chauffeur livreur / Conducteur routier", family: "Logistique et transport", tierMin: "execution",
    levels: { junior: b(23, 27), confirme: b(26, 29), senior: b(28, 32), expert: b(30, 35) }, frequentBonuses: true },

  // ── Bâtiment et travaux publics ───────────────────────────────────────────
  conducteur_travaux: { label: "Conducteur de travaux", family: "BTP", tierMin: "technicien",
    variable: { share: 42, median: 4 },
    levels: { junior: b(35, 42), confirme: b(37, 45), senior: b(43, 52), expert: b(43, 52) } },
  ingenieur_btp: { label: "Ingénieur travaux / études BTP", family: "BTP", tierMin: "cadre",
    variable: { share: 41, median: 4 },
    levels: { junior: b(37, 45), confirme: b(40, 49), senior: b(51, 62), expert: b(51, 63) } },
  architecte_batiment: { label: "Architecte (bâtiment)", family: "BTP", tierMin: "cadre",
    levels: { junior: b(30, 36), confirme: b(35, 44), senior: b(42, 54), expert: b(49, 64) } },

  // ── Santé, social, éducation ──────────────────────────────────────────────
  infirmier: { label: "Infirmier(ère)", family: "Santé et social", tierMin: "technicien",
    levels: { junior: b(29, 33), confirme: b(33, 38), senior: b(37, 44), expert: b(42, 49) }, frequentBonuses: true },
  aide_soignant: { label: "Aide-soignant(e) / Auxiliaire", family: "Santé et social", tierMin: "execution",
    levels: { junior: b(23, 25), confirme: b(24, 27), senior: b(26, 29), expert: b(28, 31) }, frequentBonuses: true },
  secretaire_medicale: { label: "Secrétaire / Assistant(e) médical(e)", family: "Santé et social", tierMin: "technicien",
    levels: { junior: b(23, 26), confirme: b(25, 28), senior: b(27, 31), expert: b(29, 34) } },
  pharmacien: { label: "Pharmacien", family: "Santé et social", tierMin: "cadre",
    variable: { share: 31, median: 3.3 },
    levels: { junior: b(33, 41), confirme: b(36, 44), senior: b(42, 52), expert: b(48, 59) } },
  travailleur_social: { label: "Éducateur / Travailleur social", family: "Santé et social", tierMin: "technicien",
    levels: { junior: b(24, 27), confirme: b(26, 30), senior: b(29, 33), expert: b(32, 37) } },

  // ── Hôtellerie et restauration ────────────────────────────────────────────
  employe_restauration: { label: "Cuisinier / Serveur / Employé d'hôtellerie", family: "Hôtellerie et restauration", tierMin: "execution",
    levels: { junior: b(23, 25), confirme: b(24, 27), senior: b(26, 30), expert: b(28, 33) }, frequentBonuses: true },
  responsable_restauration: { label: "Responsable de restaurant / d'hôtel", family: "Hôtellerie et restauration", tierMin: "manager",
    levels: { junior: b(29, 35), confirme: b(34, 41), senior: b(39, 49), expert: b(45, 57) } },

  // ── Direction générale ────────────────────────────────────────────────────
  direction_generale: { label: "Directeur général / Dirigeant", family: "Direction générale", tierMin: "c_level",
    variable: { share: 49, median: 10 },
    levels: { confirme: b(57, 78), senior: b(73, 99), expert: b(88, 125) } },
};

export type SalaryMetierKey = keyof typeof SALARY_METIERS;

/**
 * Sans métier identifiable : fourchette prudente selon le seul niveau de poste prouvé
 * (grille Alteris de repli, relevée de 4 %). Mieux vaut sous-estimer que promettre.
 */
export const SALARY_FALLBACK: Record<SalaryTier, Record<SalaryLevel, SalaryBand>> = {
  execution:  { junior: b(23, 26), confirme: b(25, 29), senior: b(28, 32), expert: b(30, 35) },
  technicien: { junior: b(26, 30), confirme: b(29, 35), senior: b(34, 42), expert: b(40, 48) },
  cadre:      { junior: b(31, 38), confirme: b(37, 48), senior: b(46, 58), expert: b(54, 69) },
  manager:    { junior: b(33, 42), confirme: b(42, 52), senior: b(50, 64), expert: b(58, 75) },
  direction:  { junior: b(47, 60), confirme: b(52, 68), senior: b(64, 85), expert: b(78, 104) },
  c_level:    { junior: b(52, 68), confirme: b(57, 78), senior: b(73, 99), expert: b(88, 125) },
};

export type SalaryRegionKey = "idf" | "metropole" | "region";

export const SALARY_REGIONS: Record<SalaryRegionKey, { label: string; inLabel: string; coefficient: number }> = {
  // Apec, baromètre 2026 : les cadres franciliens gagnent 12 % de plus qu'en région.
  idf: { label: "Île-de-France", inLabel: "en Île-de-France", coefficient: 1.12 },
  metropole: { label: "Grande métropole", inLabel: "dans une grande métropole régionale", coefficient: 1.05 },
  region: { label: "Région", inLabel: "en région", coefficient: 1 },
};

/** Métropoles où les salaires cadres dépassent nettement la moyenne régionale. */
const METROPOLES = /\b(lyon|villeurbanne|toulouse|bordeaux|nantes|lille|marseille|aix[- ]en[- ]provence|nice|sophia[- ]antipolis|grenoble|strasbourg|rennes|montpellier)\b/;

function normalizePlace(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function salaryRegionOf(location: string | null | undefined): SalaryRegionKey {
  const place = normalizePlace(location ?? "");
  if (!place.trim()) return "region";
  if (/ile[- ]de[- ]france|grand paris|\bparis\b|la defense|\b(?:75|77|78|91|92|93|94|95)\d{3}\b|boulogne[- ]billancourt|issy[- ]les[- ]moulineaux|neuilly|levallois|saint[- ]denis|nanterre|versailles|courbevoie|puteaux|massy|saclay/.test(place)) return "idf";
  if (METROPOLES.test(place)) return "metropole";
  return "region";
}

export const SALARY_LEVEL_LABELS: Record<SalaryLevel, string> = {
  junior: "Junior",
  confirme: "Confirmé",
  senior: "Senior",
  expert: "Expert",
};

export const SALARY_TIER_LABELS: Record<SalaryTier, string> = {
  execution: "Employé / opérateur",
  technicien: "Technicien / employé qualifié",
  cadre: "Cadre / ingénieur",
  manager: "Manager / responsable d'équipe",
  direction: "Direction",
  c_level: "Direction générale",
};
