# Rebond : quatre nouveaux lead magnets (16/12/2026)

> **Message à coller dans l'Agent Replit : section « Mission de l'Agent Replit » ci-dessous.**

Ce dépôt livre quatre outils gratuits à intégrer dans Rebond, à l'identique :

| Outil | Adresse | Indexé |
|---|---|---|
| Diagnostic de recherche d'emploi (plan 60 jours) | `/diagnostic-recherche-emploi` | oui |
| Test OCEAN (Big Five) | `/test-ocean` | oui |
| Partir ou rester | `/partir-ou-rester` | non (voulu) |
| Offres pour ma carrière | `/offres-emploi-parcours` | non (voulu) |

La mise à jour précédente de l'estimation de salaire est rangée dans
[`estimation-salaire/`](estimation-salaire/README.md). **Si elle n'est pas encore intégrée, l'intégrer
d'abord** : ce paquet a été fusionné et testé avec elle.

## Contenu du dossier `nouveaux-lead-magnets/`

- **`code/`** : tous les fichiers créés ou modifiés, **en entier**, rangés comme dans le dépôt Rebond
  (`code/shared/ocean.ts` → `shared/ocean.ts`). Les fichiers existants modifiés y sont dans leur
  version finale, déjà fusionnée pour les quatre outils et l'estimation de salaire.
- **`tables.sql`** : le SQL exact des quatre tables.
- **`fichiers-existants.diff`** : uniquement les modifications des fichiers qui existent déjà dans Rebond
  (`App.tsx`, `publicRoutes.tsx`, `server/routes.ts`, etc.). Si `main` a bougé depuis le commit de départ,
  appliquer ces morceaux à la main plutôt que d'écraser le fichier.
- **`nouveaux-fichiers.txt`** et **`fichiers-modifies.txt`** : les deux listes.
- **`captures/`** : le rendu attendu en visiteur, en 1440 px et en 390 px (accueil, premier écran du
  questionnaire, résultat verrouillé, et résultat débloqué pour Partir ou rester et Offres). Les chiffres
  affichés viennent des bancs d'essai locaux.

Point de départ : `main` au commit **`afb51e41`** (« corection git sync », 11/12/2026).

---

## Réponses à vos questions

### 1. Découpage

Oui : une tâche par outil, dans cet ordre. Il n'y a pas de socle partagé à construire, chaque outil a
son propre stockage et son propre déblocage, sur le modèle exact du test RIASEC et de l'estimation de
salaire.

1. **Test OCEAN** : copie conforme du test RIASEC, le plus simple pour commencer.
2. **Diagnostic de recherche d'emploi.**
3. **Partir ou rester, puis Offres pour ma carrière.** Ces deux-là partagent trois fichiers
   (`client/src/components/LeadLoadingScreen.tsx`, `server/lib/linkedinPublicIdentifier.ts`,
   `server/lib/publicLeadProfileSearch.ts`) et la recherche de profil LinkedIn : les faire à la suite, Partir ou rester d'abord.

Les fichiers existants touchés par plusieurs outils (`server/routes.ts`, `client/src/lib/publicRoutes.tsx`,
`server/lib/publicLeadLimits.ts`, `shared/serverPublicPages.ts`, `client/src/App.tsx`, `package.json`, deux
tests) ne reçoivent que des **ajouts** : une ligne d'import, une ligne d'enregistrement, une valeur de
plus dans un type. À chaque tâche, n'ajouter que les lignes de l'outil en cours.

Après chaque tâche : lancer ses tests, puis comparer écran par écran avec `captures/` en 1440 px et en
390 px.

### 2. Fidélité visuelle

- **Copier les fichiers tels quels.** Ne réécrire ni les textes, ni la structure, ni les questions, ni les
  animations. Les textes ont été validés un par un avec le client, une virgule compte.
- **Les styles sont déjà isolés**, chaque outil a son préfixe de classes et ses variables locales,
  déclarés dans la page elle-même :

