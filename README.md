# Lead magnet Rebond : estimation de salaire

Un outil gratuit sur le même modèle que l'analyse de CV et l'analyse LinkedIn : le visiteur
obtient tout de suite un premier résultat, et la connexion débloque le détail puis le garde dans
son espace Rebond.

Le test RIASEC, livré dans une version précédente de ce dépôt, est déjà en ligne sur `main` : il
ne fait plus partie de ce paquet.

| Outil | Adresse | Ce que le visiteur obtient |
|---|---|---|
| Estimation de salaire | `/estimation-salaire` | Sa fourchette de salaire brut à partir de son CV ou de son profil LinkedIn, ce que chaque élément de son parcours lui rapporte, une note par pilier et les leviers pour être mieux payé au prochain poste |

Le dossier **`code/`** contient tout le code, fichier par fichier, dans sa version finale, rangé
comme dans le dépôt Rebond (`code/client/...` → `client/...`). Version du **06/12/2026**,
construite sur `main` au commit **`968b0540`** (« Omettre H/F à l'oral… ») : les fichiers existants
modifiés partent de leur version actuelle sur `main`, pas d'une ancienne.

Le dossier **`captures/`** montre le rendu attendu de l'estimation de salaire, en ordinateur
(1440 px) et en mobile (390 px) : accueil, attente, résultat sans compte, résultat avec compte.

---

## Mission de l'Agent Replit : intégrer l'estimation de salaire

À donner tel quel à l'Agent Replit :

> Lis en entier le README du dépôt https://github.com/hadriun10/rebond-lead-magnets, puis tout le
> code du dossier `code/` et les captures du dossier `captures/`, avant d'écrire la moindre ligne.
> Intègre l'estimation de salaire (`/estimation-salaire`) dans Rebond en suivant la section
> « Mission de l'Agent Replit » : copie à l'identique de l'interface, des textes et du
> fonctionnement, déblocage par LinkedIn ou par e-mail et mot de passe comme l'analyse de CV,
> estimation gardée dans le profil, événements PostHog complets. Compare tes captures d'écran aux
> miennes à chaque étape. Lance `npm run check` et les tests. Ne publie rien en production : je
> valide d'abord.

### 1. Lire avant d'écrire

- Lire **tous** les fichiers de `code/` qui concernent le salaire (liste dans « Fichiers » plus
  bas), en particulier `SalaryLeadAnalysis.tsx`, `SalaryLeadLoading.tsx`, `SalaryLeadResult.tsx`,
  `SalaryLeadInsights.tsx`, `SalaryLeadScale.tsx`, `LeadLocked.tsx`, `JobsPromo.tsx`,
  `MasterclassPromo.tsx`, `salaryLeadRoutes.ts`, `salaryLeadExtraction.ts`,
  `shared/salaryLeadEngine.ts` et `shared/salaryGrid.ts`.
- Lire aussi comment l'analyse de CV et l'analyse LinkedIn, déjà en ligne, gèrent le déblocage et
  le profil (points 3 et 4) : c'est le modèle à suivre.

### 2. Copier à 100 % l'interface et le fonctionnement

- **Aucune retouche de design ni de texte.** Couleurs, espacements, ordre des sections, textes,
  animations, flou, pastilles « … cachés · Débloquer gratuitement » : tout reste identique au code
  fourni. Les textes ont été validés un par un par le client.
- **Captures de contrôle obligatoires.** Après l'intégration, faire le parcours complet (dépôt
  d'un CV, attente, résultat sans compte, résultat après connexion) et prendre une capture pleine
  page de chaque écran en 1440 px et en 390 px. Les comparer aux fichiers de `captures/` : chaque
  écart visible est un bug à corriger avant de rendre la main. Les montants des captures viennent
  d'un profil d'exemple : seuls les chiffres peuvent changer.
- Le lien « Mode test : remettre le flou » visible sur `desktop-04` n'existe que dans l'aperçu
  local (`VITE_SALARY_PREVIEW_TOOLS=1`). Il ne doit jamais apparaître en ligne.
- Les fichiers ajoutés se copient tels quels. Les fichiers existants modifiés sont donnés en
  entier, dans leur version de `main` au commit `968b0540` plus les lignes du salaire. Si `main` a
  bougé depuis, ne reprendre que les lignes du tableau « Fichiers », pour ne rien écraser.

### 3. Débloquer par LinkedIn ou par e-mail et mot de passe

Aujourd'hui, la pastille « Débloquer gratuitement » (`LeadLocked.tsx`) mène seulement à LinkedIn
(`salaryUnlockUrl` dans `client/src/lib/salaryLeadJourney.ts`). Il faut faire comme l'analyse de CV :

- le clic sur une pastille ouvre **la même fenêtre d'inscription que l'analyse de CV**
  (`handleCvLeadUnlock` et `SignUpModal` dans `client/src/App.tsx`), avec LinkedIn **et** e-mail +
  mot de passe, et le lien « J'ai déjà un compte » vers la connexion ;
- avant d'ouvrir la fenêtre, garder l'identifiant dans `sessionStorage` (`pendingSalaryLeadId`,
  déjà utilisé) ;
- après inscription ou connexion, par l'une ou l'autre méthode, revenir sur
  `/estimation-salaire/resultat/:id`. L'effet déjà présent dans `SalaryLeadResult.tsx` appelle
  `POST /api/salary-lead/:id/claim` et affiche tout sans recharger ;
- un membre déjà connecté qui lance une estimation la reçoit débloquée et rattachée à son compte
  (déjà en place dans `salaryLeadRoutes.ts`).

### 4. Garder l'estimation dans le profil

La table `salary_lead_analyses` rattache déjà l'estimation au compte (`claimed_user_id`), mais rien
ne la relit. Faire comme l'onglet LinkedIn du profil (`/app/profile?tab=linkedin`,
`LinkedinReportHistory`, `GET /api/linkedin-lead`) :

