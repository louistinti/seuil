// Entrées de la navigation du produit. Accueil et Alertes, visibles sur les maquettes, n'ont pas d'écran : absents ici.
import type { NomIcone } from '../icones';

export type EcranApp = 'clients' | 'exceptions' | 'regles' | 'journal';

export const ENTREES: { cle: EcranApp; href: string; libelle: string; icone: NomIcone }[] = [
  { cle: 'clients', href: '/app/clients/valdorre', libelle: 'Clients', icone: 'clients' },
  { cle: 'exceptions', href: '/app/exceptions', libelle: 'Exceptions', icone: 'boite' },
  { cle: 'regles', href: '/app/regles', libelle: 'Règles', icone: 'reglages' },
  { cle: 'journal', href: '/app/journal', libelle: 'Journal', icone: 'journal' },
];
