// Données et logique des écrans du produit (/app) : chaque donnée qui produit une décision est vérifiée avec le moteur.
import fc from 'fast-check';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../data/app.json';
import panneaux from '../../data/donnees-produit.json';
import { affichageUsage, clients as clientsSimulateur, decider, type Client } from '../simulateur';
import { clients, demandeParId, demandes } from './donnees';
import { chiffresClient, verdict, verifications } from './fiche';
import { apresSurLimite, compteurs, correspond, faitsDemande, file, motifCourt, resumeFile, tauxBoutEnBout, trouve } from './file';
import { annonceMotif, entreeDecision, lireMotif, motifRequis, type Entree } from './journal';
import { ajouterCondition, blocsLecture, blocsRegle, modifier, regleAvecBrouillon, reglePubliee, resumeTest, retirerCondition, testerBrouillon, texteRegle } from './regles';
import { relire } from './stockage';

const plat = (s: string) => s.replace(/[  ]/g, ' ');
const client = (id: string) => clients.find((c) => c.id === id)!;
const DATE = new Date('2026-12-16T10:00:00Z');
const MOTIF = 'Paiement reçu ce matin, facture soldée.';
const ids = (l: { client: Client }[]) => l.map((d) => d.client.id);

describe('données de app.json', () => {
  it('ne redéfinit aucun client du simulateur', () => {
    expect(app.clients.filter((c) => clientsSimulateur.some((s) => s.id === c.id))).toEqual([]);
  });

  it('les clients ajoutés reprennent les chiffres des panneaux du site', () => {
    for (const c of app.clients) {
      const panneau = panneaux.clients.find((p) => p.nom === c.nom)!;
      expect([c.encours, c.limite, c.retard_en_cours_jours]).toEqual([panneau.encours, panneau.limite, panneau.retard_en_cours_jours]);
    }
  });

  it('les demandes produisent la répartition du mois affichée sur le site', () => {
    const { acceptees, refusees, envoyees_a_l_analyste } = panneaux.portefeuille.demandes_du_mois;
    const compter = (r: string) => demandes.filter((d) => d.decision.resultat === r).length;
    expect([compter('Acceptée'), compter('Refusée'), compter("Envoyée à l'analyste")]).toEqual([acceptees, refusees, envoyees_a_l_analyste]);
  });

  it('les entités du groupe Orvelle totalisent son encours', () => {
    expect(app.groupes.orvelle.reduce((s, e) => s + e.encours, 0)).toBe(client('orvelle').encours);
  });

  it('la fiche Valdorre : factures = encours, pire mois = pire retard sur 12 mois', () => {
    const f = app.fiches.valdorre;
    expect(f.factures_ouvertes.reduce((s, x) => s + x.montant, 0)).toBe(client('valdorre').encours);
    expect(f.retards_par_mois).toHaveLength(12);
    expect(Math.max(...f.retards_par_mois.map((m) => m.jours))).toBe(client('valdorre').pire_retard_12_mois_jours);
    expect(demandeParId(f.demande).client.id).toBe('valdorre');
  });
});

