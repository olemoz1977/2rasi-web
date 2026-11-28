# 2rasi Praktika v1
## Scope
One deterministic engine, a versioned scenario registry, LT browser UI, passkey accounts, a dedicated Cloudflare Worker/D1 learning service and server-verified unlocks. Demo/level 1 works without an account. Level 2 requires a qualified level-1 attempt saved in an account. Completion alone does not unlock it. Self-reflection tool results are not imported as competence scores.

## Modules
- engine.mjs: pure condition evaluator, state transitions, replay, criteria, unlock rules.
- content/: scenarios contain states, conditions, consequences and criteria; no new engine code is required to add a scenario.
- content/catalog.mjs: levels, prerequisites and methods. Add a scenario and register it here.
- app.mjs: responsive client, browser-local draft, explicit guest import, account history and theory.
- workers/praktika/: WebAuthn/passkeys, hashed bearer sessions, replay, persistence and account deletion.
- .github/workflows/praktika-platform.yml: exhaustive reachable-state engine checks; real browser choice coverage; mobile/desktop PNGs; virtual passkey and real local Worker integration; deployment on merge.

## Identity
Accounts use discoverable passkeys; no custom password hashing or email delivery service. A learner chooses a display name, creates a passkey, then uses a synced passkey or adds another authenticator. A lost single-device key without any surviving session cannot be recovered in v1. UI states this before registration. Biometric data stays in the device. Sessions are random 256-bit bearer values stored only in sessionStorage; only hashes are stored server-side; 7-day server expiry. Production identity is canonical at https://2rasi.com; .lt can run guest practice, but cannot share localStorage or WebAuthn identity with .com.

## Progress
Server ignores client scores and replays stable choice IDs against the submitted exact scenario version. It checks authenticated identity and level prerequisites before accepting attempts. attemptId is idempotent per learner. Qualified historical attempts remain valid after editorial updates. New versions reject old unsubmitted drafts explicitly instead of reinterpreting them silently. Learning levels are application practice milestones, not psychometric or professional certification. Guest imports are learner-chosen local histories, replayed but not proctored.

## Content authoring
Copy a content module; retain neutral IDs, explicit version, initial state, start node, criteria, required criterion IDs and outcome cases. A node has a title/body, optional state-dependent bodyCases and conditional choices. A choice has id/text, set/add effects and next/nextCases. Expressions are whitelisted arrays (eq, gte, lt, and, or, not), never executable source supplied by learners. validateScenario and the reachable-state test catch dead ends, unreachable choices and missing transitions. Keep the graph finite (100-step maximum). For a new topic add its method card and prerequisites.

## Language
The engine contains no scenario prose. LT content is separated into versioned content modules; neutral IDs/criteria/events and locale are preserved. EN is intentionally not offered as a partly translated experience. Future locale modules must mirror stable IDs and run the same transition tests plus bilingual editorial review. No profile or progress reset on language change.

## Deployment
The existing 2rasi site remains buildless. /praktika/ is noindex during the pilot and intentionally absent from both sitemaps. Existing routes/tests/research stores remain separate.
Cloudflare account/token are the repository's existing deployment variables/secrets. New learning data goes to a separate database named 2rasi-praktika; research tables are not touched. The pipeline verifies health/CORS before writing the API endpoint to config.js. Hostinger then deploys the activation commit. No manual production migration or secret is exposed in source.

## Validation and limits
PNG artifacts cover every reachable choice ID using a representative history, not every combinatorial history. Unit tests enumerate reachable state/node combinations. CI uses virtual WebAuthn, local D1 and localhost; physical Android/iOS passkeys, actual Hostinger sync and production round-trip still require post-deployment verification. No screenshot or test is marked passed merely because this source exists. Mobile state transitions preserve visible focus. Local drafts can be resumed; local data can be cleared. Accounts and their server history can be deleted. Rate-limit keys store a time-bucketed hash rather than raw IP. Hosting-provider operational logs follow account settings.
