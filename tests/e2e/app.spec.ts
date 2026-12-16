// Parcours du produit (/app) : décider au clavier, motif obligatoire, journal, états vides, chargement et erreur.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
};
const compteurs = (page: Page) => page.locator('[data-nombre]').allTextContents();
const panneau = (page: Page) => page.locator('[data-panneau]:visible');
const ouvrir = (page: Page, client: string) => page.locator('table').getByRole('button', { name: client }).click();
const MOTIF = 'Virement reçu ce matin, retard soldé.';

test.describe('file des exceptions', () => {
  test('au clavier : sélectionner Orvelle, accepter ; compteurs, journal et focus suivent', async ({ page }) => {
    await page.goto('/app/exceptions');
    expect(await compteurs(page)).toEqual(['3', '2', '1']);

    await page.locator('table').getByRole('button', { name: 'Groupe Orvelle' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Groupe Orvelle' })).toBeFocused();
    await expect(page.locator('[data-annonce]')).toHaveText(/^Demande sélectionnée : Groupe Orvelle, commande de 60\s000\s€, règle 3\.$/);
    await expect(page.locator('table').getByRole('button', { name: 'Groupe Orvelle' })).toHaveAttribute('aria-current', 'true');
    await expect(panneau(page)).toContainText(/Dépasse la limite de 22\s000\s€/);
    await expect(panneau(page)).not.toContainText(/4,9|104,9/);
    await expect(panneau(page)).toContainText('Orvelle Logistique');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Accepter la commande' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('status').filter({ hasText: "rien n'est envoyé" })).toContainText('Commande de Groupe Orvelle acceptée');
    expect(await compteurs(page)).toEqual(['2', '2', '0']);
    await expect(page.locator('[data-resume]')).toHaveText("2 demandes que les règles n'ont pas tranchées");
    await expect(page.locator('table').getByRole('button', { name: 'Groupe Orvelle' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Fonderie Brévanne' })).toBeFocused();

    await page.getByRole('link', { name: 'Journal' }).click();
    const entree = page.getByRole('listitem').filter({ hasText: 'Groupe Orvelle' });
    await expect(entree).toContainText('Credit manager');
    await expect(entree).toContainText('Règle 3');
    await expect(entree).toContainText("Envoyée à l'analyste");
    await expect(entree).toContainText('Acceptée');
    expect(await axe(page)).toEqual([]);
  });

  for (const { bouton, confirmer, decision } of [
    { bouton: 'Accepter la commande', confirmer: "Confirmer l'acceptation", decision: 'Acceptée' },
    { bouton: 'Refuser', confirmer: 'Confirmer le refus', decision: 'Refusée' },
  ]) {
    test(`règle 4, « ${bouton} » : motif annoncé, exigé, puis gardé au journal sans recommandation`, async ({ page }) => {
      await page.goto('/app/exceptions');
      await ouvrir(page, 'Fonderie Brévanne');
      // Aucun des deux choix n'est mis en avant, et le motif est annoncé avant le clic.
      await expect(panneau(page).locator('[data-choix-zone] .bouton--principal')).toHaveCount(0);
      const choix = panneau(page).getByRole('button', { name: bouton });
      await expect(choix).toHaveAccessibleDescription("Les règles n'ont pas tranché. Un motif écrit sera demandé, que vous acceptiez ou refusiez.");
      await choix.click();
      const champ = panneau(page).getByLabel('Motif de votre décision');
      await expect(champ).toBeFocused();
      await expect(panneau(page)).toContainText('retard en cours de 41 jours');
      expect(await axe(page)).toEqual([]);

      // Sans motif, rien n'est décidé ; l'erreur est reliée au champ.
      await panneau(page).getByRole('button', { name: confirmer }).click();
      await expect(panneau(page).getByRole('alert')).toContainText("Écrivez un motif d'au moins 10 caractères.");
      await expect(champ).toHaveAttribute('aria-invalid', 'true');
      await expect(champ).toHaveAccessibleDescription(/Écrivez un motif d'au moins 10 caractères\./);
      await expect(champ).toBeFocused();
      expect(await compteurs(page)).toEqual(['3', '2', '1']);

      await champ.fill(MOTIF);
      await expect(champ).not.toHaveAttribute('aria-invalid');
      await panneau(page).getByRole('button', { name: confirmer }).click();
      expect(await compteurs(page)).toEqual(['2', '1', '1']);

      await page.goto('/app/journal');
      const entree = page.getByRole('listitem').filter({ hasText: 'Fonderie Brévanne' });
      await expect(entree).toContainText(MOTIF);
      await expect(entree).toContainText("Aucune, les règles n'ont pas tranché");
      await expect(entree).toContainText(decision);
      await page.getByRole('button', { name: /^Contre la règle/ }).click();
      await expect(entree).toHaveCount(0);
    });
  }

  test('règle 3 : motif annoncé et exigé pour refuser seulement, filtré « Contre la règle »', async ({ page }) => {
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Groupe Orvelle');
    await expect(panneau(page)).toContainText('Un motif écrit sera demandé si vous refusez : le dépassement est couvert, sans retard en cours.');
    await panneau(page).getByRole('button', { name: 'Refuser' }).click();
    await panneau(page).getByLabel('Motif de votre décision').fill(MOTIF);
    await panneau(page).getByRole('button', { name: 'Confirmer le refus' }).click();
    await page.goto('/app/journal');
    await page.getByRole('button', { name: /^Contre la règle/ }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Groupe Orvelle' })).toContainText(MOTIF);
  });

  test('Échap abandonne le motif et rend le focus au bouton', async ({ page }) => {
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Groupe Orvelle');
    const refuser = panneau(page).getByRole('button', { name: 'Refuser' });
    await refuser.click();
    await page.keyboard.press('Escape');
    await expect(refuser).toBeFocused();
    expect(await compteurs(page)).toEqual(['3', '2', '1']);
  });

  test('un motif qui contient du HTML est affiché comme du texte', async ({ page }) => {
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Groupe Orvelle');
    await panneau(page).getByRole('button', { name: 'Refuser' }).click();
    await panneau(page).getByLabel('Motif de votre décision').fill('<img src=x onerror=alert(1)> plafond interne');
    await panneau(page).getByRole('button', { name: 'Confirmer le refus' }).click();
    await page.goto('/app/journal');
    await expect(page.getByText('<img src=x onerror=alert(1)> plafond interne')).toBeVisible();
    await expect(page.locator('main img')).toHaveCount(0);
  });

  test('nouveau client sans limite : limite à fixer, aucun pourcentage', async ({ page }) => {
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Scierie du Haut-Lauzet');
    await expect(panneau(page)).toContainText('Limite à fixer');
    await expect(panneau(page)).toContainText('nouveau client, sans historique');
    await expect(panneau(page)).not.toContainText('%');
  });

  test('file vide : phrase, lien vers le journal, puis réinitialisation de la démo', async ({ page }) => {
    await page.goto('/app/exceptions');
    for (const client of ['Fonderie Brévanne', 'Scierie du Haut-Lauzet']) {
      await ouvrir(page, client);
      await panneau(page).getByRole('button', { name: 'Refuser' }).click();
      await panneau(page).getByLabel('Motif de votre décision').fill(MOTIF);
      await panneau(page).getByRole('button', { name: 'Confirmer le refus' }).click();
    }
    await panneau(page).getByRole('button', { name: 'Accepter la commande' }).click();
    await expect(page.getByRole('heading', { name: 'Toutes les demandes sont traitées.' })).toBeFocused();
    await expect(page.getByRole('link', { name: 'Voir le journal' })).toHaveAttribute('href', '/app/journal');
    expect(await compteurs(page)).toEqual(['0', '0', '0']);
    expect(await axe(page)).toEqual([]);

    // Les décisions survivent à un rechargement, jusqu'à la réinitialisation.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Toutes les demandes sont traitées.' })).toBeVisible();
    await page.getByRole('button', { name: 'Réinitialiser la démo' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Démo réinitialisée' })).toBeVisible();
    expect(await compteurs(page)).toEqual(['3', '2', '1']);
  });

  test('en 1440, nom, badge et motif sur une ligne : les trois lignes ont la même hauteur', async ({ page, viewport }) => {
    test.skip(viewport!.width !== 1440, 'propre au desktop');
    await page.goto('/app/exceptions');
    await page.evaluate(() => document.fonts.ready);
    const lignes = await page.locator('[data-ligne]:visible').evaluateAll((tous) =>
      tous.map((l) => {
        const centre = (e: Element) => {
          const r = e.getBoundingClientRect();
          return r.top + r.height / 2;
        };
        const [bouton, badge] = l.querySelector('.nom')!.children;
        const motif = l.querySelector('.motif-ligne')!;
        return {
          hauteur: Math.round(l.getBoundingClientRect().height),
          badgeACote: !badge || Math.abs(centre(bouton) - centre(badge)) < 2,
          lignesDeMotif: Math.round(motif.getBoundingClientRect().height / parseFloat(getComputedStyle(motif).lineHeight)),
        };
      }),
    );
    expect(lignes).toHaveLength(3);
    expect(new Set(lignes.map((l) => l.hauteur)).size).toBe(1);
    expect(lignes.every((l) => l.badgeACote && l.lignesDeMotif === 1)).toBe(true);
  });

  test('entre 768 et 1280, l’icône d’échéance garde sa taille et aucune cellule ne déborde', async ({ page, viewport }) => {
    test.skip(viewport!.width !== 1440, 'propre au desktop');
    for (const width of [1280, 1024, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/app/exceptions');
      await page.evaluate(() => document.fonts.ready);
      const icones = await page.locator('[data-ligne]:visible .echeance svg').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().width));
      expect(icones, `${width}`).toEqual([icones[0], icones[0], icones[0]]);
      expect(icones[0]).toBeGreaterThan(10);
      const debord = await page.locator('[data-ligne]:visible > *').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
      expect(debord, `${width}`).toBe(0);
    }
  });

  test('filtres et recherche, avec et sans résultat', async ({ page }) => {
    await page.goto('/app/exceptions');
    await page.getByRole('button', { name: /^Groupes/ }).click();
    await expect(page.locator('[data-ligne]:visible')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Groupe Orvelle' })).toBeVisible();
    await page.getByRole('button', { name: /^Toutes/ }).click();

    const recherche = page.getByRole('searchbox', { name: 'Rechercher un client dans la file' });
    await recherche.fill('brevanne');
    await expect(page.locator('[data-ligne]:visible')).toHaveCount(1);
    await recherche.fill('valdorre');
    await expect(page.getByText('Aucune demande en attente pour « valdorre ».')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Voir la fiche de Menuiseries Valdorre' })).toBeVisible();
    await page.getByRole('button', { name: 'Voir toute la file' }).click();
    await expect(page.locator('[data-ligne]:visible')).toHaveCount(3);
  });

  test('traitement de bout en bout : le taux, sa formule et « fictif »', async ({ page }) => {
    await page.goto('/app/exceptions');
    await expect(page.locator('[data-taux]')).toHaveText(/^40,0\s%$/);
    await expect(page.locator('.taux')).toContainText('Demandes tranchées par les règles 1 et 2 ÷ demandes reçues : 2 ÷ 5. Chiffre fictif.');
  });

  test('stockage refusé par le navigateur : la décision est prise quand même', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('refusé');
        },
      });
    });
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Groupe Orvelle');
    await panneau(page).getByRole('button', { name: 'Accepter la commande' }).click();
    expect(await compteurs(page)).toEqual(['2', '2', '0']);
  });
});

test.describe('fiche client', () => {
  test('confirmer la recommandation : inscrite au journal, rien n’est envoyé', async ({ page }) => {
    await page.goto('/app/clients/valdorre');
    await expect(page.getByRole('heading', { name: /^La commande de 38\s000\s€ passe\.$/ })).toBeVisible();
    await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: "rien n'est envoyé" })).toBeVisible();
    await expect(page.getByText(/^Acceptée par Credit manager, le /)).toBeFocused();
    await expect(page.getByRole('button', { name: 'Confirmer', exact: true })).toBeHidden();
  });

  test('envoyer à l’analyste demande un motif et ajoute la demande à la file', async ({ page }) => {
    await page.goto('/app/clients/valdorre');
    await page.getByRole('button', { name: "Envoyer à l'analyste" }).click();
    await page.getByLabel('Motif de votre décision').fill('Changement de dirigeant à vérifier.');
    await page.getByRole('button', { name: "Confirmer l'envoi à l'analyste" }).click();
    await page.getByRole('link', { name: 'Voir la demande dans la file' }).click();
    await expect(page.getByRole('heading', { name: 'Menuiseries Valdorre' })).toBeVisible();
    await expect(panneau(page)).toContainText('Changement de dirigeant à vérifier.');
    expect(await compteurs(page)).toEqual(['4', '2', '1']);
    await expect(page.locator('[data-taux]')).toHaveText(/^20,0\s%$/);
    expect(await axe(page)).toEqual([]);
  });
});

test.describe('éditeur de règles', () => {
  test('un bloc modifié change le test ; enregistré, il va à l’historique sans changer la file', async ({ page }) => {
    await page.goto('/app/regles');
    const orvelle = page.locator('[data-lignes] li', { hasText: 'Groupe Orvelle' });
    await expect(orvelle).toContainText("Envoyée à l'analyste");
    await page.getByRole('combobox', { name: 'Seuil, condition 1' }).selectOption('limite_110');
    await expect(page.getByRole('combobox', { name: 'Seuil, condition 1' })).toBeFocused();
    await expect(orvelle).toContainText('Acceptée');
    await expect(orvelle).toContainText("Avec les règles publiées : envoyée à l'analyste, règle 3.");
    await expect(page.locator('[data-lignes] li', { hasText: 'Négoce Tréhault' })).toContainText('Refusée');
    await expect(page.getByText('1 décision sur 3 change par rapport aux règles publiées.')).toBeVisible();
    expect(await axe(page)).toEqual([]);

    await page.getByRole('button', { name: 'Publier' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'avant de publier' })).toBeVisible();
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByRole('button', { name: 'Modifier' })).toBeFocused();
    await expect(page.getByText('Brouillon enregistré', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Publier' }).click();
    await expect(page.getByRole('status').filter({ hasText: "la règle n'est pas publiée" })).toBeVisible();

    await page.getByRole('link', { name: "Voir l'historique" }).click();
    await expect(page.locator('[data-entrees] > li')).toHaveCount(2);
    await expect(page.locator('[data-entrees]')).toContainText('la limite × 1,10');
    await page.goto('/app/exceptions');
    expect(await compteurs(page)).toEqual(['3', '2', '1']);
  });

  test('ajouter puis retirer une condition, annuler rend la règle publiée', async ({ page }) => {
    await page.goto('/app/regles');
    await page.getByRole('button', { name: 'Ajouter une condition' }).click();
    await expect(page.getByRole('combobox', { name: 'Mesure, condition 4' })).toBeFocused();
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: 'Retirer la condition 4' }).click();
    await expect(page.getByRole('button', { name: 'Ajouter une condition' })).toBeFocused();
    await page.getByRole('combobox', { name: 'Condition, condition 2' }).selectOption('pire_retard_12_mois');
    await expect(page.locator('[data-lignes] li', { hasText: 'Menuiseries Valdorre' })).toContainText("Envoyée à l'analyste");
    await page.getByRole('button', { name: 'Annuler' }).click();
    await expect(page.locator('[data-lignes] li', { hasText: 'Menuiseries Valdorre' })).toContainText('Acceptée');
    await expect(page.getByText('Règle publiée', { exact: true })).toBeVisible();
  });
});

