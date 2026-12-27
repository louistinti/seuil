# Seuil, site de démonstration

Site marketing d'un SaaS B2B fictif, réalisé pour un portfolio de Product Designer. Six pages, chacune en desktop (1440 px) et mobile (390 px) : Accueil, Produit, Finance et credit management, Commerciaux et ADV, Tarifs, Demande de démo.

Ce repo contient le site, et lui seul. L'app est un autre projet (`louistinti/seuil-app`) : ne rien y modifier depuis ici.

## Lire seulement ce que la demande touche

1. Trouver la ligne de la demande dans la table et lire ses fichiers. Deux lignes concernées : les deux. Aucune : chercher dans `src/` et `content/pages.json` le texte visible à l'écran.
2. Suivre un import seulement si la modification en dépend. Ne pas parcourir le repo pour se faire une idée d'ensemble.
3. Modifier, puis lancer les tests de la ligne.
4. Après chaque modification, relire la ligne de la table et la corriger dans le même commit si elle n'est plus exacte : fichier ajouté, déplacé, renommé ou supprimé, nouvelle section, test ajouté ou déplacé. Même chose pour la règle de la partie, dans `.claude/rules/`.
5. À la fin, une seule fois : tous les contrôles (voir Commandes).

Un nom seul (`Capture`) est dans `src/components/`, `lib/` est `src/lib/`. `-g` est un filtre à ajouter à `npm run test:e2e --`.

| La demande porte sur | Lire | Tests |
|---|---|---|
| Texte, titre, prix, bouton d'une page | Grep sur le texte dans `content/pages.json`, puis `.claude/rules/contenu.md` | `npm test -- scripts` |
| Présentation d'une section | `src/components/sections/`, le fichier de la section seulement ; son type dans `lib/types.ts` | `-g "axe"` |
| Simulateur de l'accueil | `Simulateur`, `lib/simulateur.ts`, `src/data/simulateur.json` | `npm test -- simulateur`, `-g "simulateur"` |
| Règle en langage naturel (Produit) | `RedacteurRegle`, `lib/regle-langage-naturel.ts`, `src/data/regles-langage-naturel.json` | `npm test -- langage`, `-g "langage naturel"` |
| Panneaux Alertes et Portefeuille | `PanneauAlertes`, `PanneauPortefeuille`, `src/data/donnees-produit.json` | `-g "Données fictives"` |
| Captures du produit | `Capture`, `lib/images.ts`, `scripts/remplacer-captures.ts` | `npm test -- images captures` |
| Tarifs | `src/components/sections/Tarifs.astro`, `LigneSource` | `-g "tarifs"` |
| Formulaire de démo | `FormulaireDemo` | `-g "formulaire"` |
| Menu, pied de page, retour en haut | `Navigation`, `PiedDePage`, `RetourHaut` | `-g "menu"`, `-g "retour en haut"` |
| Référencement, image de partage | `src/layouts/Base.astro`, `lib/partage.ts`, `src/pages/sitemap.xml.ts` | `npm test -- partage`, `-g "partage"` |
| Champs et aperçus de Sanity | `studio/schemas/` ; dans `sections.ts`, seulement le bloc de la section | `npm --prefix studio run typecheck` |
| Lecture du contenu | `lib/contenu.ts`, `lib/types.ts` | `npm run build` |
| Couleurs, tailles, espacements | `src/styles/tokens.css`, `src/styles/base.css` | `-g "axe"` |
| Mise en ligne, Vercel, domaine | Section « Mise en ligne » de `README.md`, `vercel.json` | `npm run build` |
| Vérifications des pull requests (GitHub Actions) | `.github/workflows/tests.yml` | les mêmes commandes, en local |

**Ne pas lire, sauf si la demande en parle :**

- L'app : ni son repo, ni son dossier, ni sa version en ligne. Le site a ses propres copies du moteur et des données.
- `content/pages.json` en entier : Grep, puis lire autour.
- `composants.md` en entier. Une seule fiche : Grep sur `^### Capture produit` avec 9 lignes de contexte après (30 pour le rédacteur de règle).
- `scripts/migrations/` : déjà passées. La plus récente sert de modèle pour en écrire une.
- `content/captures/`.
- `package-lock.json` et `studio/package-lock.json` : bloqués dans `.claude/settings.json`.

Les règles propres à une partie sont dans `.claude/rules/` et se chargent à l'ouverture d'un de ses fichiers.

## Stack

- Framework : Astro (site statique)
- Langage : TypeScript
- Styles : CSS natif avec les variables de `tokens.css`, sans Tailwind
- Contenu : Sanity. Schémas calqués sur le tableau « Sections du CMS » de `composants.md`, champs obligatoires validés. Studio déployé séparément (`sanity deploy`), avec des aperçus lisibles par une personne non technique. Un script remplit Sanity à partir de `content/`.
- Publication : webhook Sanity vers le hook de déploiement. Une publication est en ligne en moins de 2 minutes.
- Composants interactifs côté client, en TypeScript sans framework : le simulateur de décision (logique et données dans `simulateur.json`, hors CMS) et le rédacteur de règle en langage naturel de la page Produit (phrases d'exemple, règles traduites et textes du panneau dans `regles-langage-naturel.json`, hors CMS ; ses règles sont évaluées par le moteur du simulateur, en première position). Sur le site, la traduction est simulée : seules les phrases d'exemple sont reconnues, et le dire.
- Tests : Vitest pour le moteur de décision, Playwright avec axe pour le clavier, le focus et les contrastes, dans les deux thèmes, à 390 et 1440 px.
- Polices : auto-hébergées via @fontsource (Urbanist, Geist, Geist Mono), aucun appel à Google Fonts.
- Gestionnaire de paquets : npm
- Repo : public, `louistinti/seuil`
- Hébergement : Vercel

Si un de ces choix pose problème, le signaler avant d'écrire du code plutôt que d'en changer en silence.

## Sources de vérité

- `tokens.css` et `tokens.json` : toutes les couleurs, tailles, espacements, rayons et ombres. Aucune valeur en dur dans les composants.
- `composants.md` : les composants partagés, leurs variantes, leurs états, leurs tokens et les sections qui les utilisent.
- `simulateur.json` : les clients, les 4 règles, les seuils et les résultats attendus.

## Règles de contenu

- Tous les textes en français. Jamais de tiret cadratin.
- Aucun chiffre de marché, témoignage ou logo client inventé : conserver les emplacements tels quels (« donnée sourcée à venir », « emplacement témoignage client », « emplacement logo client »).
- Aucun nom d'entreprise réelle dans les données fictives. Seule exception : une ligne de source, qui nomme et lie la source citée.
- Toute capture ou tout panneau de données porte l'étiquette « Données fictives ».
- Pied de page, sur toutes les pages : « Seuil est une entreprise fictive, conçue comme démonstration. »

## Commandes

- Développement : `npm run dev`
- Tests du moteur : `npm test`
- Tests d'accessibilité : `npm run test:e2e`
- Build : `npm run build`