| Outil | Où sont les styles | Préfixes |
|---|---|---|
| Diagnostic | `<style>` dans les composants, racine `.dgn` (`DiagnosticLeadParts.tsx`) | `dgn-*` |
| OCEAN | `<style>` dans les composants, comme RIASEC | `olr-*`, `ocean-*` |
| Partir ou rester | `client/src/pages/LeaveLeadLanding.css` + `<style>` dans le résultat | `lll-*`, `llr-*`, `llk-*` |
| Offres | `<style>` dans les pages | `olp-*`, `ofr-*`, `ofrp-*` |

  Partir ou rester et Offres réutilisent aussi les classes `cvseo-*` de
  `client/src/components/CvLeadSeoSections.css` (déjà en production pour `/analyse-cv`). Ne pas modifier
  ce fichier ; si un jour il change, revérifier ces deux pages.
- La police est Figtree, déjà chargée par Rebond. Aucune nouvelle police, aucun token global modifié.

### 3. Floutage et sécurité

Le contenu caché **ne quitte jamais le serveur** sans compte. Le flou CSS ne s'applique qu'à du texte de
remplissage ou à des compteurs, jamais à la vraie donnée.

| Outil | Fonction qui retire le contenu caché | Appelée dans |
|---|---|---|
| Diagnostic | `publicDiagnosticPreview()` (`shared/diagnosticLead.ts`) : 1 élément par liste + des compteurs | `server/routes/diagnosticLeadRoutes.ts` |
| OCEAN | `publicOceanPreview()` (`server/services/oceanLeadInterpretation.ts`) : scores arrondis, métiers et mots-clés vidés | `server/routes/oceanLeadRoutes.ts` |
| Partir ou rester | `publicLeaveOrStayPreview()` (`shared/leaveOrStay.ts`) : texte caché remplacé par une phrase de remplissage de même longueur | `server/routes/leaveLeadRoutes.ts` |
| Offres | `offersLeadView()` (`shared/offersLead.ts`) : 3 offres visibles, les cartes verrouillées ne reçoivent qu'un identifiant factice et un score, jamais le titre, l'entreprise ni le lien | `server/routes/offersLeadRoutes.ts` |

Chaque outil a un test qui vérifie qu'aucun texte caché ne part dans la réponse publique. Ne pas les
retirer.

### 4. Déblocage, connexion et reprise du résultat

C'est déjà codé, avec le même mécanisme que RIASEC et l'estimation de salaire :

1. Le visiteur clique sur un bouton de déblocage. L'identifiant du résultat est gardé en
   `sessionStorage`, et `signupReturnTo` pointe vers la page du résultat.
2. Le visiteur passe par l'inscription ou la connexion habituelle de Rebond (e-mail, Google, LinkedIn :
   tout ce que propose déjà la fenêtre d'inscription). Offres propose en plus « Continuer avec LinkedIn »,
   qui réutilise la route OAuth existante `/api/auth/linkedin`.
3. Au retour, `App.tsx` renvoie vers le résultat, la page appelle la route de rattachement
   (`POST /api/<outil>-lead/:id/claim`, authentifiée), qui refuse un résultat déjà rattaché à un autre
   compte, puis le rapport complet s'affiche. Le rattachement attend la fin du choix de profil qui suit
   l'inscription.

| Outil | Clé `sessionStorage` | Route de rattachement |
|---|---|---|
| Diagnostic | `pendingDiagnosticLeadId` | `POST /api/diagnostic-lead/:id/claim` |
| OCEAN | `pendingOceanLeadId` (+ `pendingOceanLeadIdentity`) | `POST /api/ocean-lead/:id/claim` |
| Partir ou rester | `rebond.leaveOrStay.pendingClaim` | `POST /api/leave-lead/:id/claim` |
| Offres | `offersLeadPendingClaim` | `POST /api/offers-lead/:id/claim` |

### 5. Dans l'application, après connexion

