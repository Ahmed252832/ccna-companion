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

The Supabase project, email/password Auth, confirmation redirect, and `user_progress` RLS schema are configured. Create an account in the app, confirm its email, and sign in. Use the same account on a second device to restore progress. The first account to sign in can claim existing local progress if its cloud row is empty. A later account does not inherit it.

The web edition saves reminder preferences but does not send scheduled notifications. Android sends the configured notifications. The web interface labels this limitation beside the reminder controls.

If the Supabase project changes, rerun `./configure-cloud.ps1 -ProjectUrl 'https://YOUR-PROJECT.supabase.co' -PublishableKey 'sb_publishable_...'`, apply [schema.sql](schema.sql) in the new project's SQL Editor, redeploy the web folder to Vercel, and rebuild the Android APK.

Only the publishable/anon key belongs in these public files. Never put a Supabase secret or service-role key here. Cloud changes made on two offline devices at the same time currently use last-write-wins behavior.

## Updating

The source app assets live in `../ccna-companion-web/dist/`. After a tested web update, copy the contents of that `dist/` folder into this `dist/`, then recreate `ccna-companion-site.zip` from the files inside `dist/`. You may instead maintain this folder as its own Git repository.
