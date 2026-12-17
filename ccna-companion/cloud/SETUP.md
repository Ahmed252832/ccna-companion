# Account sync setup

Cloud sync is configured for the user's Supabase project `nobfupbkdhdpuwpgwvpz` (Mumbai). The public web app is at <https://ccna-companion-tau.vercel.app/>. The project URL and publishable key are in the Android `cloud.json` and standalone web `cloud-config.js`. The `user_progress` table and RLS policies have been applied and verified; anonymous table access is revoked. Email confirmation is turned off so people can sign in right after creating an account, and the Auth Site URL points to the Vercel app.

For a student to use the configured app:

1. Open the Vercel link or install Android version 3.11, then choose **Create account**.
2. Open the confirmation email. The link opens the web app and signs in there; on Android, return to the app and sign in with the same email and password. "Forgot password?" sends a reset link that opens the web app's "Set a new password" screen.
3. Sign in with the same account on another device to load the saved progress. Use a separate account for a separate student's data.

If the project must be recreated later, use these steps:

1. Create a Supabase project you control. In Authentication, enable email/password sign-in and email confirmation. Configure the confirmation email's Site URL and sender for your project.
2. Run `schema.sql` in that project's SQL Editor. The `user_progress` table has row-level security: an authenticated account can read and change only its own row.
3. Copy the project's HTTPS URL and **publishable** (or legacy `anon`) key into `app/src/main/assets/cloud.json`. Never use a `service_role` or secret key in the APK.
4. Rebuild the APK with `gradlew.bat assembleDebug`. Install it as an update. Existing local progress is offered to the first account that signs in on that phone if that account has no cloud progress. Later accounts do not inherit the first person's data.
5. Test with two email accounts and two devices: mark a lesson on device A, wait for sync, sign in to the same account on B, then verify a different account sees only its own progress.

The app caches each account separately on the device. Changes made while offline are uploaded when the app is next online. Uploads are conditional on the cloud row's `updated_at`: if another device saved first, the app merges both versions (completed lessons, study time, quiz statistics, mock history) and uploads the result. This uses the existing `Update own progress` policy; no schema change is needed.

The publishable key is intentionally public in a client app. Keep row-level security enabled; do not loosen the policies above.
