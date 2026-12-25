---
paths:
  - "src/components/Simulateur.astro"
  - "src/components/RedacteurRegle.astro"
  - "src/lib/simulateur*.ts"
  - "src/lib/regle-langage-naturel*.ts"
  - "src/data/**"
---

# Simulateur de décision

- Implémenter le moteur de règles comme une fonction pure, séparée de l'interface.
- Écrire les tests à partir de `cas_attendus` et `cas_aux_bornes` de `simulateur.json`. Tous doivent passer.
- Comparer en entiers : `total × 100 > limite × 110`, et non `total > limite × 1,10`.
- Les règles s'appliquent dans l'ordre, la première qui correspond décide.
- Libellés de résultat, sans variante : Acceptée, Refusée, Envoyée à l'analyste.
- Le champ « Autre montant » accepte un entier strictement positif. Sinon, message : « Saisissez un montant en chiffres. »
- Quand encours + commande dépasse la limite, ne pas afficher de pourcentage : afficher « Dépasse la limite de X € ». Le bloc règle indique la condition qui a échoué (par exemple, pour Valdorre à 67 601 € : couverture de 200 000 € inférieure à 250 001 €). Ajouter ce cas aux tests.

## Copies dans l'app

`simulateur.ts`, `regle-langage-naturel.ts` et les JSON de `src/data/` existent aussi dans l'app, où ils ont évolué. Une modification ici n'y change rien. Si un seuil, un client ou une règle change, dire dans la réponse que l'app affiche encore l'ancienne valeur, sans aller la lire ni la modifier.
