// File des exceptions : quelles demandes attendent une personne, dans quel ordre, et les compteurs.
// Fonctions pures, déduites des demandes et du journal. Aucune règle de décision ici : elles sont dans decider().
import { affichageUsage, euros, pourcentage, type Decision } from '../simulateur';
import { demandes as toutesLesDemandes, type Demande } from './donnees';
import { derniereDecision, type Entree } from './journal';

export type Filtre = 'toutes' | 'haute' | 'groupes';

const ENVOYEE = "Envoyée à l'analyste";

/** Renvoyée par une personne depuis la fiche client, alors que les règles avaient tranché. */
export const renvoyee = (demande: Demande, journal: Entree[]) =>
  demande.decision.resultat !== ENVOYEE && derniereDecision(journal, demande.id)?.decision === ENVOYEE;

/** Une demande attend si la dernière décision, des règles ou d'une personne, est « Envoyée à l'analyste ». */
const enAttente = (demande: Demande, journal: Entree[]) =>
  (derniereDecision(journal, demande.id)?.decision ?? demande.decision.resultat) === ENVOYEE;

/** Tri : priorité, puis montant décroissant. */
const trier = (a: Demande, b: Demande) =>
  Number(b.decision.priorite === 'haute') - Number(a.decision.priorite === 'haute') || b.montant - a.montant;

export function file(journal: Entree[], demandes: Demande[] = toutesLesDemandes): Demande[] {
  return demandes.filter((d) => enAttente(d, journal)).sort(trier);
}

export function correspond(demande: Demande, filtre: Filtre): boolean {
  if (filtre === 'haute') return demande.decision.priorite === 'haute';
  if (filtre === 'groupes') return demande.entites.length > 0;
  return true;
}

export function compteurs(enFile: Demande[]): Record<Filtre, number> {
  const compter = (f: Filtre) => enFile.filter((d) => correspond(d, f)).length;
  return { toutes: compter('toutes'), haute: compter('haute'), groupes: compter('groupes') };
}

const sansAccent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Recherche par nom de client, sans tenir compte de la casse ni des accents. */
export const trouve = (nom: string, recherche: string) => sansAccent(nom).includes(sansAccent(recherche));

/** « 3 demandes que les règles n'ont pas tranchées », et celles renvoyées depuis une fiche client. */
export function resumeFile(enFile: Demande[], journal: Entree[]): string {
  const renvoyees = enFile.filter((d) => renvoyee(d, journal)).length;
  const regles = enFile.length - renvoyees;
  const s = (n: number) => (n > 1 ? 's' : '');
  const parties: string[] = [];
  if (regles > 0 || renvoyees === 0) {
    parties.push(regles === 0 ? 'Aucune demande en attente' : `${regles} demande${s(regles)} que les règles n'ont pas tranchée${s(regles)}`);
  }
  if (renvoyees > 0) parties.push(`${renvoyees} demande${s(renvoyees)} renvoyée${s(renvoyees)} depuis une fiche client`);
  return parties.join(', ');
}

export interface Taux {
  tranchees: number;
  recues: number;
  affichage: string;
}

/** Taux de traitement de bout en bout : demandes tranchées par les règles 1 et 2, sans renvoi à l'analyste ÷ demandes reçues. */
export function tauxBoutEnBout(journal: Entree[], demandes: Demande[] = toutesLesDemandes): Taux {
  const tranchees = demandes.filter((d) => d.decision.regle <= 2 && !journal.some((e) => e.type === 'decision' && e.demande === d.id && e.decision === ENVOYEE)).length;
  const recues = demandes.length;
  return { tranchees, recues, affichage: recues === 0 ? 'Sans objet' : pourcentage(Math.round((tranchees * 1000) / recues)) };
}

// Libellés d'une demande ---------------------------------------------------------------------------------

/** Motif court de la ligne, après le nom de la règle. Les faits viennent du moteur. */
export function motifCourt(d: Decision): string {
  if (d.regle === 2) return 'Dans la limite, sans retard';
  if (d.regle === 3) return "Dépassement couvert par l'assurance-crédit";
  return d.conditionsEchouees.join(', ');
}

/** « 85 500 € / 120 000 € », ou « 9 800 € / aucune limite ». */
export const apresSurLimite = (d: Decision) => `${euros(d.total)} / ${d.client.limite === null ? 'aucune limite' : euros(d.client.limite)}`;

const jours = (n: number) => (n === 0 ? 'Aucun' : `${n} jour${n > 1 ? 's' : ''}`);

export interface Fait {
  libelle: string;
  valeur: string;
}

/** Faits chiffrés du panneau « Demande sélectionnée ». */
export function faitsDemande({ client, decision: d, entites }: Demande): Fait[] {
  const groupe = entites.length > 0 ? ' du groupe' : '';
  return [
    { libelle: `Encours${groupe}`, valeur: euros(client.encours) },
    { libelle: 'Après commande', valeur: euros(d.total) },
    { libelle: `Limite${groupe}`, valeur: client.limite === null ? 'Aucune limite' : euros(client.limite) },
    { libelle: 'Usage de la limite', valeur: affichageUsage(d) },
    { libelle: 'Retard en cours', valeur: jours(client.retard_en_cours_jours) },
    { libelle: 'Pire retard sur 12 mois', valeur: client.limite === null ? 'Sans historique' : jours(client.pire_retard_12_mois_jours) },
    { libelle: "Couverture d'assurance-crédit", valeur: client.couverture_assurance_credit === 0 ? 'Aucune' : euros(client.couverture_assurance_credit) },
  ];
}
