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

### 2. Vérifier

- `npm run check` : aucune erreur.
- `npm run test:salary-lead` : tout passe, sauf deux échecs **qui existent déjà sur `main`** et
  ne viennent pas de ce paquet :
  - `serverPublicPages.test.ts` › « preserves all pre-refactor metadata… » (pages `/cv/...`) ;
  - `salaryLeadRoutes.test.ts`, qui a besoin d'une base de données de test.
- Faire une estimation avec un vrai CV et comparer l'accueil et le résultat aux captures, en
  1280 px et en 390 px. Seuls les montants peuvent différer.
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
