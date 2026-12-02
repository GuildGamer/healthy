# Product

Greenfield monorepo: Expo mobile app, Astro marketing site, NestJS API, shared contract.

Local monorepo folder: `~/healthy`. The `@product` npm scope can be renamed to `@healthy` when you want that sweep.

## Conventions (agents and humans)

Cursor rules in [`.cursor/rules/`](.cursor/rules/) plus [`AGENTS.md`](AGENTS.md) define philosophy and hard constraints. Prefer existing patterns over new ones; change the API only through `packages/contract`.

## Prerequisites

- Node 22+ (pinned in `.mise.toml` / `.nvmrc`)
- pnpm 9+
- Docker (for Postgres)

Optional: [mise](https://mise.jdx.dev/) to auto-pin Node/pnpm.

For the mobile simulator lane, also install Xcode + CocoaPods (iOS) and/or Android Studio (Android). Details in [`docs/testing.md`](docs/testing.md).

## Quick start

```bash
git clone --recurse-submodules git@github.com:GuildGamer/healthy.git
cd healthy
cp .env.example .env
pnpm install
make up          # Postgres on host port 5433 (avoids local :5432 collisions)
make migrate     # Prisma migrations
make seed        # Disposable local seed data
```

If you already cloned without submodules: `git submodule update --init --recursive`.

Every `make` target prints the command it runs before executing.

### Lane A — API (optional web)

Enough when changing Nest, Prisma, contract, or the marketing site:

```bash
make api         # NestJS on :3000
make typecheck
make test
make website     # optional — Astro marketing site
make admin       # optional — Next.js operator console on :3001 alone
                 # local login admin@example.com / admin-dev after API boot
```

Smoke: `GET http://localhost:3000/livez`, `/readyz`, `/health`.

### Lane B — API + mobile + admin (Simulator)

Use an Expo **development build**, not Expo Go. `make mobile` starts Metro only — it does **not** install a binary.

First time (and after native deps / app config / SDK changes):

```bash
make ios         # expo run:ios → iOS Simulator
# make android   # expo run:android → emulator
```

Daily (either style):

```bash
# One command — API + Metro + admin in the background (Postgres brought up too)
make lane-b
make lane-b-status
make lane-b-logs     # follow .run/*.log (api, mobile, admin)
make lane-b-restart
make lane-b-stop     # leaves Postgres running; make down to stop it

# Or foreground terminals (unchanged)
make api
make mobile
make admin       # http://localhost:3001 — admin@example.com / admin-dev
```

On the home screen, tap **Check API health** and expect `ok · api`.

API URL, EAS vs local Simulator, Maestro, and “as you go” checks: [`docs/testing.md`](docs/testing.md). Releases: [`docs/releases.md`](docs/releases.md). Optional later split: [`docs/splitting-repos.md`](docs/splitting-repos.md).

## Packages

| Path | Role |
|------|------|
| `apps/mobile` | Expo + expo-router — develop here; deploy via satellite [GuildGamer/healthy-mobile](https://github.com/GuildGamer/healthy-mobile) (`make sync-deploy-mobile`) |
| `apps/website` | Astro marketing site — git submodule → [GuildGamer/healthy-website](https://github.com/GuildGamer/healthy-website) (develop here; Vercel deploys this repo) |
| `apps/admin` | Next.js operator console (`make admin`, :3001) |
| `apps/api` | NestJS + oRPC — develop here; deploy via satellite [GuildGamer/healthy-api](https://github.com/GuildGamer/healthy-api) (`make sync-deploy-api`) |
| `packages/contract` | Zod + oRPC contract (source of truth) |
| `packages/client` | Typed client + TanStack Query helpers |
| `packages/db` | Prisma schema + migrations |
| `packages/brand` | Shared tokens/assets |
| `infra` | AWS CDK (optional path) |

## Deploy

- **Marketing site**: develop in `apps/website` (submodule → [GuildGamer/healthy-website](https://github.com/GuildGamer/healthy-website)). Commit and push inside `apps/website` to deploy on Vercel; then commit the submodule pointer in `healthy`. After changing `packages/brand`, run `make sync-brand-tokens`. Reserve `apps/web` for the future product web app.
- **API / mobile (separate GitHub repos for deploy hosts):** develop in this monorepo on **`dev`**, then `make push-sync` (or `sync-deploy-api` / `sync-deploy-mobile`) to push mini-monorepo slices to [healthy-api](https://github.com/GuildGamer/healthy-api) and [healthy-mobile](https://github.com/GuildGamer/healthy-mobile). Point Render / EAS / Codemagic at **`dev`**. Ops guide: [`docs/deploy.md`](docs/deploy.md). Mechanics: [`docs/splitting-repos.md`](docs/splitting-repos.md). Friend-account TestFlight: [`docs/codemagic-ios.md`](docs/codemagic-ios.md).
- **Local / early**: Docker Compose
- **Simple cloud**: `render.yaml` in the monorepo, or the satellite `healthy-api` repo after sync
- **AWS**: CDK stacks in `infra/` when Activate credits or scale require it

Application code stays provider-neutral (`PORT`, `0.0.0.0`, liveness/readiness).
