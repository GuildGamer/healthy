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
| [GuildGamer/healthy-mobile](https://github.com/GuildGamer/healthy-mobile) | `dev` | Integration sync; promote to `staging` / `prod` for CI |
| [GuildGamer/healthy-website](https://github.com/GuildGamer/healthy-website) | `dev` | Marketing site |

`main` may still exist for historical deploys; **do not** treat it as the
integration branch. Day-to-day sync lands on **`dev`**. Mobile CI branches:

| Branch on `healthy-mobile` | Who / tool | Bundle |
|----------------------------|------------|--------|
| **`prod`** | Kizito Path A — EAS `deploy-testflight.yml` | `com.beatset.app` |
| **`staging`** | Kwoopnan friend — Codemagic | `com.healthyapp.tfpreview` |
| **`dev`** | Sync target only (no TF auto-deploy) | — |

```bash
make push-sync            # api + mobile → origin/dev
make push-sync-staging    # mobile → origin/staging (Codemagic / Kwoopnan)
make push-sync-prod       # mobile → origin/prod (EAS / Kizito)
```

## Environments

| Env | API | Website / invites | Mobile binary | Seed flags (typical) |
|-----|-----|-------------------|---------------|----------------------|
| **Local** | `localhost` / docker Postgres | local or unset | Dev client | `SEED_DEV_FIXTURES=true`, `SEED_APPLE_PRODUCT_LIVE=false` |
| **Staging** | `https://stage-api.beatset.tech` | `https://stage.beatset.tech` (`WEBSITE_URL`) | Friend TestFlight (`LINK_HOST=stage.beatset.tech`) | `SEED_DEV_FIXTURES=false`, live Apple product when ASC sandbox SKU exists |
| **Production** | Production API host | `https://beatset.tech` | Store / production TestFlight (`LINK_HOST=beatset.tech`) | `SEED_DEV_FIXTURES=false`, `SEED_APPLE_PRODUCT_LIVE=true`, Beatset bundle + IAP ids |

Rules:

- One API base URL ↔ one mobile `EXPO_PUBLIC_API_URL` / `BETTER_AUTH_URL` pair ↔ one `WEBSITE_URL` / `LINK_HOST`.
- Never point a store binary at staging, or a throwaway TestFlight id at prod
  membership products, without intending to.
- One invite host claims one app. Do not put both `com.beatset.app` and
  `com.healthyapp.tfpreview` in the same association file.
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

## Usual ship loop (store iOS — Kizito)

1. Land work on monorepo `dev` → **push** (monolith + `make push-sync`).
2. Confirm Render tracks `healthy-api` **`dev`** and has migrated.
3. Seed / verify prod catalog if needed.
4. Promote mobile to Path A CI: **`make push-sync-prod`** (writes `healthy-mobile`
   **`prod`**). EAS Workflow
   [`.eas/workflows/deploy-testflight.yml`](../apps/mobile/.eas/workflows/deploy-testflight.yml)
   then:
   - **Same fingerprint as an existing production iOS build** → OTA (`production`)
   - **New fingerprint** → production build → EAS Submit to TestFlight only
     (not App Review). A TestFlight workflow job that takes an EAS `build_id`
     needs a paid Expo plan; this account uses the free-plan submit job.
5. Smoke TestFlight ([`store-compliance.md`](store-compliance.md)).
6. ASC → attach build → **Submit for Review** (human).

### Friend TestFlight (Kwoopnan)

1. `make push-sync-staging` → `healthy-mobile` **`staging`**
2. Codemagic workflow **iOS TestFlight (friend account)** on branch **`staging`**
   (`com.healthyapp.tfpreview`) — see [`codemagic-ios.md`](codemagic-ios.md).

### EAS Workflow setup (once — Kizito)

1. Expo → **healthy** → connect GitHub **`GuildGamer/healthy-mobile`**.
2. EAS **production** env: `IOS_BUNDLE_IDENTIFIER=com.beatset.app` (also in
   `eas.json` production `env`).
3. Apple credentials = Kizito Path A for EAS Submit / TestFlight job.
4. Workflow runs on satellite **`prod`** pushes (`make push-sync-prod`), or
   `eas workflow:run .eas/workflows/deploy-testflight.yml`.

### Codemagic setup (once — Kwoopnan)

In Codemagic, set the app to watch **`staging`** only (not `dev` / `prod`).
Refresh config after sync. Details: [`codemagic-ios.md`](codemagic-ios.md).

OTA / channels: [`releases.md`](releases.md).

## Make targets

```bash
make sync-deploy-api       # healthy-api → origin/dev
make sync-deploy-mobile    # healthy-mobile → origin/dev
make push-sync             # both → origin/dev
make push-sync-staging     # healthy-mobile → origin/staging (Codemagic)
make push-sync-prod        # healthy-mobile → origin/prod (EAS Path A)
```
