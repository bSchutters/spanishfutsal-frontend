# UD Asturiana

Le site public du club (`www.udasturiana.be`) et le Hub, l'espace privé du comité (`/hub`).

## Ce que contient le dépôt

| Dossier | Rôle |
| --- | --- |
| `app/(app)` | Site public : accueil, matchs, classement, équipe, sponsors, contact |
| `app/(hub)` | Hub : calendrier, idées, joueurs, direct, pack, membres |
| `app/(payload)` | Admin Payload (`/admin`) |
| `app/api` | Routes publiques, import LFFS, direct, routes du Hub |
| `src/lib` | Lecture des données du site, direct, audience |
| `src/hub` | Règles et actions du Hub |
| `src/payload` | Collections, droits et crochets Payload |
| `src/migrations` | Migrations de la base |
| `tests` | Tests unitaires (Vitest) |
| `docs` | Cahier des charges du Hub, base de données, direct |

Next.js 16, React, Tailwind 4, Payload sur Postgres, hébergement Vercel.

## Démarrer

```bash
pnpm install
pnpm dev
```

Le site répond sur `http://localhost:3000`. Les variables d'environnement sont dans `.env`.

## Commandes

| Commande | Effet |
| --- | --- |
| `pnpm dev` | Serveur de développement |
| `pnpm lint` | ESLint |
| `pnpm test` | Tests unitaires, puis vérification des replays et de l'audience |
| `pnpm test:site` | Démarre le site construit et demande chaque page et chaque API |
| `pnpm check` | Tout : lint, types, tests, build, vérification du site |
| `pnpm migrate:create` | Crée une migration après un changement de collection |
| `pnpm migrate` | Applique les migrations |

## À savoir avant de toucher au code

- La base est partagée entre le développement et la production. Le schéma ne change que par migration, et aucune donnée d'essai ne s'écrit en base.
- La production se déploie depuis la branche `feat/payload-migration`. Une correction part d'elle sur une branche `fix/<sujet>` et revient par pull request.
- Cette version de Next.js diffère de ce que décrivent la plupart des guides : lire `node_modules/next/dist/docs/` avant d'écrire du code Next (voir `AGENTS.md`).
- `graphql` reste dans les dépendances parce que Payload l'exige, même si le site ne s'en sert pas.

## Documentation

- `docs/hub.md` et `docs/hub-cahier-des-charges.md` : le Hub.
- `docs/base-de-donnees.md` : la base et les migrations.
- `docs/direct-du-club.md` : la diffusion des matchs en direct.
