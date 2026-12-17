import { expect, it } from 'vitest';
import { typo } from './typo';

const INSECABLE = '\u00a0';

it('espace insécable entre un nombre et son unité, et avant la ponctuation haute', () => {
  expect(typo('de 15 à 50 M€ ou 250 k€')).toBe(`de 15 à 50${INSECABLE}M€ ou 250${INSECABLE}k€`);
  expect(typo('« oui » : 4,9 %')).toBe(`«${INSECABLE}oui${INSECABLE}»${INSECABLE}: 4,9${INSECABLE}%`);
});
