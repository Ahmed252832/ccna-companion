# CCNA Companion — standalone web edition

This folder runs independently of ChatGPT Sites. The web app is in `dist/`; it has no runtime connection to ChatGPT or OpenAI. Upload `dist/` to any static hosting service that serves HTTPS, such as Netlify, Cloudflare Pages, or GitHub Pages at a root URL. The included `netlify.toml` sets `dist` as the publish directory for Netlify Git or CLI deployments.

Live Vercel URL: <https://ccna-companion-standalone.vercel.app/>. The project belongs to the signed-in Vercel account. The Supabase project is `xztyifucmtmooeamxeus`, and `dist/cloud-config.js` plus the Android `cloud.json` contain only its publishable key. The `user_progress` table has Row Level Security; users sign in with their own email and password.

## Publish to your own Vercel account

1. Connect your Vercel account to Codex, or sign in to the [Vercel CLI](https://vercel.com/docs/cli) on your computer.
2. From this folder, run `vercel deploy --prod`. The included `vercel.json` tells Vercel to publish `dist/` without a build step.
3. Save the resulting `*.vercel.app` URL. Keep the project in your own Vercel account so the live link does not depend on ChatGPT Sites.

Vercel's dashboard can also import a Git repository containing this folder. Select Other as the framework and use `dist` as the Output Directory.

## Netlify alternative

1. Sign in to your own Netlify account at <https://app.netlify.com/>.
2. Use Netlify Drop at <https://app.netlify.com/drop> and drop the `dist` folder, or upload `ccna-companion-site.zip`.
3. Save the resulting `*.netlify.app` link. Keep the site in your own account so you can edit and redeploy it later.

Do not use an unclaimed anonymous deploy for your permanent link: it can be removed after one hour. Netlify's Git or CLI deployment also works with this folder.

## Move your study progress

Progress from the older ChatGPT Sites link stays in that browser until you export it. Progress made after signing in on the Vercel site syncs through your Supabase account.

1. On the current CCNA Companion web link, open Settings and choose **Download backup**.
2. On the Vercel link, create an account, confirm your email, and sign in. Open Settings and choose **Import backup**. This replaces progress already stored in that account.
3. Keep a copy of the downloaded JSON file as a backup.

## Login and cross-device sync

The Supabase project, email/password Auth, confirmation redirect, and `user_progress` RLS schema are configured. Version 3.11 of the account system works like this on both web and Android:

- **Sign in / Create account** tabs, with show-password buttons, a password strength meter, and a confirm-password field. New passwords need at least 8 characters.
- **Email confirmation**: after sign-up the app shows a "Check your inbox" screen with a resend button (60-second cooldown). The link in the email opens this site, which signs the user in automatically and removes the tokens from the address bar. Expired or already-used links show a clear message with a button to request a new one.
- **Forgot password**: sends a reset link. The link opens a "Set a new password" screen. Signed-in users can also change the password in Settings.
- **Clear errors in Bangla and English**: wrong password, unconfirmed email, existing account, weak password, rate limits, and no internet each have their own message. The email field keeps its value after a failed attempt.
- **Session handling**: expired access tokens are refreshed automatically. If the server revokes the session, the app returns to the sign-in screen with a notice instead of silently stopping sync. Cached progress stays on the device.
- **Sync status** in Settings shows when progress last synced, whether a change is waiting, and has a **Sync now** button.
- **Two devices**: each upload only replaces the version that device last saw. If another device saved in between, the app merges both (completed lessons, study time, quiz history, mock results) and uploads the result.

The first account to sign in on a device can claim existing local progress if its cloud row is empty. A later account does not inherit it.

In Supabase → Authentication → URL Configuration, keep the Site URL set to the Vercel address. If you deploy the web app at another address, add that address to **Redirect URLs** so confirmation and reset links return there.

The web edition saves reminder preferences but does not send scheduled notifications. Android sends the configured notifications. The web interface labels this limitation beside the reminder controls.

If the Supabase project changes, rerun `./configure-cloud.ps1 -ProjectUrl 'https://YOUR-PROJECT.supabase.co' -PublishableKey 'sb_publishable_...'`, apply [schema.sql](schema.sql) in the new project's SQL Editor, redeploy the web folder to Vercel, and rebuild the Android APK.

Only the publishable/anon key belongs in these public files. Never put a Supabase secret or service-role key here.

## Updating

Shared study files are kept in `../ccna-companion/app/src/main/assets/`; web-only files (`cloud-bridge.js`, `web.js`, `web.css`, `index.html`) live here in `dist/`. After an edit, run `node ../tools/sync-assets.cjs` from this folder, run the tests, then recreate `ccna-companion-site.zip` from the files inside `dist/`.

`node test/auth-e2e.cjs` runs the whole web app in a headless browser against a mock Supabase and checks every login path. It needs Playwright.
