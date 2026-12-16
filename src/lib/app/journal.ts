// Journal d'audit : qui, quand, quelle demande, quelle recommandation, quelle règle, quelle décision, quel motif.
// Le journal est la seule source d'état : la file, les compteurs et les fiches en sont déduits.
import type { NumeroRegle, Resultat } from '../simulateur';
import type { Demande } from './donnees';

export interface EntreeDecision {
  type: 'decision';
  id: string;
  /** Date ISO. */
  quand: string;
  auteur: string;
  demande: string;
  client: string;
  montant: number;
  /** Ce que les règles avaient produit. */
  recommandation: Resultat;
  regle: NumeroRegle;
  conditions: string[];
  /** Ce que la personne a décidé. */
  decision: Resultat;
  /** La décision va contre ce que la règle a établi. Dans ce cas, le motif est toujours présent. */
  contredit: boolean;
  motif: string | null;
}

export interface EntreeRegle {
  type: 'regle';
  id: string;
  quand: string;
  auteur: string;
  action: 'Brouillon enregistré' | 'Validation demandée';
  /** La règle en toutes lettres au moment de l'action. */
  texte: string;
}

export type Entree = EntreeDecision | EntreeRegle;

export const MOTIF_MIN = 10;
export const ERREUR_MOTIF = `Écrivez un motif d'au moins ${MOTIF_MIN} caractères.`;

/**
 * Choix qui va contre ce que la règle a établi (docs/politique-credit.md, « Ce que fait l'analyste »).
 * Règles 1 et 2 : tout choix différent du résultat. Règle 3, dépassement couvert et sans retard : refuser.
 * Règle 4, une condition en cause : accepter.
 */
export function motifRequis(regle: NumeroRegle, choix: Resultat): boolean {
  if (regle === 1) return choix !== 'Refusée';
  if (regle === 2) return choix !== 'Acceptée';
  if (regle === 3) return choix === 'Refusée';
  return choix === 'Acceptée';
}

/** Motif nettoyé, ou null s'il est trop court. */
export function lireMotif(saisie: string): string | null {
  const motif = saisie.replace(/\s+/g, ' ').trim();
  return motif.length >= MOTIF_MIN ? motif : null;
}

/** Crée l'entrée d'une décision. Refuse une décision qui contredit la règle sans motif écrit. */
export function entreeDecision(demande: Demande, choix: Resultat, saisie: string, auteur: string, quand: Date): EntreeDecision {
  const { decision: d } = demande;
  const contredit = motifRequis(d.regle, choix);
  const motif = lireMotif(saisie);
  if (contredit && motif === null) throw new Error(ERREUR_MOTIF);
  return {
    type: 'decision',
    id: `${demande.id}-${quand.getTime()}`,
    quand: quand.toISOString(),
    auteur,
    demande: demande.id,
    client: demande.client.nom,
    montant: demande.montant,
    recommandation: d.resultat,
    regle: d.regle,
    conditions: d.conditionsEchouees,
    decision: choix,
    contredit,
    motif,
  };
}

export function entreeRegle(action: EntreeRegle['action'], texte: string, auteur: string, quand: Date): EntreeRegle {
  return { type: 'regle', id: `regle-${quand.getTime()}`, quand: quand.toISOString(), auteur, action, texte };
}

/** Dernière décision prise par une personne sur une demande. */
export function derniereDecision(journal: Entree[], demande: string): EntreeDecision | undefined {
  return journal.findLast((e): e is EntreeDecision => e.type === 'decision' && e.demande === demande);
}

const FORMAT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** « 16 décembre 2026 à 14:32 ». */
export const moment = (iso: string) => FORMAT.format(new Date(iso));
