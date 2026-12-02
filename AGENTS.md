# Agent instructions

This repository is steered by Cursor rules in `.cursor/rules/`. Read them before changing architecture, API surface, auth, money, or package boundaries.

## Always-on

| Rule | Purpose |
|------|---------|
| `00-philosophy` | How to decide when no strict rule exists |
| `01-agent-discipline` | Search first; do not invent stack or parallel patterns |
| `02-architecture` | Layer ownership, Nest module shape, typed results |
| `04-security-money` | Fail-closed auth, secrets, integer/Decimal money |
| `05-testing` | Pyramid and E2E restraint |
| `08-monorepo-deploy` | Package deps and portable Docker deploy |

## File-scoped

| Rule | When |
|------|------|
| `03-contract-first` | `packages/contract`, `packages/client`, `apps/api` |
| `06-mobile` | `apps/mobile` |
| `07-website` | `apps/website` |
| `11-admin` | `apps/admin`, `apps/api/src/modules/admin` |
| `09-prisma` | `packages/db` |
| `10-typescript` | `*.ts` / `*.tsx` |
| `12-social` | Groups, matches, invites, leaderboard-facing surfaces |

## Project skills

| Skill | When |
|-------|------|
| `design-critique` | After celebration / share / action-hierarchy UI work |
| `product-ui-designer` | Redesigning Beatset mobile screens |
| `respect-conventions` | Starting features or changing contracts |
| `store-compliance` | Before App Store / Play submit; permission, UGC, IAP, health, deletion, or legal changes |

## Human docs

- `README.md` — quick start
- `docs/product.md` — north star, core loop, voice guide
- `docs/design-direction.md` — visual direction: modes, colour roles, type, deck cards
- `docs/social.md` — group challenges, invite loop, anti-complexity tenets
- `docs/invite-preview.md` — invite link preview image spec and designer brief
- `docs/testing.md` — device + CI testing loop
- `docs/releases.md` — EAS Update vs store
- `docs/store-compliance.md` — App Store / Play pre-submit gate (Console + device)
- `docs/deploy.md` — push = monolith + satellite sync; envs; two Apple teams; branch `dev`
- `docs/splitting-repos.md` — satellite sync mechanics

## Push convention

When the human says **push** (without narrowing), follow `docs/deploy.md`: commit
shipable work if needed, push monorepo **`dev`**, then `make push-sync` (API +
mobile satellites to `origin/dev`). Keep store Path A (Kizito / `com.beatset.app`)
distinct from friend Codemagic (`com.healthyapp.tfpreview`).

## Locked stack (do not casually replace)

Expo + Astro + NestJS + Next.js (admin only) + oRPC/Zod + Prisma/Postgres + pnpm/Turborepo + Better Auth.
Deploy: Docker → Render and/or AWS ECS via CDK.