- `GET /api/salary-lead` (connecté) : les estimations du membre, la plus récente en premier ;
- `GET /api/salary-lead/:id` (connecté) : le rapport complet, **seulement pour son propriétaire**,
  sans date d'expiration ;
- corriger `GET /api/public/salary-lead/:id` : pour le propriétaire connecté, renvoyer le rapport
  complet et ignorer `expires_at`. Aujourd'hui, un membre qui recharge sa page retombe sur la
  version floutée, puis sur « Cette estimation a expiré » au bout d'une heure ;
- un onglet **« Mon salaire »** dans le profil (`/app/profile?tab=salaire`) : la dernière
  estimation affichée avec les mêmes composants que la page de résultat, l'historique en dessous,
  et un bouton « Refaire une estimation » vers `/estimation-salaire` ;
- ajouter un index sur `(claimed_user_id, created_at)`, comme `linkedin_lead_analyses`, par le
  même `CREATE ... IF NOT EXISTS` au démarrage. Pas de migration à part.

### 5. Suivre la complétion dans PostHog

Les événements de la liste « Événements PostHog » plus bas restent tous en place, avec `capture`
de `client/src/lib/posthog.ts`. À ajouter ou à compléter, pour lire le même entonnoir que le CV et
le LinkedIn :

| Événement | Quand | Propriétés |
|---|---|---|
| `salary_lead_free_result_viewed` | résultat affiché **flouté** (en plus de `salary_lead_result_viewed`) | `source` (cv / linkedin) |
| `salary_lead_unlock_clicked` | clic sur une pastille | `method` : `modal` à l'ouverture, puis `linkedin` ou `email` selon le choix |
| `salary_lead_account_created` | compte créé depuis l'estimation | `method` : `linkedin` / `email` |
| `salary_lead_unlocked` | claim réussi | `method`, `new_account` |
| `salary_lead_search_failed` | recherche LinkedIn en échec | ajouter `error_type` |
| `salary_lead_profile_viewed` | estimation ouverte depuis le profil | `from_history` (oui / non) |

Entonnoir de complétion attendu : `salary_lead_viewed` → `salary_lead_analysis_started` →
`salary_lead_analysis_succeeded` → `salary_lead_free_result_viewed` →
`salary_lead_unlock_clicked` → `salary_lead_unlocked`.
Jamais de montant exact, de nom, d'e-mail ni de contenu de CV dans les propriétés : seulement les
tranches (`range_band`) déjà prévues.

### 6. Tests à ajouter

- déblocage par e-mail : inscription → retour sur le résultat → claim → rapport complet ;
- profil : `GET /api/salary-lead` ne rend que les estimations du membre ;
- refus : un autre membre qui appelle `GET /api/salary-lead/:id` reçoit 404, un visiteur reçoit 401 ;
- propriétaire : rechargement de la page après plus d'une heure → rapport complet, pas d'expiration.

### Changements du 25/11/2026 (par rapport au 13/11)

- titre : « Quel salaire valez-vous sur le marché de l'emploi ? » (page, HTML pour les robots,
  balise `<title>`) ;
- nouvelle section « D'où viennent nos chiffres » sur l'accueil de l'outil ;
- résultat : « Sur le marché du travail, vous pouvez estimer une rémunération
  d'approximativement : », section « Les éléments qui peuvent faire gonfler votre salaire »,
  sous-titre « Les éléments que nous avons déjà comptés dans votre rémunération », phrase « Je l'ai »
  réécrite, « stages et jobs courts retirés » supprimé ;
