// Tests par propriétés du moteur de décision (fast-check) : ce qui doit tenir pour toute entrée, pas seulement
// pour les cas choisis de simulateur.json. La politique est décrite dans docs/politique-credit.md.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import data from '../data/simulateur.json';
import { largeurJauge } from './simulateur-affichage';
import { affichageUsage, decider, seuils, type Client, type Decision } from './simulateur';

/**
 * Domaine des montants : le moteur multiplie par 1 000 (usage en dixièmes de pour cent), par 100 et par 110.
 * Jusqu'à ce plafond, tous les produits restent des entiers sûrs et les comparaisons sont exactes.
 */
const MONTANT_MAX = Math.floor(Number.MAX_SAFE_INTEGER / 1000 / 2); // encours + commande, chacun au plus à la moitié

const jours = fc.oneof(fc.constantFrom(0, 1, 29, 30, 31, 59, 60, 61), fc.nat(400));
const montant = (min: number) => fc.oneof(fc.integer({ min, max: 2_000_000 }), fc.integer({ min, max: MONTANT_MAX }));

type ClientAvecLimite = Client & { limite: number };

const client: fc.Arbitrary<ClientAvecLimite> = fc.record({
  id: fc.constant('genere'),
  nom: fc.constant('Client généré'),
  encours: montant(0),
  limite: montant(1),
  retard_en_cours_jours: jours,
  pire_retard_12_mois_jours: jours,
  couverture_assurance_credit: montant(0),
});

/** Client et commande dont le total tombe sur une borne de la politique, à 2 € près : là où les erreurs se cachent. */
const auxBornes = fc
  .record({
    client,
    limite: fc.integer({ min: 10, max: 1_000_000_000 }).map((n) => n * 10),
    borne: fc.constantFrom('limite', 'plafond', 'couverture'),
    ecart: fc.integer({ min: -2, max: 2 }),
    commande: fc.integer({ min: 1, max: 50 }),
    couverture: fc.integer({ min: 100, max: 12_000_000_000 }),
  })
  .map(({ client: c, limite, borne, ecart, commande, couverture }) => {
    const cible = borne === 'limite' ? limite : borne === 'plafond' ? (limite * 11) / 10 : couverture;
    return {
      client: { ...c, limite, couverture_assurance_credit: couverture, encours: Math.max(0, cible + ecart - commande) },
      montant: commande,
    };
  });

const demandeAvecLimite = fc.oneof(fc.record({ client, montant: montant(1) }), auxBornes);

/** Nouveau client : aucune limite jamais fixée. */
const demandeSansLimite = fc.record({ client: client.map((c): Client => ({ ...c, limite: null })), montant: montant(1) });

const demande: fc.Arbitrary<{ client: Client; montant: number }> = fc.oneof(
  { arbitrary: demandeAvecLimite, weight: 5 },
  { arbitrary: demandeSansLimite, weight: 1 },
);

/** La politique FIRST relue depuis sa table, en grands entiers : un second calcul, indépendant du moteur. */
function regleAttendue(c: Client, commande: number): 1 | 2 | 3 | 4 {
  if (c.limite === null) return c.retard_en_cours_jours > seuils.retard_en_cours_refus_jours ? 1 : 4;
  const total = BigInt(c.encours) + BigInt(commande);
  const limite = BigInt(c.limite);
  const plafond = limite * BigInt(100 + seuils.depassement_max_pct);
  const retard = c.retard_en_cours_jours;
  if (total * 100n > plafond || retard > seuils.retard_en_cours_refus_jours) return 1;
  if (total <= limite && retard === 0 && c.pire_retard_12_mois_jours <= seuils.pire_retard_12_mois_max_jours) return 2;
  if (total > limite && BigInt(c.couverture_assurance_credit) >= total && retard === 0) return 3;
  return 4;
}

const pourToute = (verifier: (d: Decision, c: Client, commande: number) => void) =>
  fc.assert(
    fc.property(demande, ({ client: c, montant: m }) => {
      verifier(decider(c, m), c, m);
    }),
    { numRuns: 5000 },
  );

describe('propriétés de decider()', () => {
  it('le résultat est toujours l’un des trois libellés', () => {
    pourToute((d) => expect(data.meta.libelles_resultats).toContain(d.resultat));
  });

  it('toute décision cite une règle de 1 à 4, avec le résultat et le libellé de cette règle', () => {
    pourToute((d) => {
      const regle = data.regles.find((r) => r.ordre === d.regle);
      expect(regle).toBeDefined();
      expect(d.resultat).toBe(regle!.resultat);
      expect(d.libelle).toBe(regle!.libelle);
    });
  });

  it('quand le total dépasse la limite, aucun pourcentage ; sinon, un pourcentage et aucun dépassement', () => {
    pourToute((d, c) => {
      if (c.limite === null) return; // propriété suivante
      if (d.total > c.limite) {
        expect(d.usageDixiemes).toBeNull();
        expect(d.depassement).toBe(d.total - c.limite);
        expect(affichageUsage(d)).not.toContain('%');
        expect(affichageUsage(d)).toMatch(/^Dépasse la limite de /);
      } else {
        expect(d.usageDixiemes).toBeLessThanOrEqual(1000);
        expect(d.depassement).toBe(0);
        expect(affichageUsage(d)).toContain('%');
      }
    });
  });

  it('sans limite : règle 1 (retard de plus de 60 jours) ou règle 4, jamais de pourcentage ni de dépassement', () => {
    fc.assert(
      fc.property(demandeSansLimite, ({ client: c, montant: m }) => {
        const d = decider(c, m);
        expect(d.regle).toBe(c.retard_en_cours_jours > seuils.retard_en_cours_refus_jours ? 1 : 4);
        expect(d.usageDixiemes).toBeNull();
        expect(d.depassement).toBe(0);
        expect(affichageUsage(d)).toBe('Limite à fixer');
        expect(largeurJauge(d)).toBe(0);
        expect(d.conditionsEchouees.join()).not.toMatch(/Encours|Couverture/);
        if (d.regle === 4 && c.retard_en_cours_jours > 0) expect(d.conditionsEchouees.join()).toContain('Retard en cours de');
      }),
      { numRuns: 5000 },
    );
  });

  it('pour un même client, augmenter la commande ne transforme jamais un refus en acceptation', () => {
    fc.assert(
      fc.property(demande, fc.nat(1_000_000), ({ client: c, montant: m }, plus) => {
        const avant = decider(c, m);
        const apres = decider(c, m + plus);
        if (avant.resultat === 'Refusée') expect(apres.resultat).toBe('Refusée');
        // Corollaire plus fort : seule une commande plus petite peut faire passer à « Acceptée ».
        if (avant.resultat !== 'Acceptée') expect(apres.resultat).not.toBe('Acceptée');
      }),
      { numRuns: 5000 },
    );
  });

  it('toute décision autre qu’une acceptation dit pourquoi : au moins une condition en cause', () => {
    pourToute((d) => {
      if (d.regle === 2) expect(d.conditionsEchouees).toEqual([]);
      else expect(d.conditionsEchouees.length).toBeGreaterThan(0);
    });
  });

  it('seule la règle 4 donne la priorité haute', () => {
    pourToute((d) => expect(d.priorite === 'haute').toBe(d.regle === 4));
  });

  it('les comparaisons sont exactes : même règle qu’un calcul en grands entiers', () => {
    pourToute((d, c, m) => expect(d.regle).toBe(regleAttendue(c, m)));
  });
});
