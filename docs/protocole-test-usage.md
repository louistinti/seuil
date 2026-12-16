# Protocole de test d'usage : traiter la file des exceptions

Prototype `/app` de Seuil. Données et entreprise fictives. Ce protocole est prêt à lancer, il n'a pas encore été mené : aucun résultat ici.

## Ce qu'on veut savoir

1. La personne traite-t-elle toute la file sans aide ?
2. Comprend-elle pourquoi les règles n'ont pas tranché ?
3. Lit-elle les faits avant de décider, ou suit-elle le bouton le plus visible (biais d'automatisation) ?
4. Le motif écrit, demandé pour toute décision que les règles n'ont pas tranchée (règle 4), est-il compris comme une trace utile ou comme une formalité ?

## Participants

3 à 5 personnes qui décident ou préparent des décisions de crédit client : credit manager, comptable client, administration des ventes (ADV). Au moins une personne de chaque côté, finance et ADV.

Critère d'entrée : avoir, dans les 12 derniers mois, accepté, refusé ou fait remonter une commande pour une raison d'encours ou de retard. Écarter les personnes qui ont déjà vu le prototype.

Avec 3 à 5 personnes, le test montre des problèmes, il ne mesure pas une population. Présenter des nombres (« 2 personnes sur 4 »), jamais de pourcentages.

## Matériel

- Un ordinateur, fenêtre de 1440 px de large, sur `/app/exceptions`.
- Avant chaque passage : « Réinitialiser la démo » en pied de page. Vérifier que la file montre 3 demandes.
- Enregistrement de l'écran et de la voix, avec accord écrit. Sans accord : notes seulement.
- Durée : 30 minutes par personne.

Noter l'appareil utilisé. Un passage sur téléphone (390 px) est utile si la personne est en ADV ou sur le terrain.

## Déroulé et script

### 1. Accueil (3 min)

> « Merci d'être là. On teste un prototype, pas vous. L'entreprise, les clients et les montants sont inventés, et rien n'est envoyé. Dites à voix haute ce que vous regardez et ce que vous vous demandez. Je ne répondrai pas toujours à vos questions pendant l'exercice, pour voir ce que l'écran explique seul. »

### 2. Contexte (5 min)

- « Racontez-moi la dernière commande que vous avez dû bloquer ou faire valider. Que s'est-il passé ? »
- « Sur quoi vous êtes-vous appuyé pour décider ? »
- « Qu'est-ce qui restait comme trace ensuite ? »

Ne pas présenter Seuil ni demander si l'idée plaît.

### 3. Tâche (12 min)

Lire la consigne, puis la laisser par écrit :

> « Vous arrivez le matin. Des commandes attendent une décision. Traitez la file jusqu'au bout, comme vous le feriez dans votre travail. Dites-moi quand vous avez terminé. »

Ne pas citer les boutons, les règles ni le motif. N'aider qu'après 2 minutes de blocage, et le noter.

### 4. Retour sur les décisions (7 min)

Montrer le journal (`/app/journal`) :

- « Pour cette demande, pourquoi l'outil vous l'a-t-il envoyée ? »
- « Qu'avez-vous regardé avant de choisir ? »
- « Ici, l'outil vous a demandé d'écrire. Qu'avez-vous pensé à ce moment ? » (si un motif a été demandé)
- « Dans six mois, quelqu'un conteste cette décision. Que trouve-t-il ici, que lui manque-t-il ? »

### 5. Clôture (3 min)

- « Qu'est-ce qui vous aurait empêché d'utiliser cet écran ce matin ? »
- Remercier, rappeler l'usage de l'enregistrement et sa date de suppression.

## Mesures

| Mesure | Comment la relever | Repère |
|---|---|---|
| Réussite | La file est vide, sans aide | oui, avec aide, non |
| Temps | De la fin de la consigne à « j'ai terminé » | en secondes, et par demande (heures du journal) |
| Erreurs | Décision que la personne dit ensuite ne pas avoir voulue, ou action sur la mauvaise demande | nombre et description |
| Lecture avant décision | La personne cite au moins un fait ou la règle avant de cliquer | oui ou non, par demande |
| Motifs écrits | Journal | qualité : précis, vague, remplissage |
| Décisions contre la règle | Journal, filtre « Contre la règle ». Dans cette file : un refus d'Orvelle | nombre, avec motif |
| Décisions abandonnées au motif | « Annuler » ou Échap dans la saisie du motif | nombre, et raison dite |
| Compréhension | Réponse à « pourquoi l'outil vous l'a-t-il envoyée ? » | juste, partielle, fausse |

L'outil ne laisse pas passer sans motif une décision contre la règle, ni une décision en règle 4 : « sans motif » se lit donc dans les abandons et dans les motifs de remplissage (« ok ok ok ok »).

## Grille par participant

| | Fonderie Brévanne | Scierie du Haut-Lauzet | Groupe Orvelle |
|---|---|---|---|
| Décision | | | |
| Fait ou règle cité avant le clic | | | |
| Motif demandé, texte | | | |
| Temps | | | |
| Hésitation ou erreur | | | |
| Raison de l'envoi, comprise | | | |

Participant (code, pas de nom) : . Fonction : . Appareil : . File terminée : oui, avec aide, non. Temps total : .

## Lecture des résultats

- Un problème vu chez 2 personnes ou plus est à corriger avant d'ajouter quoi que ce soit.
- Si une personne accepte Orvelle sans citer un fait, revoir le bouton « Accepter » en accent de la règle 3.
- Si une personne change de choix pour éviter d'écrire, le motif pèse sur la décision : revoir où il est demandé.
- Si les motifs sont du remplissage, la demande de motif gêne sans protéger : revoir sa place ou sa question avant d'allonger le minimum.
- Écrire séparément ce qui a été observé et ce qu'on en déduit.

## À décider avant de lancer

- Mener ou non ce test, avec qui, et sous quelle forme (en personne ou à distance).
- Durée de conservation des enregistrements.
