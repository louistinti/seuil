// État de la démo, gardé dans le navigateur : le journal et le brouillon de règle. Rien n'est envoyé.
// localStorage sert seulement à retrouver les décisions après un rechargement. S'il est refusé, l'état reste en mémoire.
import redacteur from '../../data/regles-langage-naturel.json';
import simulateur from '../../data/simulateur.json';
import type { RegleBrouillon } from '../regle-langage-naturel';
import type { Entree } from './journal';

export interface EtatDemo {
  version: 1;
  journal: Entree[];
  brouillon: RegleBrouillon | null;
}

export const CLE = 'seuil-demo';
const VIDE: EtatDemo = { version: 1, journal: [], brouillon: null };

const texte = (v: unknown): v is string => typeof v === 'string';
const resultat = (v: unknown) => texte(v) && simulateur.meta.libelles_resultats.includes(v);

const { mesures, comparaisons, seuils, conditions_nulles: nulles } = redacteur.vocabulaire;
const SEUILS: Record<string, object> = seuils;

/** Condition écrite avec le vocabulaire du rédacteur : sinon, elle ne pourrait ni s'afficher ni être testée. */
function conditionLisible(c: unknown): boolean {
  const x = (c ?? {}) as Record<string, unknown>;
  if (!texte(x.mesure) || !Object.hasOwn(mesures, x.mesure) || x.mesure === 'a_preciser') return false;
  if (x.comparaison === 'nul') return Object.hasOwn(nulles, x.mesure);
  const unite = mesures[x.mesure as keyof typeof mesures].unite;
  return texte(x.comparaison) && Object.hasOwn(comparaisons, x.comparaison) && texte(x.seuil) && Object.hasOwn(SEUILS[unite], x.seuil);
}

function brouillonLisible(b: unknown): b is RegleBrouillon {
  const x = (b ?? {}) as Record<string, unknown>;
  return resultat(x.resultat) && Array.isArray(x.conditions) && x.conditions.length > 0 && x.conditions.every(conditionLisible);
}

function entreeLisible(e: unknown): e is Entree {
  if (typeof e !== 'object' || e === null) return false;
  const x = e as Record<string, unknown>;
  if (!texte(x.id) || !texte(x.auteur) || !texte(x.quand) || Number.isNaN(Date.parse(x.quand))) return false;
  if (x.type === 'regle') return texte(x.action) && texte(x.texte);
  return x.type === 'decision' && texte(x.demande) && texte(x.client) && resultat(x.decision) && (x.recommandation === null || resultat(x.recommandation))
    && typeof x.montant === 'number' && [1, 2, 3, 4].includes(x.regle as number) && Array.isArray(x.conditions)
    && (x.motif === null || texte(x.motif));
}

/** Relit un état enregistré. Tout ce qui n'est pas reconnu est ignoré : la démo repart d'un état sain. */
export function relire(json: string | null): EtatDemo {
  if (!json) return VIDE;
  try {
    const lu = JSON.parse(json) as Partial<EtatDemo> | null;
    if (lu?.version !== 1 || !Array.isArray(lu.journal)) return VIDE;
    return { version: 1, journal: lu.journal.filter(entreeLisible), brouillon: brouillonLisible(lu.brouillon) ? lu.brouillon : null };
  } catch {
    return VIDE;
  }
}

let etat: EtatDemo | undefined;
const abonnes = new Set<(e: EtatDemo) => void>();

export function lireEtat(): EtatDemo {
  if (!etat) {
    let brut: string | null = null;
    try {
      brut = localStorage.getItem(CLE);
    } catch {
      // Stockage refusé par le navigateur : l'état vit en mémoire.
    }
    etat = relire(brut);
  }
  return etat;
}

function ecrire(nouvel: EtatDemo) {
  etat = nouvel;
  try {
    if (nouvel === VIDE) localStorage.removeItem(CLE);
    else localStorage.setItem(CLE, JSON.stringify(nouvel));
  } catch {
    // Même chose : la décision reste valable jusqu'au prochain rechargement.
  }
  abonnes.forEach((f) => f(nouvel));
}

export const ajouter = (entree: Entree) => ecrire({ ...lireEtat(), journal: [...lireEtat().journal, entree] });
export const garderBrouillon = (brouillon: RegleBrouillon | null) => ecrire({ ...lireEtat(), brouillon });
export const reinitialiser = () => ecrire(VIDE);

/** Appelle `f` tout de suite, puis à chaque changement, y compris fait dans un autre onglet. */
export function suivre(f: (e: EtatDemo) => void) {
  abonnes.add(f);
  f(lireEtat());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== CLE && e.key !== null) return;
    etat = relire(e.newValue);
    abonnes.forEach((f) => f(etat!));
  });
}
