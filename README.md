# Rebond : mise à jour de l'estimation de salaire (15/12/2026)

> **Message à coller dans l'Agent Replit : voir la section « Mission de l'Agent Replit » ci-dessous.**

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
5. **Trois conseils pour négocier** : nouveau bloc dans le rapport (cible et plancher, prétentions en
   fourchette brut annuel fixe, réponse sur le salaire actuel), alignés sur la masterclass « Négocier son
   salaire », calculés sur le rapport, sans appel IA, suivis d'un lien vers cette masterclass. La page
   d'accueil l'annonce dans une nouvelle section « Prétentions salariales : comment négocier son salaire ».
7. **SEO** : balise title et meta description sur « simulateur de salaire » et « Apec », 5 nouvelles
   questions dans la FAQ (Apec, cadre débutant, prétentions salariales, négocier son salaire,
   augmentation).
6. **Mise en page** : les atouts deviennent une liste en lignes avec un interrupteur et un total ;
   la légende sous la barre de calcul passe en colonnes ; le titre long de l'accueil tient sur
   deux lignes équilibrées sans cacher le sous-titre.

Le dossier **`code/`** contient les 11 fichiers concernés, **en entier**, rangés comme dans le
dépôt Rebond (`code/shared/...` → `shared/...`). Ils partent de `main` au commit **`afb51e41`**
(« corection git sync », 11/12/2026). Le dossier **`captures/`** montre le rendu attendu en
1280 px et en 390 px (accueil et résultat avec compte). La capture du résultat en 390 px dépasse la taille maximale d'une capture : le bas de la page peut s'y répéter, ce n'est pas un bug.

---

## Mission de l'Agent Replit

À donner tel quel à l'Agent Replit :

