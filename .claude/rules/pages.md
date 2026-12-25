---
paths:
  - "src/pages/**"
  - "src/layouts/**"
  - "src/components/**"
  - "src/styles/**"
---

# Pages et composants

## Thèmes

- Le site est clair (`:root`).
- Tout ce qui montre le produit est sombre : poser `data-theme="produit"` sur le conteneur (simulateur, captures d'écran, panneaux de données, bandeau d'appel à l'action).

## Sections de page

Chaque page est une suite de sections typées : hero, problème, bénéfices par rôle, étapes, bloc fonctionnalité, intégrations, témoignage, tarifs, FAQ, appel à l'action. Une section correspond à un composant Astro et à un schéma de contenu.

## Accessibilité et responsive

- Contrastes conformes WCAG AA.
- Cibles tactiles de 44 px minimum sur mobile, 8 px entre deux cibles, bouton principal en pleine largeur.
- Focus visible partout : contour de 2 px `--color-focus-ring`, décalé de 2 px.
- Les états sont toujours portés par une icône et un libellé, jamais par la couleur seule.
- Montants et pourcentages en Geist avec `font-variant-numeric: tabular-nums`. Pourcentages calculés avec une décimale, jusqu'à la limite incluse.
- Sur mobile, les tableaux deviennent des cartes empilées, sans défilement horizontal.

## Formulaire de démo

Le formulaire de démo n'envoie rien et l'indique : « Formulaire de démonstration : rien n'est envoyé. »

## Ce qui n'est pas dessiné

Menu mobile ouvert, survols autres que celui du bouton principal, états désactivés autres que celui du bouton principal, envoi et confirmation du formulaire, FAQ repliable, largeurs entre 390 et 1440 px. Pour chacun, proposer une solution cohérente avec `composants.md` et la signaler, ou demander.