- verrouillage par section avec pastilles (`LeadLocked.tsx`), bloc masterclass
  (`MasterclassPromo.tsx`) et bloc offres d'emploi (`JobsPromo.tsx`) : trois composants ajoutés.

### Changements du 06/12/2026 (par rapport au 25/11)

- paquet reconstruit sur `main` `968b0540` (680 commits de plus que la version du 25/11) ;
- **RIASEC retiré du paquet** : il est déjà en ligne ;
- la lecture des CV passe par `extractCvText` (`server/utils/cvTextExtraction.ts`), l'extracteur
  partagé de `main` : `cvLeadRoutes.ts` n'est plus modifié ;
- `JobRecommendations.tsx` n'est plus modifié : `main` lit déjà `query`, `locations` et `run=1` ;
- aucun changement d'interface ni de texte sur les pages du salaire : les captures restent valables.

---

## Mise en ligne : la check-list

- [ ] **Secret `HARVESTAPI_API_KEY`** dans les Replit Secrets. Il sert aussi à l'analyse LinkedIn
      (lecture d'un profil, ~0,015 $ par profil). Sans lui, l'option LinkedIn de l'estimation
      échoue proprement, et l'option CV continue de marcher.
- [ ] **Mistral** : rien à faire, l'outil passe par `mistralJson` (réexporté par
      `cvLeadRoutes.ts`), comme l'analyse de CV.
- [ ] **Base** : aucune migration à lancer. La table se crée au démarrage
      (`CREATE TABLE IF NOT EXISTS`), par le même `optionalStartupFeature` que le CV et le LinkedIn.
- [ ] **Tests** : `npm test -- --stage=vitest`, ou les trois fichiers ajoutés ou modifiés
      (voir plus bas).
- [ ] **Sources affichées** : la section « D'où viennent nos chiffres » cite les baromètres
      Hays, Michael Page et Page Personnel, la CCN Métallurgie et le SMIC. Les lignes tertiaires
      et tech de la grille n'en viennent pas encore : à recaler avant la promotion.
- [ ] **Grille de salaire** (`shared/salaryGrid.ts`, version `rebond-1.0-2026`) : à recaler sur
      les salaires des offres de `global_job_pool` avant d'en faire la promotion. Les métiers
      industriels viennent d'Alteris, et les métiers tertiaires et tech sont chiffrés à la main.

---

## Comment ça marche

### Estimation de salaire

```
/estimation-salaire            CV (PDF, Word, image) ou LinkedIn (par nom ou par lien)
  → /estimation-salaire/chargement
  → /estimation-salaire/resultat/:id
```

1. **Lecture** (`server/services/salaryLeadExtraction.ts`) : Mistral lit le parcours et le classe
   dans une **liste fermée** de métiers. **L'IA ne donne aucun montant.**
2. **Calcul** (`shared/salaryLeadEngine.ts`, déterministe) : il compte les années d'expérience
   (stages et associatif exclus, alternance comptée pour moitié, pas de double compte, ce qui
   commence pendant les études compte à partir du diplôme), puis le niveau de poste prouvé
   (un intitulé « Directeur » sans encadrement ni ancienneté redescend d'un cran). Il prend ensuite
   la fourchette de la grille × la région, puis les atouts en pourcentage (encadrement, grand groupe,
   international, diplôme sélectif, certifications…).
3. **Le moteur est partagé** (`shared/`) : quand la personne clique « Je l'ai » sur un atout
   absent, le navigateur recalcule sans rappeler le serveur.

### Sans compte, puis avec compte

| | Sans compte | Après connexion |
|---|---|---|
| Salaire | tous les textes lisibles, **tous les chiffres floutés**, fourchette comprise | tout, plus le recalcul « Je l'ai » |

Le flou est appliqué **côté serveur** (`publicSalaryPreview`) : les chiffres
masqués ne partent jamais au navigateur. Le déblocage passe par
`/api/auth/linkedin?returnTo=…` ou par la création de compte e-mail, puis par
`POST /api/salary-lead/:id/claim`, comme `linkedin-lead`.

### « Voir les offres »

Sur la page salaire, ce bouton est réservé aux membres. Le bloc
s'agrandit : la personne choisit sa ville dans la liste officielle (`/api/public/job-search-locations`,
la même que les filtres), puis la recherche d'offres s'ouvre **dans un nouvel onglet** et se lance seule :

```
/app/job-recommendations?query=Formateur&locations=[{"kind":"city","code":"72181","label":"Le Mans"}]&run=1
```

