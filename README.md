# Rebond : mise à jour de l'estimation de salaire (15/12/2026)

L'estimation de salaire (`/estimation-salaire`) est déjà en ligne. Ce paquet la met à jour :

1. **Grille de salaires recalée sur l'Apec.** Les métiers cadres et tertiaires reposent désormais
   sur l'étude Apec « Les rémunérations des cadres dans 111 familles de métiers », édition 2026
   (19 000 cadres en poste). La méthode est décrite en tête de `shared/salaryGrid.ts`.
2. **Île-de-France à +12 %** au lieu de +15 % (baromètre Apec 2026).
3. **Variable habituel du métier.** Sous la fourchette, une ligne « Avec le variable habituel du
   métier, comptez environ … par an. » quand la majorité des cadres du métier ont un variable.
   Montants masqués sans compte, comme le reste.
4. **Textes revus avec le client** : titre de la page, balise title, meta description, phrases
   autour du chiffre, section des atouts, sources citant l'Apec.
5. **Mise en page** : les atouts deviennent une liste en lignes avec un interrupteur et un total ;
   la légende sous la barre de calcul passe en colonnes ; le titre long de l'accueil tient sur
   deux lignes équilibrées sans cacher le sous-titre.

Le dossier **`code/`** contient les 10 fichiers concernés, **en entier**, rangés comme dans le
dépôt Rebond (`code/shared/...` → `shared/...`). Ils partent de `main` au commit **`afb51e41`**
(« corection git sync », 11/12/2026). Le dossier **`captures/`** montre le rendu attendu en
1280 px et en 390 px (accueil et résultat avec compte).

---

## Mission de l'Agent Replit

À donner tel quel à l'Agent Replit :

> Lis en entier le README du dépôt https://github.com/hadriun10/rebond-lead-magnets, puis les
> 10 fichiers du dossier `code/` et les captures du dossier `captures/`. Remplace dans Rebond
> chacun de ces fichiers par sa version de `code/`, en suivant la section « Mission de l'Agent
> Replit ». Vérifie le rendu contre les captures, lance `npm run check` et les tests du salaire,
> puis fais un commit sur `main` avec le message indiqué. Ne modifie rien d'autre.

### 1. Remplacer les fichiers

- Si `main` n'a pas touché ces fichiers depuis `afb51e41` (vérifier avec
  `git log afb51e41..HEAD -- <fichier>`), **remplacer chaque fichier par sa version de `code/`**,
  à l'identique.
- Si un fichier a bougé sur `main` depuis, ne reprendre que les changements de ce paquet (liste
  ci-dessous) dans la version actuelle de `main`, sans écraser le reste.
- **Aucune retouche de texte ni de design** : tous les textes ont été validés par le client.

| Fichier | Ce qui change |
|---|---|
| `shared/salaryGrid.ts` | Grille v2 (`rebond-2.0-apec-2026`), champ `variable` par métier, Île-de-France à 1,12 |
| `shared/salaryLeadEngine.ts` | Champ `withVariable` du rapport (masqué dans l'aperçu), levier Île-de-France calculé depuis le coefficient |
| `client/src/pages/SalaryLeadResult.tsx` | Phrases autour du chiffre, ligne du variable, titre de la section des atouts, note de méthode |
| `client/src/components/SalaryLeadInsights.tsx` | Atouts en liste avec interrupteurs et total, légende en colonnes, textes |
| `client/src/pages/SalaryLeadAnalysis.tsx` | Titre, sous-titre, mise en page du haut, sources (Apec), +12 % |
| `server/salaryEstimateSeoHtml.ts` | Même titre et mêmes sources dans le HTML lu par les robots |
| `shared/salaryEstimateSeo.ts` | Balise title, meta description, FAQ à +12 % |
| `shared/serverPublicPages.ts` | H1 de la page dans le plan du site |
| `tests/salaryLeadEngine.test.ts` | 3 tests du variable (affiché, absent, masqué sans compte) |
| `tests/salaryLeadFidelity.test.ts` | Nouveau H1, empreinte de la nouvelle grille |

### Les textes, mot pour mot

Tous ces textes sont déjà dans les fichiers de `code/`. Ils sont listés ici pour vérifier qu'aucun
n'a été perdu ou reformulé. **Ne rien reformuler.**

| Endroit | Avant | Après |
|---|---|---|
| Titre de la page d'accueil (H1, aussi dans le HTML robots et le plan du site) | Quel salaire valez-vous sur le marché de l'emploi ? | **Estimation de salaire gratuite : combien valez-vous sur le marché ?** |
| Balise `<title>` | Quel salaire valez-vous ? Estimation gratuite depuis votre CV \| Rebond | **Estimation de salaire gratuite : combien valez-vous ? \| Rebond** |
| Meta description | Découvrez le salaire auquel vous pouvez prétendre : … | **Estimez gratuitement votre salaire à partir de votre CV ou LinkedIn : fourchette brute selon métier, expérience et région, en moins d'une minute.** |
| Sous-titre de l'accueil | Déposez votre CV ou votre profil LinkedIn : en moins d'une minute, vous savez… | **Déposez votre CV ou votre profil LinkedIn. En moins d'une minute, vous savez combien le marché paie un profil comme le vôtre, et sur quoi négocier.** |
| Critère « Votre région » (accueil) et FAQ | Environ 15 % de plus en Île-de-France… | **Environ 12 % de plus en Île-de-France…** |
| Sources (accueil + HTML robots), 1re carte | Les baromètres des cabinets de recrutement / Les études de rémunération 2026 de Hays… | **L'Apec pour les cadres** / **Son étude 2026 sur les salaires de 19 000 cadres en poste, métier par métier, selon l'âge et la région.** |
| Sources, 2e carte | Les grilles conventionnelles / Les minima de la convention collective… | **Les grilles des autres métiers** / **Les baromètres 2026 de Hays, Michael Page et Page Personnel, la convention de la Métallurgie et le SMIC 2026.** |
| Résultat, au-dessus du chiffre | Sur le marché du travail, vous pouvez estimer une rémunération d'approximativement : | **Pour un profil comme le vôtre, les entreprises paient** |
| Résultat, sous le chiffre | brut par an, soit environ … | **brut fixe par an, hors variable, soit environ …** |
| Résultat, nouvelle ligne (si variable) | — | **Avec le variable habituel du métier, comptez environ X € à Y € par an.** |
| Résultat, phrase de prudence | C'est une estimation, et elle peut se tromper : … | **C'est un ordre de grandeur, pas une promesse. Le montant réel dépend de l'entreprise, du poste et de votre négociation.** |
| Légende de la barre de calcul, dernière ligne | Ce que vous ajouteriez en les rendant visibles | **Ce que vous gagneriez avec ces atouts** |
| Titre de la section des atouts | Les éléments qui peuvent faire gonfler votre salaire | **Les éléments qui font varier votre estimation** |
| Phrase sous ce titre | (deux groupes avec leurs propres titres et phrases) | **Nous avons raté un atout de votre parcours ? Activez-le pour que votre estimation soit mise à jour.** |
| Note de méthode en bas du résultat | … calculée à partir de notre grille par métier, niveau d'expérience et région ; … | **… construite sur l'étude Apec 2026 des salaires des cadres. Votre parcours vous place ensuite dans cette fourchette. Le variable habituel vient de la même étude. Le net est une approximation.** |

### Le nouveau fonctionnement des atouts

Avant, les atouts étaient en **deux groupes de cartes carrées** : « Les éléments que nous avons
déjà comptés » et « Absents de votre parcours », avec un bouton « Je l'ai » sur les absents.

Maintenant (`SalaryDrivers` dans `SalaryLeadInsights.tsx`), c'est **une seule liste en lignes**,
dans une carte, avec un total en bas :

- **Chaque ligne** : un interrupteur à gauche, le nom de l'atout et une ligne de détail au milieu,
  le montant à droite.
- **Atout trouvé dans le CV** : interrupteur allumé et grisé (non cliquable), détail = la citation
  du CV entre « », ou « Trouvé dans votre parcours », montant vert avec « compté ».
- **Atout absent** : interrupteur éteint, détail en vert « Vous l'avez ? Activez-le. », montant gris
  avec « possibles, soit +X % ». **Toute la ligne est cliquable** : le clic allume l'interrupteur et
  recalcule l'estimation dans le navigateur (même fonction `onToggle` qu'avant).
