// Éditeur de règles : les 4 règles en blocs et le test du brouillon de la règle 2.
// Vocabulaire, blocs et évaluation des conditions : ceux du rédacteur en langage naturel. Moteur : decider().
import data from '../../data/app.json';
import redacteur from '../../data/regles-langage-naturel.json';
import { blocs, modifier, regleVraie, type Bloc, type Condition, type RegleBrouillon } from '../regle-langage-naturel';
import { clients, decider, euros, regles, seuils, type Decision, type NumeroRegle, type Resultat } from '../simulateur';

const INSECABLE = ' ';
export const ORDRE_BROUILLON = data.regle_en_modification.ordre as NumeroRegle;
/** 2 : le brouillon remplace la règle 2, à sa place. 1 : il passe avant les 4 règles publiées, comme dans le rédacteur de la page Produit. */
export type PositionTest = 1 | 2;
export const POSITION_TEST = data.regle_en_modification.position_test as PositionTest;

/** La règle 2 publiée, écrite avec le vocabulaire du rédacteur. Un test vérifie qu'elle décide comme le moteur. */
export const reglePubliee: RegleBrouillon = {
  resultat: data.regle_en_modification.resultat as Resultat,
  conditions: data.regle_en_modification.conditions as Condition[],
};
export const CONDITIONS_PUBLIEES = reglePubliee.conditions.length;

/** Condition proposée par « Ajouter une condition ». */
const CONDITION_AJOUTEE: Condition = { mesure: 'retard_en_cours', comparaison: 'au_plus', seuil: 'j30' };
export const CONDITIONS_MAX = CONDITIONS_PUBLIEES + 2;

export const ajouterCondition = (r: RegleBrouillon): RegleBrouillon =>
  r.conditions.length >= CONDITIONS_MAX ? r : { ...r, conditions: [...r.conditions, { ...CONDITION_AJOUTEE }] };

/** Seules les conditions ajoutées se retirent : celles de la règle publiée se modifient. */
export const retirerCondition = (r: RegleBrouillon, index: number): RegleBrouillon =>
  index < CONDITIONS_PUBLIEES ? r : { ...r, conditions: r.conditions.filter((_, i) => i !== index) };

export { modifier };
export const identiques = (a: RegleBrouillon, b: RegleBrouillon) => JSON.stringify(a) === JSON.stringify(b);

/** Blocs du rédacteur. Sur une durée, « reste inférieur ou égal à » se lit « ne dépasse pas », comme sur la maquette. */
export function blocsRegle(r: RegleBrouillon): Bloc[] {
  const libelle = (valeur: string, defaut: string) => (valeur === 'au_plus' ? 'ne dépasse pas' : defaut);
  return blocs(r)
    .filter((b, i, tous) => !(b.type === 'mot' && i === tous.length - 1)) // « alors » : le résultat est dans l'en-tête
    .map((b) => {
      if (b.type !== 'bloc' || b.role !== 'comparaison' || r.conditions[b.index].mesure === 'total') return b;
      return { ...b, libelle: libelle(b.valeur, b.libelle), options: b.options.map((o) => ({ ...o, libelle: libelle(o.valeur, o.libelle) })) };
    });
}

/** La règle en toutes lettres, pour le journal. */
export const texteRegle = (r: RegleBrouillon) =>
  `Règle ${ORDRE_BROUILLON} : ${blocsRegle(r).map((b) => (b.type === 'bloc' ? b.libelle : b.texte)).join(' ')}, alors ${r.resultat}.`;

export interface MotRegle {
  texte: string;
  bloc: boolean;
}

/** Règles 1, 3 et 4 en blocs, en lecture seule. Les seuils viennent de simulateur.json. */
export function blocsLecture(ordre: NumeroRegle): MotRegle[] {
  const mot = (texte: string): MotRegle => ({ texte, bloc: false });
  const bloc = (texte: string): MotRegle => ({ texte, bloc: true });
  const pct = seuils.depassement_max_pct;
  if (ordre === 1) {
    const coefficient = ((100 + pct) / 100).toFixed(2).replace('.', ',');
    return [
      mot('Si'), bloc('encours + commande'), bloc('dépasse'), bloc(`la limite × ${coefficient}`),
      mot('ou si'), bloc('un retard en cours'), bloc('dépasse'), bloc(`${seuils.retard_en_cours_refus_jours}${INSECABLE}jours`),
    ];
  }
  if (ordre === 3) {
    return [
      mot('Si'), bloc('encours + commande'), bloc('dépasse la limite de'), bloc(`${pct}${INSECABLE}% au plus`),
      mot('et si'), bloc("la couverture d'assurance-crédit"), bloc('couvre'), bloc("l'encours après commande"),
      mot('et si'), bloc("aucun retard n'est en cours"),
    ];
  }
  if (ordre === 4) return [mot("Dans tous les autres cas, la demande part chez l'analyste en"), bloc('priorité haute')];
  return blocsRegle(reglePubliee).map((b) => ({ texte: b.type === 'bloc' ? b.libelle : b.texte, bloc: b.type === 'bloc' }));
}

/**
 * Règle qui décide avec le brouillon, selon sa position.
 * En position 1, il tranche avant tout ; sinon, les règles publiées s'appliquent telles quelles.
 * En position 2, il remplace la règle 2. Un refus de la règle 1 passe avant. Si la règle 2 publiée acceptait et que le brouillon ne correspond plus,
 * la commande est dans la limite : la règle 3 (au-delà de la limite) ne peut pas correspondre, c'est donc la règle 4.
 */
export function regleAvecBrouillon(brouillon: RegleBrouillon, d: Decision, position: PositionTest = POSITION_TEST): NumeroRegle {
  const correspond = regleVraie(brouillon, d.client, d.total);
  if (position === 1) return correspond ? ORDRE_BROUILLON : d.regle;
  if (d.regle === 1) return 1;
  if (correspond) return ORDRE_BROUILLON;
  return d.regle === ORDRE_BROUILLON ? 4 : d.regle;
}

const resultatRegle = (n: NumeroRegle) => regles.find((r) => r.ordre === n)!.resultat;
export const libelleRegle = (n: NumeroRegle) => (n === 4 ? 'par défaut' : `règle ${n}`);

export interface LigneBrouillon {
  id: string;
  client: string;
  commande: string;
  resultat: Resultat;
  regle: string;
  change: boolean;
  avant: string;
}

const commandes = redacteur.commandes_test as Record<string, number>;

export function testerBrouillon(brouillon: RegleBrouillon, position: PositionTest = POSITION_TEST): LigneBrouillon[] {
  return clients.map((client) => {
    const d = decider(client, commandes[client.id]);
    const n = regleAvecBrouillon(brouillon, d, position);
    return {
      id: client.id,
      client: client.nom,
      commande: euros(d.montant),
      resultat: resultatRegle(n),
      regle: libelleRegle(n),
      change: n !== d.regle,
      avant: `Avec les règles publiées : ${d.resultat.toLowerCase()}, ${libelleRegle(d.regle)}.`,
    };
  });
}

export function resumeTest(lignes: LigneBrouillon[]): string {
  const n = lignes.filter((l) => l.change).length;
  if (n === 0) return 'Aucune décision ne change par rapport aux règles publiées.';
  return `${n} décision${n > 1 ? 's' : ''} sur ${lignes.length} change${n > 1 ? 'nt' : ''} par rapport aux règles publiées.`;
}
