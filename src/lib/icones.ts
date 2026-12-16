// Tracés des icônes en trait (16 × 16). Partagés par Icone.astro (rendu serveur) et les scripts (rendu client).
export const TRACES = {
  fleche: 'M3 8h10M9 4l4 4-4 4',
  haut: 'M8 13V3M4 7l4-4 4 4',
  coche: 'M3 8.5l3.2 3.2L13 5',
  croix: 'M4.5 4.5l7 7M11.5 4.5l-7 7',
  horloge: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3.2l2.2 1.4',
  menu: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11',
  alerte: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5.2v3.3M8 10.6v.2',
  info: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 7.4v3.4M8 5.2v.2',
  question: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM6.4 6.6a1.7 1.7 0 0 1 3.3.5c0 1.1-1.7 1.4-1.7 2.4M8 11v.2',
  chevron: 'M4 6l4 4 4-4',
  fermer: 'M4 4l8 8M12 4l-8 8',
  recherche: 'M7 2.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4zM10.2 10.2l3 3',
  clients: 'M6 3a2.3 2.3 0 1 0 0 4.6A2.3 2.3 0 0 0 6 3zM2 13c.2-2.2 1.8-3.4 4-3.4s3.8 1.2 4 3.4M10.6 3.3a2.3 2.3 0 0 1 0 4.1M12 10c1.2.5 1.9 1.5 2 3',
  boite: 'M4.2 3.5h7.6L14 9v3.5H2V9zM2 9h3.2l1 1.8h3.6l1-1.8H14',
  reglages: 'M2 5h6.5M12 5h2M2 11h2M7.5 11H14M10.2 3.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM5.8 9.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z',
  journal: 'M4 2.5h8v11H4zM6.3 5.8h3.4M6.3 8h3.4M6.3 10.2h2',
} as const;

export type NomIcone = keyof typeof TRACES;

/** SVG décoratif (aria-hidden), identique à celui d'Icone.astro. */
export function svgIcone(nom: NomIcone, taille = 16): string {
  return `<svg aria-hidden="true" width="${taille}" height="${taille}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${TRACES[nom]}"></path></svg>`;
}
