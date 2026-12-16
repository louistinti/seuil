// Nouveau client : limite de crédit absente (null), à ne pas confondre avec une limite à 0 ou dépassée.
import { describe, expect, it } from 'vitest';
import { conditionVraie } from './regle-langage-naturel';
import { affichageUsage, decider, type Client } from './simulateur';
import { faits, largeurJauge } from './simulateur-affichage';

const plat = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');
const nouveau = (retard = 0, pireRetard = 0): Client => ({
  id: 'nouveau',
  nom: 'Nouveau client',
  encours: 0,
  limite: null,
  retard_en_cours_jours: retard,
  pire_retard_12_mois_jours: pireRetard,
  couverture_assurance_credit: 0,
});

describe('client sans limite de crédit', () => {
  it.each([
    [0, 4, ['Nouveau client, sans historique']],
    [1, 4, ['Nouveau client, sans historique', 'Retard en cours de 1 jour']],
    [60, 4, ['Nouveau client, sans historique', 'Retard en cours de 60 jours']],
    [61, 1, ['Retard en cours de 61 jours, au-delà de 60 jours']],
  ] as const)('retard de %i jours : règle %i', (retard, regle, conditions) => {
    const d = decider(nouveau(retard), 9800);
    expect(d.regle).toBe(regle);
    expect(d.resultat).toBe(regle === 4 ? "Envoyée à l'analyste" : 'Refusée');
    expect(d.priorite).toBe(regle === 4 ? 'haute' : undefined);
    expect(d.conditionsEchouees.map(plat)).toEqual(conditions);
  });

  it('« Limite à fixer », jamais un dépassement ni une jauge pleine', () => {
    for (const retard of [0, 61]) {
      const d = decider(nouveau(retard), 9800);
      expect([d.usageDixiemes, d.depassement]).toEqual([null, 0]);
      expect(affichageUsage(d)).toBe('Limite à fixer');
      expect(largeurJauge(d)).toBe(0);
    }
    expect(faits(nouveau()).find((f) => f.cle === 'limite')!.valeur).toBe('À fixer');
  });

  it('une limite à 0 n’est pas une limite absente : la règle 1 refuse', () => {
    const d = decider({ ...nouveau(), limite: 0 }, 9800);
    expect(d.regle).toBe(1);
    expect(plat(affichageUsage(d))).toBe('Dépasse la limite de 9 800 €');
  });

  it('une condition qui compare à la limite est fausse dans les deux sens', () => {
    for (const seuil of ['limite', 'limite_110'] as const) {
      for (const comparaison of ['depasse', 'au_plus'] as const) {
        expect(conditionVraie({ mesure: 'total', comparaison, seuil }, nouveau(), 9800)).toBe(false);
      }
    }
    expect(conditionVraie({ mesure: 'retard_en_cours', comparaison: 'nul' }, nouveau(), 9800)).toBe(true);
  });
});