`JobRecommendations.tsx` sur `main` lit déjà `query`, `locations` et `run=1` (mis en place pour le
RIASEC) : rien à modifier de ce côté.

---

## Base de données

| Table | Contenu | Durée de vie sans compte |
|---|---|---|
| `salary_lead_analyses` | `id`, `ip_hash`, `source` (cv / linkedin), `report` (jsonb), `expires_at`, `claimed_user_id`, `claimed_at` | 1 h, supprimée ensuite |

Un résultat rattaché à un compte (`claimed_user_id`) n'expire plus.
L'IP n'est jamais stockée en clair (`ip_hash`), et le contenu des CV n'est jamais journalisé.

## Routes API

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/public/salary-lead/search` | public : recherche d'un profil LinkedIn par prénom et nom |
| POST | `/api/public/salary-lead/analyze` | public : CV (multipart) ou `profile` (lien LinkedIn) |
| GET | `/api/public/salary-lead/:id` | public : version floutée si non connecté |
| POST | `/api/salary-lead/:id/claim` | connecté |

**Limites par défaut** (surchargeables par variable d'environnement, comme les autres lead magnets) :
3 analyses par heure et 5 par jour par IP, 200 par heure et 1 000 par jour au total,
4 analyses en parallèle (`SALARY_LEAD_*`).

## Événements PostHog

Même nommage que `cv_lead_*` et `linkedin_lead_*`.

**Salaire** : `salary_lead_viewed`, `salary_lead_search_started`, `salary_lead_search_succeeded`,
`salary_lead_search_failed`, `salary_lead_profile_selected`, `salary_lead_analysis_started`,
`salary_lead_analysis_succeeded`, `salary_lead_analysis_failed`, `salary_lead_result_viewed`,
`salary_lead_unlock_clicked`, `salary_lead_unlocked`, `salary_lead_account_created`,
`salary_lead_claim_failed`, `salary_lead_driver_claimed`, `salary_lead_job_search_clicked`,
`salary_lead_masterclass_clicked`, `salary_lead_jobs_promo_clicked`.

Les propriétés ne contiennent jamais de montant exact ni de donnée personnelle : seulement des
tranches (`range_band`), la méthode de déblocage, `with_city`, `new_account`.

---

## Fichiers

**19 fichiers ajoutés**, tous propres à l'estimation de salaire :

```
client/src/pages/      SalaryLeadAnalysis · SalaryLeadLoading · SalaryLeadResult
client/src/components/ SalaryLeadInsights · SalaryLeadScale · LeadJobSearch · LeadLocked
                       JobsPromo · MasterclassPromo
client/src/lib/        salaryLeadJourney
server/routes/         salaryLeadRoutes
server/services/       salaryLeadExtraction · salaryLeadEngine
server/                salaryEstimateSeoHtml
shared/                salaryGrid · salaryLeadEngine · salaryEstimateSeo
tests/                 salaryLeadEngine.test · leadJobSearch.test
```

**6 fichiers existants modifiés**, par quelques lignes chacun (version de `main` `968b0540`) :

| Fichier | Modification |
|---|---|
| `server/routes.ts` | imports, démarrage (`salaryLeadStartup`), garde `/api/{public/,}salary-lead`, enregistrement, HTML initial SEO (`salary-estimate`) |
| `client/src/lib/publicRoutes.tsx` | les 3 routes publiques du salaire |
| `client/src/App.tsx` | pas d'écran d'offboarding sur `/estimation-salaire` (une ligne) |
| `shared/serverPublicPages.ts` | métadonnées SEO, sitemap, type `initialBody` |
| `server/lib/publicLeadLimits.ts` | type `Product` : `+ "salary"` |
| `tests/serverPublicPages.test.ts` | 19 pages au sitemap, empreintes hors lead magnets, test de la page salaire |

## Tests

```sh
npx vitest run tests/salaryLeadEngine.test.ts tests/leadJobSearch.test.ts tests/serverPublicPages.test.ts
```

Vérifié le 06/12/2026 sur `main` `968b0540` : les tests du moteur de salaire, de la recherche
d'offres et le nouveau test de la page salaire passent. **Trois tests de
`serverPublicPages.test.ts` échouent déjà sur `main` sans ce paquet** (nombre de pages du sitemap,
empreintes, liste des routes SSR) : ils datent de l'ajout des pages `/cv/...`. Ce n'est pas au
salaire de les corriger, mais il faut le savoir pour ne pas chercher l'erreur au mauvais endroit.
Ces fichiers ne touchent pas à la base, mais le `globalSetup` de `vitest.config.ts` en exige une :
lancez-les avec la `DATABASE_URL` de test habituelle.
