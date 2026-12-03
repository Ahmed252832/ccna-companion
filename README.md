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

Live web app: https://ccna-companion-standalone.vercel.app/

Run `node test/smoke.cjs` inside `ccna-companion/` for the core study flow checks. To build the Android app, open `ccna-companion/` in Android Studio or run its Gradle wrapper with JDK 17 and Android SDK Platform 34. For web deployment, use `ccna-companion-standalone/` and its Vercel configuration. See each folder's README for details.

Only Supabase's publishable key appears in client assets. Keep service-role keys and database passwords out of this repository. The repository is private by default.