```text
Mise à jour de l'estimation de salaire (/estimation-salaire), déjà en ligne sur Rebond.

Tout est dans le dépôt GitHub public https://github.com/hadriun10/rebond-lead-magnets :
- README.md : la mission complète, à lire EN ENTIER avant d'écrire la moindre ligne ;
- code/ : les 11 fichiers modifiés ou ajoutés, en entier, rangés comme dans Rebond (code/shared/... → shared/...) ;
- captures/ : le rendu attendu (accueil et résultat, 1280 px et 390 px).

ÉTAPE 1 — Lire et comparer, avant toute modification
1. Clone le dépôt dans un dossier temporaire hors de Rebond (par exemple /tmp/rebond-lead-magnets).
2. Lis le README en entier, y compris les sections « Les textes, mot pour mot », « Le nouveau fonctionnement des atouts » et « Le bloc de négociation ».
3. Pour CHACUN des 11 fichiers de code/, affiche la différence complète avec la version actuelle de Rebond :
   git diff --no-index <fichier de Rebond> /tmp/rebond-lead-magnets/code/<même chemin>
   Lis chaque différence ligne par ligne. Les fichiers :
   - shared/salaryGrid.ts
   - shared/salaryLeadEngine.ts
   - shared/salaryEstimateSeo.ts
   - shared/serverPublicPages.ts
   - server/salaryEstimateSeoHtml.ts
   - client/src/pages/SalaryLeadAnalysis.tsx
   - client/src/pages/SalaryLeadResult.tsx
   - client/src/components/SalaryLeadInsights.tsx
   - tests/salaryLeadEngine.test.ts
   - tests/salaryLeadFidelity.test.ts
   - tests/salaryLeadNegotiation.test.tsx (nouveau fichier : il n'existe pas encore dans Rebond, copie-le)
4. Vérifie avec « git log afb51e41..HEAD -- <fichier> » si l'un de ces fichiers a changé sur main depuis le commit afb51e41.
5. Avant de modifier quoi que ce soit, fais-moi un résumé : pour chaque fichier, ce que la différence change, et si main l'a modifié entre-temps.

ÉTAPE 2 — Appliquer
- Fichier non modifié sur main depuis afb51e41 : remplace-le par sa version de code/, à l'identique.
- Fichier modifié sur main depuis : reporte uniquement les changements de ce paquet dans la version actuelle, sans rien écraser d'autre, et dis-moi lesquels.
- Aucune retouche de texte, de design ni de chiffre. Les textes ont été validés par le client un par un, et les chiffres de shared/salaryGrid.ts viennent de l'étude Apec 2026.
- Ne touche à aucun autre fichier.

ÉTAPE 3 — Vérifier
1. npm run check : zéro erreur.
2. npm run test:salary-lead : tout doit passer, sauf deux échecs qui existent déjà sur main avant cette mise à jour :
   - serverPublicPages.test.ts › « preserves all pre-refactor metadata… » (pages /cv/...) ;
   - salaryLeadRoutes.test.ts, qui a besoin d'une base de test.
   Tout autre échec est un problème : montre-le-moi.
3. Lance l'app, fais une estimation avec un vrai CV et vérifie :
   - chaque texte du tableau « Les textes, mot pour mot » du README, un par un, sur la page d'accueil, sur la page de résultat, dans la balise <title> et dans la meta description ;
   - la section « Les éléments qui font varier votre estimation » : une seule liste en lignes avec interrupteurs et un total. Clique un atout éteint : il s'allume, passe en « Ajouté par vous », et la fourchette et le total changent. Reclique : tout revient comme avant ;
   - pour un métier commercial ou de direction, la ligne « Avec le variable habituel du métier, comptez environ … par an. » s'affiche sous la fourchette. Pour un développeur, elle ne s'affiche pas ;
   - sans compte, les montants (y compris ceux de cette ligne) sont floutés ;
   - le bloc « Trois conseils pour négocier votre salaire » apparaît après les atouts, montants visibles avec compte et floutés sans compte, suivi du lien « Suivre la masterclass » qui ouvre /app/learn/entretien/negociation/nego-intro (après connexion pour un visiteur) ; sur l'accueil, la section « Prétentions salariales : comment négocier son salaire » apparaît entre les critères et les sources ;
   - la FAQ affiche les 5 nouvelles questions (Apec, cadre débutant, prétentions salariales, négocier son salaire, augmentation) ;
   - le titre de l'accueil tient sur deux lignes sans cacher le sous-titre, en 1280 px et en 390 px.
4. Prends des captures de l'accueil et du résultat, en 1280 px et en 390 px, et compare-les à celles du dossier captures/. Seuls les montants peuvent différer. Tout autre écart visible est un bug à corriger.

ÉTAPE 4 — Mettre en ligne
Quand tout est bon, fais un seul commit sur main avec ce message :
Estimation de salaire : grille Apec 2026, variable habituel, conseils de négociation, textes revus

Termine par un compte rendu :
- la liste des fichiers remplacés ;
- ce que tu as dû adapter, s'il y en a ;
- le résultat de npm run check et des tests ;
- les captures prises.
```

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
| `client/src/pages/SalaryLeadResult.tsx` | Phrases autour du chiffre, ligne du variable, titre de la section des atouts, nouvelle section « Trois conseils pour négocier votre salaire », note de méthode |
| `client/src/components/SalaryLeadInsights.tsx` | Atouts en liste avec interrupteurs et total, légende en colonnes, textes, nouveau composant `SalaryNegotiation` |
| `client/src/pages/SalaryLeadAnalysis.tsx` | Titre, sous-titre, mise en page du haut, nouvelle section négociation, sources (Apec), +12 % |
| `server/salaryEstimateSeoHtml.ts` | Même titre, même section négociation et mêmes sources dans le HTML lu par les robots |
| `shared/salaryEstimateSeo.ts` | Balise title, meta description, FAQ à +12 % |
| `shared/serverPublicPages.ts` | H1 de la page dans le plan du site |
| `tests/salaryLeadEngine.test.ts` | 3 tests du variable (affiché, absent, masqué sans compte) |
| `tests/salaryLeadFidelity.test.ts` | Nouveau H1, empreinte de la nouvelle grille |
| `tests/salaryLeadNegotiation.test.tsx` | **Nouveau fichier** : 3 tests du bloc de négociation (conseils et lien masterclass, métier sans variable, montants cachés sans compte) |

### Les textes, mot pour mot

Tous ces textes sont déjà dans les fichiers de `code/`. Ils sont listés ici pour vérifier qu'aucun
n'a été perdu ou reformulé. **Ne rien reformuler.**

| Endroit | Avant | Après |
|---|---|---|
| Titre de la page d'accueil (H1, aussi dans le HTML robots et le plan du site) | Quel salaire valez-vous sur le marché de l'emploi ? | **Estimation de salaire gratuite : combien valez-vous sur le marché ?** |
| Balise `<title>` | Quel salaire valez-vous ? Estimation gratuite depuis votre CV \| Rebond | **Simulateur de salaire gratuit sur les données Apec 2026 \| Rebond** |
| Meta description | Découvrez le salaire auquel vous pouvez prétendre : … | **Simulateur de salaire gratuit : estimez votre salaire à partir de votre CV ou LinkedIn, selon métier, expérience et région, sur les données Apec 2026. En moins d'une minute.** |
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
| Accueil (+ HTML robots), nouvelle section | — | Titre **Prétentions salariales : comment négocier son salaire** ; phrase **Votre estimation vous donne trois conseils pour négocier votre salaire, calculés sur votre profil.** ; trois cartes : **Votre cible et votre plancher** / **Le salaire à viser et celui sous lequel ne pas descendre, calculés sur votre profil.** — **Vos prétentions salariales** / **Une fourchette en brut annuel fixe, prête à dire au recruteur.** — **Votre salaire actuel** / **Quoi répondre si on vous le demande, pour recentrer sur vos attentes.** ; puis la phrase **Pour décoder une offre et répondre aux objections, suivez notre masterclass « Négocier son salaire ».** (le titre de la masterclass est un lien vers `/app/learn/entretien/negociation/nego-intro`) |
| FAQ (accueil + HTML robots + données structurées FAQPage) | « Comment négocier avec cette estimation ? » | Question retirée. **5 nouvelles questions**, texte exact dans `shared/salaryEstimateSeo.ts` : « Ce simulateur de salaire utilise-t-il les données de l'Apec ? », « Quel est le salaire d'un cadre débutant ? », « Quelles prétentions salariales annoncer ? », « Comment négocier son salaire en entretien ? », « Comment demander une augmentation de salaire ? » |
| Résultat, nouvelle section (après les atouts) | — | Titre **Trois conseils pour négocier votre salaire**, puis les trois conseils décrits dans « Le bloc de négociation » ci-dessous |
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

