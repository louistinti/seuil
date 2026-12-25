---
paths:
  - "content/**"
  - "studio/**"
  - "scripts/**"
  - "src/lib/contenu.ts"
  - "src/components/sections/Tarifs.astro"
  - "src/components/LigneSource.astro"
---

# Contenu et Sanity

## D'où vient un texte

- En ligne, le site lit Sanity. `content/pages.json` est le contenu de départ, utilisé hors ligne : modifier ce seul fichier ne change pas le site en ligne, et un texte modifié dans le Studio n'y est pas.
- Un texte se change dans le Studio, à la main, ou par une migration : copier la plus récente de `scripts/migrations/`, l'ajouter aux scripts de `package.json`, puis `-- --local` pour mettre à jour `content/pages.json`.
- Une migration lancée sans `--essai` ni `--local` écrit dans les documents publiés, et le webhook remet le site en ligne. Toujours montrer le résultat de `--essai` et attendre l'accord avant.
- `npm run seed` remplace les documents de Sanity par `content/pages.json`, y compris ce qui a été modifié dans le Studio. Même règle : `--essai`, puis l'accord.
- Un nouveau champ va dans le schéma (`studio/schemas/`), dans `src/lib/types.ts` et dans le composant de la section.

## Prix et faits

- Les prix et seuils des formules ne sont plus des emplacements : ils sont remplis et sourcés sur la page Tarifs, avec une ligne de source liée sous les cartes (prix calés sur ceux de LeanPay publiés par le comparateur La Fabrique du Net (relevé du 28 septembre 2026), LeanPay ne les affichant pas sur son site ; seuil de 50 M€ selon la définition de la PME par l'INSEE). Toute modification future d'un prix ou d'un seuil doit garder sa ligne de source, à jour (source, date du relevé) ; Sanity refuse la publication d'un prix sans ligne de source.
- Les faits internes à l'entreprise fictive (délai de réponse, durée de démonstration, hébergement, SSO, audit de sécurité) sont remplis dans Sanity. Aucune certification réelle n'est citée.
