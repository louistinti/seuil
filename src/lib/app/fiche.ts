// Fiche client : chiffres déduits des données et vérifications de la règle 2. Fonctions pures, sans DOM.
import { affichageUsage, decider, euros, pourcentage, seuils, type Client, type Decision, type Resultat } from '../simulateur';

const INSECABLE = ' ';
const jours = (n: number) => `${n}${INSECABLE}jour${n > 1 ? 's' : ''}`;

export interface Verification {
  ok: boolean;
  texte: string;
}

/** Les trois conditions de la règle 2, chiffrées. Toutes vraies si et seulement si le moteur accepte (vérifié par propriété). */
export function verifications(d: Decision): Verification[] {
  const { client } = d;
  const { pire_retard_12_mois_max_jours: max } = seuils;
  const retard = client.retard_en_cours_jours;
  const pire = client.pire_retard_12_mois_jours;
  const dansLaLimite = d.usageDixiemes !== null;
  return [
    {
      ok: dansLaLimite,
      texte:
        client.limite === null
          ? 'Encours après commande : aucune limite fixée'
          : `Encours après commande : ${euros(d.total)} ${dansLaLimite ? '≤' : '>'} ${euros(client.limite)}`,
    },
    { ok: retard === 0, texte: retard === 0 ? 'Aucun retard en cours' : `Retard en cours : ${jours(retard)}` },
    { ok: pire <= max, texte: `Pire retard sur 12 mois : ${jours(pire)} ${pire <= max ? '≤' : '>'} ${jours(max)}` },
  ];
}

/** Verdict de la carte « Décision recommandée », en trois morceaux : le montant s'affiche en Geist, pas en Urbanist. */
export function verdict(d: Decision): { avant: string; montant: string; apres: string } {
  const fin: Record<Resultat, string> = {
    Acceptée: ' passe.',
    Refusée: ' est refusée.',
    "Envoyée à l'analyste": " part chez l'analyste.",
  };
  return { avant: 'La commande de ', montant: euros(d.montant), apres: fin[d.resultat] };
}

/** Encours d'aujourd'hui : le moteur, sans commande. */
export function chiffresClient(client: Client) {
  const aujourdhui = decider(client, 0);
  const { encours, limite, couverture_assurance_credit: couverture } = client;
  return {
    usage: affichageUsage(aujourdhui),
    dansLaLimite: aujourdhui.usageDixiemes !== null,
    jauge: aujourdhui.usageDixiemes === null ? 100 : aujourdhui.usageDixiemes / 10,
    disponible: limite === null ? 'Limite à fixer' : euros(Math.max(0, limite - encours)),
    encoursCouvert: encours === 0 ? 'Sans objet' : pourcentage(Math.round((Math.min(encours, couverture) * 1000) / encours)),
  };
}