- **Où revoir le résultat :** à son adresse (`/<outil>/resultat/:id`), qui reste ouverte au compte
  propriétaire. **Pas de page d'historique ni de fenêtre dans le profil dans cette livraison**, c'est le
  même fonctionnement que RIASEC et l'estimation de salaire aujourd'hui. Ne pas en ajouter de votre
  propre initiative : ce sera une décision séparée.
- **Membre connecté :** les pages OCEAN s'affichent dans le cadre de l'application (`OceanAppFrame`,
  comme RIASEC) ; les trois autres gardent leur mise en page publique.
- **Réutilisation ailleurs :** seul OCEAN écrit ailleurs. Quand un résultat est rattaché, ses cinq scores
  alimentent la table existante `user_personality_traits` (colonnes `openness`, `conscientiousness`…),
  comme le quiz Big Five interne des masterclasses (`server/services/oceanResults.ts`). Le profil est
  relisible par `GET /api/me/psychometric-tests/ocean`.
- **Aucun appel IA.** Les quatre outils calculent leur résultat de façon déterministe, à partir des
  réponses (diagnostic, OCEAN, partir ou rester) ou des offres en base (Offres). Pas de file d'attente,
  pas de coût par résultat. Seule exception de coût : la recherche de profil LinkedIn (Partir ou rester,
  Offres) appelle HarvestAPI, avec la clé et le service déjà utilisés par `/analyse-linkedin`.

### 6. Routes publiques, SEO et base de données

**Routes.** Toutes les pages sont déclarées dans le registre unique `client/src/lib/publicRoutes.tsx` :
elles s'ouvrent de la même façon en visiteur et en membre. Le test `tests/publicRoutes.test.tsx` les
couvre.

**SEO.**
- `/diagnostic-recherche-emploi` et `/test-ocean` sont indexées : déclarées dans
  `shared/serverPublicPages.ts` (titre, description, canonique, FAQ et JSON-LD, HTML rendu côté serveur),
  présentes dans le sitemap. Leurs sous-pages (questions, chargement, résultat) sont en
  `noindex, nofollow` et `no-store`.
- `/partir-ou-rester` et `/offres-emploi-parcours` sont **volontairement** en `noindex` et absentes du
  sitemap. Ce n'est pas un oubli.

**Base de données.** Quatre nouvelles tables, aucune table existante modifiée. Comme RIASEC et
l'estimation de salaire, chaque table est créée au démarrage par un `CREATE TABLE IF NOT EXISTS` rejouable
(sous verrou consultatif), **hors de `shared/schema.ts`** : ne pas les ajouter au schéma Drizzle, pour que
`db:push` et Publish ne voient pas de différence de schéma. Résultats sans compte supprimés
automatiquement (nettoyage toutes les heures), résultats rattachés gardés, supprimés avec le compte.

| Table | Durée sans compte | Fichier |
|---|---|---|
| `diagnostic_lead_results` | 24 h | `server/services/diagnosticLeadStore.ts` |
| `ocean_lead_results` | 24 h | `server/services/oceanResultSchema.ts` |
| `leave_lead_results` | 7 jours | `server/services/leaveLeadStore.ts` |
| `offers_lead_results` | 7 jours | `server/services/offersLeadStore.ts` |

Le SQL exact est dans `nouveaux-lead-magnets/tables.sql`. Selon la règle du projet, votre compte rendu
doit lister ces créations comme **« à refaire dans la base principale »**. Hadrien autorise la mise en
production autonome une fois tout testé (voir la mission).

---

## Ce qu'il faut savoir en plus

