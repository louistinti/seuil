// Journal d'audit : qui, quand, quelle demande, quelle recommandation, quelle règle, quelle décision, quel motif.
// Le journal est la seule source d'état : la file, les compteurs et les fiches en sont déduits.
import data from '../../data/app.json';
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
  /** Ce que les règles recommandaient. null en règle 4 : elles n'ont pas tranché. */
  recommandation: Resultat | null;
  regle: NumeroRegle;
  conditions: string[];
  /** Ce que la personne a décidé. */
  decision: Resultat;
  /** La décision va contre ce que la règle a établi (règles 1 à 3). Dans ce cas, le motif est toujours présent. */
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

const MOTIF_REQUIS = data.politique.motif_requis as Record<`${NumeroRegle}`, Resultat[]>;

/**
 * Choix qui demande un motif écrit. La table est dans app.json (`politique`), décrite dans docs/politique-credit.md.
 * Règle 4 : les règles n'ont rien recommandé, le motif est demandé dans les deux sens.
 */
export const motifRequis = (regle: NumeroRegle, choix: Resultat): boolean => MOTIF_REQUIS[`${regle}`].includes(choix);

/** Motif nettoyé, ou null s'il est trop court. */
export function lireMotif(saisie: string): string | null {
  const motif = saisie.replace(/\s+/g, ' ').trim();
  return motif.length >= MOTIF_MIN ? motif : null;
}

const SI: Record<Resultat, string> = {
  Acceptée: 'si vous acceptez',
  Refusée: 'si vous refusez',
  "Envoyée à l'analyste": "si vous l'envoyez à l'analyste",
};
const ETABLI: Record<1 | 2 | 3, string> = {
  1: 'la règle 1 refuse cette commande',
  2: 'la règle 2 accepte cette commande',
  3: 'le dépassement est couvert, sans retard en cours',
};

/** À dire avant le clic : pour quels choix, parmi ceux proposés, un motif sera demandé, et pourquoi. null si aucun. */
export function annonceMotif(regle: NumeroRegle, choix: Resultat[]): string | null {
  const requis = choix.filter((c) => motifRequis(regle, c));
  if (requis.length === 0) return null;
  if (regle === 4) return "Les règles n'ont pas tranché. Un motif écrit sera demandé, que vous acceptiez ou refusiez.";
  return `Un motif écrit sera demandé ${requis.map((c) => SI[c]).join(' ou ')} : ${ETABLI[regle]}.`;
}

/** Crée l'entrée d'une décision. Refuse une décision qui demande un motif si celui-ci manque. */
export function entreeDecision(demande: Demande, choix: Resultat, saisie: string, auteur: string, quand: Date): EntreeDecision {
  const { decision: d } = demande;
  const requis = motifRequis(d.regle, choix);
  const motif = lireMotif(saisie);
  if (requis && motif === null) throw new Error(ERREUR_MOTIF);
  return {
    type: 'decision',
    id: `${demande.id}-${quand.getTime()}`,
    quand: quand.toISOString(),
    auteur,
    demande: demande.id,
    client: demande.client.nom,
    montant: demande.montant,
    recommandation: d.regle === 4 ? null : d.resultat,
    regle: d.regle,
    conditions: d.conditionsEchouees,
    decision: choix,
    contredit: requis && d.regle !== 4,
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
