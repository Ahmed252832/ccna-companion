# CCNA Companion

Bilingual CCNA study companion with a standalone web app and Android app. This repository is kept on the E: drive and does not require ChatGPT to run.

## Folders

- `ccna-companion/` — Android Studio source, tests, and cloud setup notes.
- `ccna-companion-standalone/` — Vercel-ready standalone web app, tests, and Supabase schema.
- `ccna-companion-web/` — earlier Sites source retained for reference.
- `releases/` — debug APKs and web deployment archives.
- `qa-screenshots/` — local verification screenshots.
- `source-materials/` — the provided CCNA roadmap PDF.
- `toolchain/` — local Android SDK, JDK, and emulator data; excluded from Git because it is large and can be reinstalled.
- `history/` — archived Git history of the earlier Sites source; excluded from the new repository.

Live web app: https://ccna-companion-tau.vercel.app/

Run `node test/smoke.cjs` inside `ccna-companion/` for the core study flow checks.

The study app exists in three copies (Android assets, standalone web, legacy web). Edit shared study files in `ccna-companion/app/src/main/assets/` and web-only files in `ccna-companion-standalone/dist/`, then run `node tools/sync-assets.cjs` to update the other copies. `node tools/sync-assets.cjs --check` fails if any copy is out of date.

Tests:

- `node ccna-companion/test/smoke.cjs` and `node ccna-companion/test/accounts.cjs`: study flows and the account screens.
- `node ccna-companion/test/tools.cjs`: the subnetting trainer (3,000 random questions) and IOS command matching.
- `node ccna-companion/test/labs.cjs`: the network-lab simulator (15 labs: IOS shell modes, VLANs and trunks, router-on-a-stick, STP, static and OSPF routing, IPv6, SSH, DHCP, ACLs, PAT, EtherChannel, port security, troubleshooting, ping failure reasons).
- `node ccna-companion/test/review.cjs`: spaced-repetition grading, the mistake notebook, saved questions and the readiness estimate.
- `node ccna-companion-web/test/cloud.cjs`: the web account bridge against an in-memory Supabase (sign-in errors, sign-up, email links, password reset, session expiry, conflict merge).
- `node ccna-companion-standalone/test/auth-e2e.cjs`: the full web app in a headless browser against a mock Supabase. Needs Playwright (`npm i -D playwright && npx playwright install chromium`).
- `node ccna-companion-standalone/test/ux-e2e.cjs`: setup wizard, desktop layout, compact lists, search, keyboard shortcuts, dialogs and offline start-up, in a headless browser. To build the Android app, open `ccna-companion/` in Android Studio or run its Gradle wrapper with JDK 17 and Android SDK Platform 34. For web deployment, use `ccna-companion-standalone/` and its Vercel configuration. See each folder's README for details.

Only Supabase's publishable key appears in client assets. Keep service-role keys and database passwords out of this repository. The GitHub repository is currently public, so treat everything committed here as public.