describe('décision de chaque demande', () => {
  const attendu = [
    ['D-1041', 2, '220 400 € / 250 000 €', '88,2 %', []],
    ['D-1040', 3, '472 000 € / 450 000 €', 'Dépasse la limite de 22 000 €', ['Encours après commande de 472 000 € supérieur à la limite de 450 000 €']],
    ['D-1039', 4, '85 500 € / 120 000 €', '71,3 %', ['Retard en cours de 41 jours']],
    ['D-1038', 4, '9 800 € / aucune limite', 'Limite à fixer', ['Nouveau client, sans historique']],
    ['D-1037', 1, '109 250 € / 90 000 €', 'Dépasse la limite de 19 250 €', ['Encours après commande de 109 250 € supérieur à 99 000 € (limite + 10 %)']],
  ] as const;
  it.each(attendu)('%s : règle %i, %s, %s', (id, regle, apres, usage, conditions) => {
    const { decision } = demandeParId(id);
    expect(decision.regle).toBe(regle);
    expect(plat(apresSurLimite(decision))).toBe(apres);
    expect(plat(affichageUsage(decision))).toBe(usage);
    expect(decision.conditionsEchouees.map(plat)).toEqual(conditions);
  });

  it('aucun pourcentage dans les faits ni le motif d’une demande au-delà de la limite', () => {
    const orvelle = demandeParId('D-1040');
    const textes = [...faitsDemande(orvelle).map((f) => f.valeur), motifCourt(orvelle.decision)].join(' ');
    expect(textes).not.toContain('%');
  });

  it('nouveau client : ni limite, ni historique, ni couverture', () => {
    const valeurs = Object.fromEntries(faitsDemande(demandeParId('D-1038')).map((f) => [f.libelle, f.valeur]));
    expect(valeurs.Limite).toBe('Aucune limite');
    expect(valeurs['Usage de la limite']).toBe('Limite à fixer');
    expect(valeurs['Pire retard sur 12 mois']).toBe('Sans historique');
    expect(valeurs["Couverture d'assurance-crédit"]).toBe('Aucune');
  });
});

describe('file des exceptions', () => {
  const decide = (journal: Entree[], id: string, choix: 'Acceptée' | 'Refusée' | "Envoyée à l'analyste") =>
    [...journal, entreeDecision(demandeParId(id), choix, MOTIF, 'Test', DATE)];

  it('au départ : priorité haute d’abord, puis montant décroissant', () => {
    expect(ids(file([]))).toEqual(['brevanne', 'haut-lauzet', 'orvelle']);
    expect(compteurs(file([]))).toEqual({ toutes: 3, haute: 2, groupes: 1 });
    expect(resumeFile(file([]), [])).toBe("3 demandes que les règles n'ont pas tranchées");
  });

  it('une décision sort la demande de la file et met les compteurs à jour', () => {
    const journal = decide([], 'D-1040', 'Acceptée');
    expect(ids(file(journal))).toEqual(['brevanne', 'haut-lauzet']);
    expect(compteurs(file(journal))).toEqual({ toutes: 2, haute: 2, groupes: 0 });
  });

  it('une demande renvoyée depuis la fiche entre dans la file, puis en sort une fois décidée', () => {
    let journal = decide([], 'D-1041', "Envoyée à l'analyste");
    expect(ids(file(journal))).toEqual(['brevanne', 'haut-lauzet', 'orvelle', 'valdorre']);
    expect(resumeFile(file(journal), journal)).toBe("3 demandes que les règles n'ont pas tranchées, 1 demande renvoyée depuis une fiche client");
    journal = decide(journal, 'D-1041', 'Acceptée');
    expect(ids(file(journal))).not.toContain('valdorre');
  });

  it('file vide quand tout est traité', () => {
    const journal = ['D-1038', 'D-1039', 'D-1040'].reduce<Entree[]>((j, id) => decide(j, id, 'Refusée'), []);
    expect(file(journal)).toEqual([]);
    expect(resumeFile([], journal)).toBe('Aucune demande en attente');
  });

  it('filtres et recherche', () => {
    expect(ids(file([]).filter((d) => correspond(d, 'groupes')))).toEqual(['orvelle']);
    expect(trouve('Fonderie Brévanne', ' brevanne')).toBe(true);
    expect(trouve('Fonderie Brévanne', 'orvelle')).toBe(false);
  });

  it('taux de traitement de bout en bout : 2 demandes sur 5, puis 1 sur 5 après un renvoi à l’analyste', () => {
    expect(tauxBoutEnBout([])).toMatchObject({ tranchees: 2, recues: 5 });
    expect(plat(tauxBoutEnBout([]).affichage)).toBe('40,0 %');
    expect(plat(tauxBoutEnBout(decide([], 'D-1041', "Envoyée à l'analyste")).affichage)).toBe('20,0 %');
    expect(tauxBoutEnBout([], []).affichage).toBe('Sans objet');
  });
});