- **Atout ajouté par la personne** : interrupteur allumé, détail « Ajouté par vous », montant avec
  « compté ». Un nouveau clic le retire.
- **Total en bas** : « Vos atouts comptés » et la somme des atouts allumés.
- Ordre : trouvés, puis ajoutés, puis absents (du plus rentable au moins rentable).
- Les lignes cliquables sont des `<button role="switch" aria-checked>`. Le `data-testid`
  `salary-claim-<clé>` reste sur les lignes éteintes.
- **Sans compte** : la carte entière est sous la pastille « N gains cachés », montants floutés ;
  un clic sur une ligne fait défiler vers le bloc de déblocage, comme avant.

**La légende sous la barre de calcul** passe de deux colonnes alignées en grille (qui laissaient
des trous blancs) à deux colonnes où chaque ligne garde sa propre hauteur (`columns: 2`).

**Le haut de l'accueil** : le titre est plus long. Il est équilibré sur deux lignes
(`text-wrap: balance`) et les cartes remontent moins sur le bandeau vert, pour ne plus cacher le
sous-titre (marges `.sla-hero` réduites, classe `sla-page-hero`).

### 2. Vérifier

- `npm run check` : aucune erreur.
- `npm run test:salary-lead` : tout passe, sauf deux échecs **qui existent déjà sur `main`** et
  ne viennent pas de ce paquet :
  - `serverPublicPages.test.ts` › « preserves all pre-refactor metadata… » (pages `/cv/...`) ;
  - `salaryLeadRoutes.test.ts`, qui a besoin d'une base de données de test.
- Faire une estimation avec un vrai CV et comparer l'accueil et le résultat aux captures, en
  1280 px et en 390 px. Seuls les montants peuvent différer.
- Sur un résultat avec compte : cliquer un atout absent (l'interrupteur s'allume, la ligne passe
  en « Ajouté par vous », la fourchette et le total changent), puis recliquer (tout revient).
  Vérifier aussi qu'aucun texte du tableau « Les textes, mot pour mot » ne manque.
- Contrôle de cohérence : pour un directeur commercial senior en région, la fourchette fixe
  tourne autour de 70-80 k€, avec une ligne « variable habituel » d'environ +15 k€. Pour un
  développeur, aucune ligne de variable ne s'affiche.

### 3. Mettre en ligne

Commit sur `main`, avec ce message :

```
Estimation de salaire : grille recalée sur l'Apec 2026, variable habituel, textes revus
```

Les rapports déjà calculés (gardés 1 h) s'affichent sans la ligne du variable : c'est prévu,
le champ est facultatif.

---

## Historique de ce dépôt

- 12/11/2026 : première livraison (salaire + RIASEC), par patch.
- 13/11 → 06/12/2026 : dossier `code/` complet lu par l'Agent Replit ; RIASEC puis l'estimation
  de salaire mis en ligne.
- 15/12/2026 : cette mise à jour (Apec, variable, textes).
