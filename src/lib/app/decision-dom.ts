// Choix d'une décision dans un panneau : boutons, motif demandé quand la politique l'exige, entrée au journal.
// Partagé par la file des exceptions et la fiche client.
import type { Resultat } from '../simulateur';
import { typo } from '../typo';
import { demandeParId, utilisateur } from './donnees';
import { entreeDecision, lireMotif, motifRequis, type EntreeDecision } from './journal';
import { ajouter } from './stockage';

const CONFIRMER: Record<Resultat, string> = {
  Acceptée: "Confirmer l'acceptation",
  Refusée: 'Confirmer le refus',
  "Envoyée à l'analyste": "Confirmer l'envoi à l'analyste",
};

/** Pourquoi un motif est demandé : la phrase rappelle ce que la règle a établi, ou qu'aucune n'a tranché. */
function aide(id: string, choix: Resultat): string {
  const { decision: d } = demandeParId(id);
  const fin = "Votre motif sera inscrit au journal d'audit.";
  if (d.regle === 4) return `Les règles n'ont pas tranché. En cause : ${d.conditionsEchouees.join(', ').toLowerCase()}. ${fin}`;
  if (d.regle === 3) return `Vous refusez un dépassement couvert par l'assurance-crédit, sans retard en cours. ${fin}`;
  return `Vous contredisez la règle ${d.regle}, qui donne « ${d.resultat} » et non « ${choix} ». ${fin}`;
}

/** Branche les boutons `data-choix` d'un panneau. `apres` reçoit l'entrée une fois la décision inscrite au journal. */
export function brancherDecision(panneau: HTMLElement, id: string, apres: (entree: EntreeDecision) => void) {
  const zone = panneau.querySelector<HTMLElement>('[data-choix-zone]')!;
  const form = panneau.querySelector<HTMLFormElement>('[data-motif]')!;
  const champ = form.querySelector('textarea')!;
  const erreur = form.querySelector<HTMLElement>('[data-motif-erreur]')!;
  let origine: HTMLButtonElement | null = null;

  const signaler = (enErreur: boolean) => {
    erreur.hidden = !enErreur;
    champ.toggleAttribute('aria-invalid', enErreur);
    if (enErreur) champ.setAttribute('aria-invalid', 'true');
  };

  const fermer = () => {
    form.hidden = true;
    zone.hidden = false;
    champ.value = '';
    signaler(false);
  };

  const decider = (choix: Resultat, motif: string) => {
    const entree = entreeDecision(demandeParId(id), choix, motif, utilisateur.nom, new Date());
    fermer();
    ajouter(entree);
    apres(entree);
  };

  zone.addEventListener('click', (e) => {
    const bouton = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-choix]');
    if (!bouton) return;
    const choix = bouton.dataset.choix as Resultat;
    if (!motifRequis(demandeParId(id).decision.regle, choix)) {
      decider(choix, '');
      return;
    }
    origine = bouton;
    form.dataset.pour = choix;
    form.querySelector('[data-motif-aide]')!.textContent = typo(aide(id, choix));
    form.querySelector('[data-motif-confirmer]')!.textContent = CONFIRMER[choix];
    zone.hidden = true;
    form.hidden = false;
    champ.focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (lireMotif(champ.value) === null) {
      signaler(true);
      champ.focus();
      return;
    }
    decider(form.dataset.pour as Resultat, champ.value);
  });

  champ.addEventListener('input', () => {
    if (!erreur.hidden && lireMotif(champ.value) !== null) signaler(false);
  });

  const annuler = () => {
    fermer();
    origine?.focus();
  };
  form.querySelector('[data-motif-annuler]')!.addEventListener('click', annuler);
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') annuler();
  });
}