describe('motif et journal d’audit', () => {
  it.each([
    [1, true, false, true],
    [2, false, true, true],
    [3, false, true, false],
    [4, true, true, false],
  ] as const)('règle %i : motif pour accepter %s, refuser %s, envoyer %s', (regle, accepter, refuser, envoyer) => {
    expect(motifRequis(regle, 'Acceptée')).toBe(accepter);
    expect(motifRequis(regle, 'Refusée')).toBe(refuser);
    expect(motifRequis(regle, "Envoyée à l'analyste")).toBe(envoyer);
  });

  it('règle 4 : ni accepter ni refuser sans motif', () => {
    const brevanne = demandeParId('D-1039');
    expect(() => entreeDecision(brevanne, 'Acceptée', '', 'Test', DATE)).toThrow(/motif/);
    expect(() => entreeDecision(brevanne, 'Acceptée', '   ok    ', 'Test', DATE)).toThrow(/motif/);
    expect(() => entreeDecision(brevanne, 'Refusée', '', 'Test', DATE)).toThrow(/motif/);
    for (const choix of ['Acceptée', 'Refusée'] as const) {
      expect(entreeDecision(brevanne, choix, MOTIF, 'Test', DATE)).toMatchObject({ decision: choix, motif: MOTIF });
    }
  });

  it('règles 1 à 3 : contredire la règle sans motif est impossible, la suivre n’en demande pas', () => {
    const orvelle = demandeParId('D-1040');
    expect(() => entreeDecision(orvelle, 'Refusée', '', 'Test', DATE)).toThrow(/motif/);
    expect(entreeDecision(orvelle, 'Refusée', MOTIF, 'Test', DATE)).toMatchObject({ contredit: true });
    expect(entreeDecision(orvelle, 'Acceptée', '', 'Test', DATE)).toMatchObject({ contredit: false, motif: null, recommandation: "Envoyée à l'analyste" });
    expect(() => entreeDecision(demandeParId('D-1041'), "Envoyée à l'analyste", '', 'Test', DATE)).toThrow(/motif/);
    expect(() => entreeDecision(demandeParId('D-1037'), 'Acceptée', '', 'Test', DATE)).toThrow(/motif/);
  });

  it('le motif est annoncé avant le clic, avec sa raison', () => {
    const file = ['Acceptée', 'Refusée'] as const;
    expect(annonceMotif(4, [...file])).toBe("Les règles n'ont pas tranché. Un motif écrit sera demandé, que vous acceptiez ou refusiez.");
    expect(annonceMotif(3, [...file])).toBe('Un motif écrit sera demandé si vous refusez : le dépassement est couvert, sans retard en cours.');
    expect(annonceMotif(2, ['Acceptée', "Envoyée à l'analyste"])).toBe("Un motif écrit sera demandé si vous l'envoyez à l'analyste : la règle 2 accepte cette commande.");
    expect(annonceMotif(3, ['Acceptée'])).toBeNull();
  });

  it('l’entrée garde qui, quand, quelle règle, quelle recommandation et quel motif', () => {
    expect(entreeDecision(demandeParId('D-1039'), 'Acceptée', MOTIF, 'Credit manager', DATE)).toMatchObject({
      auteur: 'Credit manager',
      quand: '2026-12-16T10:00:00.000Z',
      client: 'Fonderie Brévanne',
      recommandation: null,
      regle: 4,
      decision: 'Acceptée',
      contredit: false,
      motif: MOTIF,
    });
  });

  it('lireMotif nettoie les espaces et refuse un motif trop court', () => {
    expect(lireMotif('  Accord   de la direction ')).toBe('Accord de la direction');
    expect(lireMotif('trop tôt')).toBeNull();
  });
});

