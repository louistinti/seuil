---
paths:
  - "tests/**"
  - "src/**/*.test.ts"
  - "scripts/**/*.test.ts"
  - "playwright.config.ts"
  - "vitest.config.ts"
---

# Tests

- `tests/e2e/accessibilite.spec.ts` contient tous les parcours (20 Ko). Grep sur `test(` et `describe(`, puis lire seulement le bloc concerné.
- Une seule largeur pendant le travail : `--project=desktop-1440` ou `--project=mobile-390`.
- Les parcours utilisent le Chrome installé. Sans Chrome : `npx playwright install chromium`, puis `CI=1` devant la commande.
- Agent sous Linux ou macOS : `ASTRO_PREVIEW_BACKGROUND=1` devant la commande. Sinon, Astro reconnaît un agent, met le serveur en arrière-plan, et les parcours s'arrêtent sur « exited early ». Windows n'est pas concerné.
