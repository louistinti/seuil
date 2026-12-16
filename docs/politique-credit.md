# Politique de crédit

Données et entreprise fictives. Ce document décrit la politique appliquée par `decider()` (`src/lib/simulateur.ts`). Les valeurs viennent de `src/data/simulateur.json`, qui fait foi. Chaque écran affiche ce que cette table produit, aucun écran ne décide.

## Table de décision

Politique de résultat **FIRST** : les règles sont lues dans l'ordre. Plusieurs peuvent correspondre, seule la première décide.

| Ordre | Encours après commande | Retard en cours | Pire retard sur 12 mois | Couverture d'assurance-crédit | Résultat | Priorité |
|---|---|---|---|---|---|---|
| 1a | > limite + 10 % | indifférent | indifférent | indifférent | Refusée | sans objet |
| 1b | indifférent | > 60 jours | indifférent | indifférent | Refusée | sans objet |
| 2 | ≤ limite | 0 jour | ≤ 30 jours | indifférent | Acceptée | sans objet |
| 3 | > limite et ≤ limite + 10 % | 0 jour | indifférent | ≥ encours après commande | Envoyée à l'analyste | normale |
| 4 | tous les autres cas | | | | Envoyée à l'analyste | haute |

### Entrées

| Entrée | Définition | Domaine |
|---|---|---|
| Encours après commande | encours + montant de la commande | entier, en euros |
| Limite | limite de crédit du client | entier strictement positif, ou absente (`null`) pour un nouveau client |
| Retard en cours | jours de retard d'une facture échue et non payée aujourd'hui | entier ≥ 0 |
| Pire retard sur 12 mois | pire retard constaté sur les factures réglées au cours des 12 derniers mois | entier ≥ 0 |
| Couverture d'assurance-crédit | montant garanti par l'assureur | entier ≥ 0, en euros |

Un encours négatif (avoir) est hors du domaine : aucune règle ne le prévoit.

### Nouveau client, sans limite

Une limite absente veut dire qu'aucune limite n'a jamais été fixée. Une limite retirée vaut 0, et la règle 1 refuse.

Sans limite, les règles 2 et 3 ne peuvent pas être vérifiées. Seul le retard peut encore déclencher la règle 1 : au-delà de 60 jours, la demande est refusée. Sinon, la règle 4 l'envoie à l'analyste en priorité haute. Rien n'est comparé à la limite : l'usage affiche « Limite à fixer », sans pourcentage ni dépassement.

### Motif

Toute décision cite sa règle. Toute décision autre qu'une acceptation cite aussi les conditions en cause.

| Règle | Conditions citées |
|---|---|
| 1 | Encours après commande supérieur à la limite + 10 %, retard en cours au-delà de 60 jours |
| 2 | aucune |
| 3 | Encours après commande supérieur à la limite |
| 4, au-delà de la limite | Couverture inférieure à l'encours après commande, retard en cours |
| 4, dans la limite | Retard en cours, pire retard au-delà de 30 jours |
| 4, sans limite | « Nouveau client, sans historique », puis retard en cours et pire retard s'il y en a |

### Bornes

- Les comparaisons se font en entiers : `total × 100 > limite × 110`, jamais `total > limite × 1,10`.
- À la limite exacte, la commande passe. À la limite + 10 % exacte, elle n'est pas refusée.
- 60 jours de retard ne déclenchent pas le refus, 61 jours si.
- Au-delà de la limite, aucun pourcentage : « Dépasse la limite de X € ».

## Ce que fait l'analyste

L'analyste choisit librement. Certains choix demandent un **motif écrit**, gardé au journal d'audit : ceux qui vont contre ce que la règle a établi, et tous ceux de la règle 4, où les règles n'ont pas tranché. L'écran l'annonce avant le clic.

En règle 4, il n'y a pas de recommandation : l'écran ne met aucun choix en avant, et le journal écrit « Aucune, les règles n'ont pas tranché ».

| Règle | Ce que la règle a établi | Choix qui demande un motif |
|---|---|---|
| 1 | La commande est refusée | Accepter, envoyer à l'analyste |
| 2 | La commande est acceptée | Refuser, envoyer à l'analyste |
| 3 | Le dépassement est couvert, sans retard en cours | Refuser |
| 4 | Rien : au moins une condition est en cause, la décision revient à une personne | Accepter, refuser |

La table est définie à un seul endroit, `politique.motif_requis` dans `src/data/app.json`. La ligne de la règle 3 est une proposition, à confirmer.

## Taux de traitement de bout en bout

Part des demandes reçues qui sont tranchées par les règles 1 et 2, sans renvoi à l'analyste.

`taux = demandes tranchées par les règles 1 et 2 ÷ demandes reçues`

Avec les 5 demandes de `src/data/app.json` : 2 ÷ 5 = 40,0 %. Ce chiffre est fictif, l'écran le dit. Une demande acceptée par la règle 2 mais envoyée à l'analyste depuis la fiche client sort du numérateur.

## Vérification

- `src/lib/simulateur.test.ts` : cas attendus et cas aux bornes de `simulateur.json`.
- `src/lib/simulateur.proprietes.test.ts` : tests par propriétés (fast-check), 5 000 tirages chacun, dont une partie placée à 2 € des bornes.

| Propriété | Résultat |
|---|---|
| Le résultat est l'un des trois libellés | tient |
| Au-delà de la limite, aucun pourcentage | tient |
| Toute décision cite une règle de 1 à 4 | tient |
| Sans limite, règle 1 ou 4, jamais de pourcentage ni de dépassement | tient |
| Augmenter la commande ne transforme jamais un refus en acceptation | tient |
| Les comparaisons sont exactes sur de grands montants | tient tant que `limite × 110` reste un entier sûr, soit une limite de 81 000 milliards d'euros |

**Limite connue du moteur.** Au-delà de ce montant, les produits ne sont plus des entiers sûrs et une comparaison peut se tromper d'un euro à la borne (constaté vers 8 × 10¹⁵). `lireMontant()` refuse déjà une commande au-delà de 9 007 milliards d'euros. Cette limite n'est pas corrigée dans le moteur.

**Arrondi.** L'usage est arrondi au dixième : 249 999 € sur 250 000 € s'affichent « 100,0 % », comme la limite exacte. La décision n'est pas touchée, elle compare des euros.
