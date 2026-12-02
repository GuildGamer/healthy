# Deploy

Beatset is developed in the monorepo
([GuildGamer/healthy](https://github.com/GuildGamer/healthy)). Deploy hosts that
need a single GitHub repo use **satellites** (API, mobile) or the website
submodule. Details of the sync mechanics: [`splitting-repos.md`](splitting-repos.md).

## Agent convention: “push”

When a human says **push** (or “push to monolith / sync the repos”), do **all**
of the following unless they explicitly narrow the request:

1. Commit meaningful work on the monorepo if there are uncommitted changes they
   asked to ship (never secrets; never `.tmp-deploy-sync/`, root `ios/`, or store
   binaries).
2. Push the monorepo branch to `origin` (integration branch is **`dev`**).
3. Sync and push deploy satellites:
   - `make sync-deploy-api`
   - `make sync-deploy-mobile`
4. If the website submodule has commits that belong with the change, commit and
   push `GuildGamer/healthy-website`, then update the submodule pointer in
   `healthy`.

Shortcut:

```bash
make push-sync   # sync api + mobile satellites to origin/dev
```

## Default branch: `dev`

| Repo | Default branch | Role |
|------|----------------|------|
| [GuildGamer/healthy](https://github.com/GuildGamer/healthy) | `dev` | Source of truth |
| [GuildGamer/healthy-api](https://github.com/GuildGamer/healthy-api) | `dev` | Render / API deploy |
| [GuildGamer/healthy-mobile](https://github.com/GuildGamer/healthy-mobile) | `dev` | EAS / Codemagic |
| [GuildGamer/healthy-website](https://github.com/GuildGamer/healthy-website) | `dev` | Marketing site |

`main` may still exist for historical deploys; **do not** treat it as the
integration branch. Point Render, EAS, and Codemagic at **`dev`**.

Override satellite branch only if needed: `DEPLOY_SYNC_BRANCH=main make sync-deploy-api`.

## Environments

| Env | API | Mobile binary | Seed flags (typical) |
|-----|-----|---------------|----------------------|
| **Local** | `localhost` / docker Postgres | Dev client | `SEED_DEV_FIXTURES=true`, `SEED_APPLE_PRODUCT_LIVE=false` |
| **Staging** | `https://stage-api.beatset.tech` (or current staging host) | Internal / TestFlight preview | `SEED_DEV_FIXTURES=false`, live Apple product when ASC sandbox SKU exists |
| **Production** | Production API host | Store / production TestFlight | `SEED_DEV_FIXTURES=false`, `SEED_APPLE_PRODUCT_LIVE=true`, Beatset bundle + IAP ids |

Rules:

- One API base URL ↔ one mobile `EXPO_PUBLIC_API_URL` / `BETTER_AUTH_URL` pair.
- Never point a store binary at staging, or a throwaway TestFlight id at prod
  membership products, without intending to.
- Catalog seed is **manual** (`DATABASE_URL=… pnpm --filter @product/db seed`).
  Migrations stay on pre-deploy (`prisma migrate deploy`) only — never seed on
  boot. See seed env vars in `.env.example`.

### Mobile ids by purpose

| Purpose | iOS bundle | Notes |
|---------|------------|-------|
| **Store / Path A (Beatset)** | `com.beatset.app` (+ `.LiveActivity`) | Kizito Individual ASC (temporary) → later App Transfer |
| **Friend / Codemagic TF** | `com.healthyapp.tfpreview` | Friend Apple team only — never burn `com.beatset.app` there |
| **Legacy default in repo** | `com.healthyapp.app` | Override with `IOS_BUNDLE_IDENTIFIER` / EAS env for Beatset builds |

Android package defaults to `com.beatset.app` (see `apps/mobile/app.config.ts`).

EAS production must set `IOS_BUNDLE_IDENTIFIER=com.beatset.app` (and matching
Apple product / API URL) so fingerprint matches local Path A builds.

## Two Apple developer accounts

Always name **which team** you are on before credentials, build, or submit.

### 1. Store Path A — Individual (current go-live)

- **Team:** KIZITO NAANMA HORLONG — Team ID `XK28VRMT3G`
- **ASC app:** Beatset — `com.beatset.app`
- **IAP:** `com.beatset.app.premium.month` (must match DB `membership_products`)
- **Tooling:** EAS credentials / build / submit against this team
- **Do not** reuse Dist certs, profiles, or push keys from another Team ID

### 2. Friend / Codemagic preview

- **Team:** friend’s Apple Developer account (Codemagic integration)
- **Bundle:** `com.healthyapp.tfpreview` (+ Live Activity sibling)
- **Docs:** [`codemagic-ios.md`](codemagic-ios.md)
- **Purpose:** internal TestFlight without using the store App ID

Mixing teams (wrong Dist cert, wrong push key Team ID, wrong ASC API key) fails
signing or uploads. If a prompt shows a Team ID that is not the one you intend,
stop and reselect.

## Usual ship loop (store iOS)

1. Land work on monorepo `dev` → **push** (monolith + satellite sync).
2. Confirm Render (or API host) tracks `healthy-api` **`dev`** and has migrated.
3. Seed / verify prod catalog if needed (membership NG + `*` prices, Apple SKU).
4. `IOS_BUNDLE_IDENTIFIER=com.beatset.app eas build --profile production --platform ios`
5. `eas submit --platform ios --latest` → TestFlight smoke ([`store-compliance.md`](store-compliance.md)).
6. ASC → attach build → Submit for Review.

OTA / channels: [`releases.md`](releases.md).

## Make targets

```bash
make sync-deploy-api      # sync + push healthy-api → origin/dev
make sync-deploy-mobile   # sync + push healthy-mobile → origin/dev
make push-sync            # both satellites
```