test.describe('états de démonstration', () => {
  for (const chemin of ['/app/exceptions', '/app/clients/valdorre', '/app/regles', '/app/journal']) {
    test(`chargement et erreur sur ${chemin}`, async ({ page }) => {
      await page.goto(`${chemin}?etat=chargement`);
      await expect(page.getByText('Chargement des données.')).toBeAttached();
      await expect(page.locator('.zone-etat--chargement')).toBeVisible();
      await expect(page.locator('main button:visible')).toHaveCount(0);
      expect(await axe(page)).toEqual([]);

      await page.goto(`${chemin}?etat=erreur`);
      await expect(page.getByRole('alert').filter({ hasText: "Les données n'ont pas pu être chargées." })).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await page.getByRole('link', { name: 'Réessayer' }).click();
      await expect(page.locator('.zone-etat--erreur')).toBeHidden();
      await expect(page).toHaveURL(new RegExp(`${chemin}$`));
    });
  }
});

test.describe('navigation du produit', () => {
  test('l’écran courant est marqué et le focus est visible sur toute la ligne', async ({ page }) => {
    for (const [chemin, nom] of [['/app/exceptions', 'Exceptions'], ['/app/clients/valdorre', 'Clients'], ['/app/regles', 'Règles'], ['/app/journal', 'Journal']]) {
      await page.goto(chemin);
      const courants = page.getByRole('navigation', { name: 'Produit' }).locator('[aria-current="page"]');
      await expect(courants).toHaveCount(1);
      await expect(courants).toHaveAccessibleName(nom);
    }
    await page.goto('/app/exceptions');
    await page.getByRole('button', { name: /^Groupes/ }).focus();
    await page.keyboard.press('Tab');
    const contour = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement!, '::after');
      return [s.outlineWidth, s.outlineOffset, s.outlineStyle];
    });
    expect(contour).toEqual(['2px', '2px', 'solid']);
  });
});

test.describe('mobile', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > 500, 'propre au mobile');

  test('les deux choix en pleine largeur, le panneau sous la liste, le pied de page au-dessus de la barre', async ({ page }) => {
    await page.goto('/app/exceptions');
    await ouvrir(page, 'Groupe Orvelle');
    // Mesurés ensemble : la page défile vers le panneau quand il prend le focus.
    const [finListe, debutDetail] = await page.evaluate(() => [
      document.querySelector('[data-liste]')!.getBoundingClientRect().bottom,
      document.querySelector('[data-panneau]:not([hidden])')!.getBoundingClientRect().top,
    ]);
    expect(debutDetail).toBeGreaterThanOrEqual(finListe);
    for (const nom of ['Accepter la commande', 'Refuser']) {
      const b = (await panneau(page).getByRole('button', { name: nom }).boundingBox())!;
      expect(b.width).toBeGreaterThan(300);
    }
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    const pied = (await page.locator('footer').boundingBox())!;
    const barre = (await page.getByRole('navigation', { name: 'Produit' }).boundingBox())!;
    expect(pied.y + pied.height).toBeLessThanOrEqual(barre.y);
  });
});