- **Quotas** (variables d'environnement facultatives, valeurs par défaut correctes) :
  `DIAGNOSTIC_LEAD_IP_HOUR_LIMIT` (20), `DIAGNOSTIC_LEAD_IP_DAY_LIMIT` (60),
  `DIAGNOSTIC_LEAD_GLOBAL_DAY_LIMIT` (5000), `OCEAN_LEAD_IP_HOUR_LIMIT` (5),
  `OCEAN_LEAD_GLOBAL_HOUR_LIMIT` (500), `LEAVE_LEAD_IP_HOUR_LIMIT` / `_IP_DAY_LIMIT` / `_GLOBAL_DAY_LIMIT`,
  `OFFERS_LEAD_IP_HOUR_LIMIT` / `_IP_DAY_LIMIT` / `_GLOBAL_DAY_LIMIT` / `_RESULT_MAX_CONCURRENT` (valeurs par
  défaut dans `server/routes/leaveLeadRoutes.ts` et `server/routes/offersLeadRoutes.ts`). Aucune nouvelle
  variable obligatoire. La recherche LinkedIn utilise la clé HarvestAPI déjà en place pour `/analyse-linkedin`.
- **Offres pour ma carrière, d'où viennent les offres** : de la même recherche que la page `/emploi`
  (`publicJobSearchService.searchJobs`, table `global_job_pool`). Le poste confirmé sert d'intitulé, la ville
  de centre, la distance de rayon. La compatibilité est le score 0-100 de ce moteur, sans IA : une offre compte
  à partir de 40, « très compatible » à partir de 80. On garde les 100 premières, la recherche s'arrête à 300
  (« Plus de 300 offres… »). La recherche vectorielle d'`/emploi` n'est volontairement pas activée (elle
  coûterait un appel d'embedding par recherche). Fichiers : `server/services/offersLeadSearch.ts`,
  `server/lib/offersLeadRanking.ts`. La recherche de profil LinkedIn est mise en commun avec Partir ou rester
  dans `server/lib/publicLeadProfileSearch.ts` (mêmes clés de quota qu'avant pour Partir ou rester).
  Cette recherche n'a pas pu être essayée sur la vraie base avant livraison : la tester en premier sur la
  base de développement, avec plusieurs postes et villes, avant toute mise en ligne.
- **Offres, fil des offres récentes** (sous le compteur de la landing) : `GET /api/public/offers-lead/latest`
  renvoie les 12 dernières offres actives ajoutées au pool (`scraped_at`) et le nombre d'offres ajoutées ces
  dernières 24 h (le pool est synchronisé par lots quotidiens, d'où cette fenêtre). Requête appuyée sur l'index
  existant `gjp_active_fr_scraped_at_idx`, cache 60 s. Aucun index à créer. Vérifier avec `EXPLAIN` sur la base
  de développement que cet index est bien utilisé.
- **Liens vers les masterclasses** : le diagnostic et OCEAN pointent vers des pages précises du CMS
  (`/app/learn/<masterclass>/<module>/<page>`), listées dans `shared/diagnosticLeadContent.ts` et
  `client/src/lib/oceanPresentation.ts`. Un slug contient volontairement un caractère cyrillique (commenté
  dans le fichier) : le garder tel quel. Vérifier en production que chaque lien ouvre bien sa page.
- **Photos des coachs** (Valérie, Vincent, Laurent, Hervé, Natacha, Christian, Sabine) : chemins
  `/public-objects/cms/...` déjà en production.
- **Pied de page** : `MarketingFooter.tsx` reçoit un lien « Test OCEAN gratuit ».
- **Bandeau « Accès IA non vérifiés »** : si la vérification des accès IA échoue, ce bandeau global de
  l'application peut recouvrir le haut du cadre OCEAN pour un membre. C'est le même comportement que RIASEC
  aujourd'hui : ne pas le corriger dans cette tâche.
- **À ne pas livrer** : les dossiers `local-dev/` et `.local/` des bancs d'essai d'Hadrien ne font pas
  partie de ce paquet. Ils ne sont pas dans `code/`.
- **Un test échouait déjà avant ce paquet** : « preserves all pre-refactor metadata and sitemap values » dans
  `tests/serverPublicPages.test.ts` (empreinte attendue `d8890ccc…`). Il échoue aussi sur `afb51e41` sans
  aucune modification. Ce n'est pas une régression de ce paquet.

## Tests

| Commande | Tests |
|---|---|
| `npm run test:ocean-lead` | 25 |
| `npm run test:diagnostic-lead` | 37 |
| `npm run test:leave-lead` | 11 |
| `npm run test:offers-lead` | 21 |

Aucun n'a besoin de base ni d'IA (stockage en mémoire). Lancer aussi `npx tsc --noEmit`,
`tests/publicRoutes.test.tsx` et `tests/serverPublicPages.test.ts`.

---

## Mission de l'Agent Replit

À donner tel quel à l'Agent Replit :

```text
Intègre dans Rebond quatre nouveaux lead magnets, à l'identique : Diagnostic de recherche d'emploi
(/diagnostic-recherche-emploi), Test OCEAN (/test-ocean), Partir ou rester (/partir-ou-rester) et
Offres pour ma carrière (/offres-emploi-parcours).

Tout est dans le dépôt public https://github.com/hadriun10/rebond-lead-magnets, dossier
nouveaux-lead-magnets/. Lis d'abord le README.md à la racine en entier : il répond point par point à tes
questions (découpage, fidélité visuelle, floutage côté serveur, déblocage après inscription, résultat dans
l'app, routes, SEO, base de données).

Si la mise à jour de l'estimation de salaire (dossier estimation-salaire/) n'est pas encore intégrée,
commence par elle.

Règles :
1. Une tâche par outil, dans cet ordre : Test OCEAN, Diagnostic, Partir ou rester, Offres.
2. Copie les fichiers de nouveaux-lead-magnets/code/ tels quels. Ne réécris aucun texte, aucune question,
   aucun style. Pour les fichiers qui existent déjà (liste dans fichiers-modifies.txt), applique les
   ajouts de fichiers-existants.diff, sans écraser ce qui a pu changer dans main depuis afb51e41.
3. Ne mets pas les nouvelles tables dans shared/schema.ts : elles se créent au démarrage
   (CREATE TABLE IF NOT EXISTS), comme RIASEC. Le SQL est dans tables.sql ; liste-le dans ton compte rendu
   comme « à refaire dans la base principale ».
4. Après chaque outil : npx tsc --noEmit, son script de test (npm run test:ocean-lead,
   test:diagnostic-lead, test:leave-lead, test:offers-lead), tests/publicRoutes.test.tsx et
   tests/serverPublicPages.test.ts. Puis compare chaque écran avec captures/ en 1440 px et en 390 px,
   en visiteur et avec un compte.
5. Pour Offres : essaie la recherche d'offres sur la base de développement avec plusieurs postes et
   villes, et donne-moi le nombre d'offres trouvées pour chacun.
6. N'ajoute rien qui n'est pas demandé (pas de page d'historique, pas de refonte).
7. Teste tout toi-même, en visiteur et avec un compte, sur ordinateur et sur mobile : parcours complet
   de chaque outil, déblocage après inscription, rattachement du résultat au compte. Corrige ce qui ne
   marche pas, sans changer les textes ni le design.
8. Quand tout est vert, mets en production toi-même, sans attendre mon accord. Les quatre tables se
   créent toutes seules au démarrage. Ne publie pas si un test échoue ou si la recherche d'Offres ne
   trouve aucune offre en développement. Juste après la mise en ligne, ouvre chaque outil en production
   et vérifie qu'il fonctionne. S'il y a un problème, reviens à la version précédente.

À la fin, donne-moi un compte rendu par outil : fichiers ajoutés et modifiés, corrections faites, résultats
des tests, nombre d'offres trouvées par poste et par ville pour Offres, vérification en production.
```

---

## Historique de ce dépôt

- 16/12/2026 : quatre nouveaux lead magnets (ce document).
- 15/12/2026 : mise à jour de l'estimation de salaire, voir [`estimation-salaire/`](estimation-salaire/README.md).