### Le bloc de négociation (rapport)

Les conseils suivent la méthode du module **« Négocier son salaire »** de la masterclass « Réussir
ses entretiens » (`/app/learn/entretien/negociation/nego-intro`) : cible et plancher, prétentions
en fourchette brut annuel fixe, réponse sur le salaire actuel. Mêmes mots, mêmes phrases types.

Composant `SalaryNegotiation` (`SalaryLeadInsights.tsx`), placé dans `SalaryLeadResult.tsx` juste
après la section des atouts et avant le bloc masterclass général. Trois cartes numérotées, côte à
côte en ordinateur, empilées en mobile, chiffrées avec le rapport :

1. **Fixez votre cible et votre plancher** — « Votre cible est de **[haut de la fourchette]** brut
   annuel fixe. Votre plancher est de **[bas de la fourchette]**, le bas de votre fourchette.
   Décidez aussi de votre seuil de refus, le montant sous lequel vous déclinez l'offre. »
2. **Annoncez une fourchette, en brut annuel fixe** — « « Je vise entre **[cible]** et **[cible
   + 8 %, arrondi au millier]** brut annuel fixe, selon le package. Quelle est la fourchette prévue
   pour le poste ? » Le bas de votre fourchette correspond à votre cible. » Si le métier a un
   variable habituel, la carte ajoute « Le variable de votre métier, environ **[montant]** par an,
   se discute ensuite avec le reste du package. »
3. **Recentrez si on vous demande votre salaire actuel** — « « Mon salaire actuel correspond à un
   autre périmètre. Pour ce poste, mes attentes se situent entre **[cible]** et **[cible + 8 %]**. »
   Votre salaire passé ne fixe pas votre valeur sur le marché. »

Sous les trois cartes, **un lien vers la masterclass** (bandeau vert clair) : titre « Masterclass
« Négocier son salaire » », texte « Décodez une offre, répondez aux objections du recruteur et
entraînez-vous face à Rebond IA. », bouton « Suivre la masterclass ». Lien relatif
`/app/learn/entretien/negociation/nego-intro` : un visiteur sans compte passe par la connexion
puis arrive sur la masterclass. Événement PostHog `salary_lead_negotiation_masterclass_clicked`
(`{ locked }` dans le rapport, `{ from: "landing" }` sur l'accueil).

Sans compte : les textes restent visibles, **les montants sont floutés**, le lien reste actif.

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
- Le bloc « Trois conseils pour négocier votre salaire » apparaît après les atouts, avec les bons
  montants (avec compte) ou floutés (sans compte). Pour un développeur, le conseil 2 est « Négociez
  le fixe avant les avantages ». La section « Prétentions salariales : comment négocier son salaire » apparaît
  sur l'accueil entre les critères et les sources.
- Contrôle de cohérence : pour un directeur commercial senior en région, la fourchette fixe
  tourne autour de 70-80 k€, avec une ligne « variable habituel » d'environ +15 k€. Pour un
  développeur, aucune ligne de variable ne s'affiche.

### 3. Mettre en ligne

Commit sur `main`, avec ce message :

```
Estimation de salaire : grille Apec 2026, variable habituel, conseils de négociation, textes revus
```

Les rapports déjà calculés (gardés 1 h) s'affichent sans la ligne du variable : c'est prévu,
le champ est facultatif.

---

## Historique de ce dépôt

- 12/11/2026 : première livraison (salaire + RIASEC), par patch.
- 13/11 → 06/12/2026 : dossier `code/` complet lu par l'Agent Replit ; RIASEC puis l'estimation
  de salaire mis en ligne.
- 15/12/2026 : cette mise à jour (Apec, variable, textes).