describe('état gardé dans le navigateur', () => {
  const entree = entreeDecision(demandeParId('D-1040'), 'Acceptée', '', 'Test', DATE);
  it('relit ce qui a été enregistré', () => {
    const sansRecommandation = entreeDecision(demandeParId('D-1039'), 'Refusée', MOTIF, 'Test', DATE);
    const etat = { version: 1, journal: [entree, sansRecommandation], brouillon: reglePubliee };
    expect(relire(JSON.stringify(etat))).toEqual(etat);
  });
  it.each([null, '', '{', 'null', '[]', '{"version":2,"journal":[]}', '{"version":1}'])('repart d’un état vide avec %j', (json) => {
    expect(relire(json)).toEqual({ version: 1, journal: [], brouillon: null });
  });
  it('ignore les entrées et le brouillon illisibles', () => {
    const etat = {
      version: 1,
      journal: [{ ...entree, decision: 'Autre' }, { ...entree, quand: 'hier' }, 3, entree],
      brouillon: { resultat: 'Acceptée', conditions: [{ mesure: 'inconnue', comparaison: 'nul' }] },
    };
    expect(relire(JSON.stringify(etat))).toEqual({ version: 1, journal: [entree], brouillon: null });
  });

  describe('stockage refusé par le navigateur', () => {
    beforeEach(() => vi.resetModules());
    it('les décisions restent en mémoire', async () => {
      const refus = () => {
        throw new Error('refusé');
      };
      vi.stubGlobal('localStorage', { getItem: refus, setItem: refus, removeItem: refus });
      const s = await import('./stockage');
      s.ajouter(entree);
      expect(s.lireEtat().journal).toHaveLength(1);
      s.reinitialiser();
      expect(s.lireEtat().journal).toEqual([]);
      vi.unstubAllGlobals();
    });
  });
});

const unClient = fc.record({
  id: fc.constant('genere'),
  nom: fc.constant('Client généré'),
  encours: fc.nat(1_000_000),
  limite: fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: null, freq: 10 }),
  retard_en_cours_jours: fc.oneof(fc.constant(0), fc.nat(90)),
  pire_retard_12_mois_jours: fc.nat(60),
  couverture_assurance_credit: fc.nat(1_200_000),
});

describe('fiche client', () => {
  it('Valdorre : 73,0 % de la limite, 67 600 € disponibles, encours couvert à 100,0 %', () => {
    const c = chiffresClient(client('valdorre'));
    expect([c.usage, c.disponible, c.encoursCouvert].map(plat)).toEqual(['73,0 %', '67 600 €', '100,0 %']);
  });

  it('vérifications et verdict de la commande de 38 000 €', () => {
    const { decision } = demandeParId('D-1041');
    expect(verifications(decision).map((v) => [v.ok, plat(v.texte)])).toEqual([
      [true, 'Encours après commande : 220 400 € ≤ 250 000 €'],
      [true, 'Aucun retard en cours'],
      [true, 'Pire retard sur 12 mois : 8 jours ≤ 30 jours'],
    ]);
    const v = verdict(decision);
    expect(plat(v.avant + v.montant + v.apres)).toBe('La commande de 38 000 € passe.');
  });

  it('propriété : tout est coché si et seulement si le moteur accepte', () => {
    fc.assert(
      fc.property(unClient, fc.integer({ min: 1, max: 500_000 }), (c, montant) => {
        const d = decider(c, montant);
        expect(verifications(d).every((v) => v.ok)).toBe(d.resultat === 'Acceptée');
      }),
      { numRuns: 3000 },
    );
  });
});

describe('éditeur de règles', () => {
  it('propriété : la règle 2 publiée, écrite en blocs, décide exactement comme le moteur', () => {
    fc.assert(
      fc.property(unClient, fc.integer({ min: 1, max: 500_000 }), (c, montant) => {
        const d = decider(c, montant);
        expect(regleAvecBrouillon(reglePubliee, d)).toBe(d.regle);
      }),
      { numRuns: 3000 },
    );
  });

  it('sans modification, le test redonne les trois décisions de la maquette', () => {
    const lignes = testerBrouillon(reglePubliee);
    expect(lignes.map((l) => [l.id, plat(l.commande), l.regle, l.resultat, l.change])).toEqual([
      ['valdorre', '38 000 €', 'règle 2', 'Acceptée', false],
      ['trehault', '12 500 €', 'règle 1', 'Refusée', false],
      ['orvelle', '60 000 €', 'règle 3', "Envoyée à l'analyste", false],
    ]);
    expect(resumeTest(lignes)).toMatch(/^Aucune décision ne change/);
  });

  it('brouillon assoupli à la limite × 1,10 : Orvelle passe, le refus de Tréhault tient', () => {
    const lignes = testerBrouillon(modifier(reglePubliee, 0, 'seuil', 'limite_110'));
    expect(lignes.map((l) => l.resultat)).toEqual(['Acceptée', 'Refusée', 'Acceptée']);
    expect(lignes[2].avant).toBe("Avec les règles publiées : envoyée à l'analyste, règle 3.");
    expect(resumeTest(lignes)).toBe('1 décision sur 3 change par rapport aux règles publiées.');
  });

  it('brouillon durci (aucun retard sur 12 mois) : Valdorre part chez l’analyste, par défaut', () => {
    const [valdorre] = testerBrouillon(modifier(reglePubliee, 1, 'condition', 'pire_retard_12_mois'));
    expect([valdorre.resultat, valdorre.regle]).toEqual(["Envoyée à l'analyste", 'par défaut']);
  });

  it('un brouillon accepte un client que la règle 1 refuse : le refus passe avant', () => {
    const permissif = { ...reglePubliee, conditions: [{ mesure: 'retard_en_cours', comparaison: 'depasse', seuil: 'j60' } as const] };
    expect(regleAvecBrouillon(permissif, decider({ ...client('valdorre'), retard_en_cours_jours: 61 }, 1000))).toBe(1);
  });

  it('position du brouillon : en 1, il passe avant le refus de la règle 1 et un brouillon durci ne change rien', () => {
    const permissif = { ...reglePubliee, conditions: [{ mesure: 'retard_en_cours', comparaison: 'depasse', seuil: 'j60' } as const] };
    expect(regleAvecBrouillon(permissif, decider({ ...client('valdorre'), retard_en_cours_jours: 61 }, 1000), 1)).toBe(2);
    const durci = modifier(reglePubliee, 1, 'condition', 'pire_retard_12_mois');
    expect(testerBrouillon(durci, 1)[0].change).toBe(false);
    expect(testerBrouillon(durci, 2)[0].change).toBe(true);
  });

  it('ajouter et retirer une condition ; celles de la règle publiée ne se retirent pas', () => {
    const avec = ajouterCondition(reglePubliee);
    expect(avec.conditions).toHaveLength(4);
    expect(retirerCondition(avec, 3)).toEqual(reglePubliee);
    expect(retirerCondition(avec, 0)).toBe(avec);
    expect(ajouterCondition(ajouterCondition(avec)).conditions).toHaveLength(5);
  });

  it('blocs lus comme sur la maquette', () => {
    const lu = (b: { texte?: string; libelle?: string }[]) => plat(b.map((x) => x.libelle ?? x.texte).join(' '));
    expect(lu(blocsRegle(reglePubliee))).toBe(
      "Si encours + commande reste inférieur ou égal à la limite et si aucun retard n'est en cours et si le pire retard sur 12 mois ne dépasse pas 30 jours",
    );
    expect(lu(blocsLecture(1))).toBe('Si encours + commande dépasse la limite × 1,10 ou si un retard en cours dépasse 60 jours');
    expect(lu(blocsLecture(3))).toContain('10 % au plus');
    expect(texteRegle(reglePubliee)).toMatch(/^Règle 2 : Si .+, alors Acceptée\.$/);
  });
});
