# CCNA Companion — version 3.13

An Android study planner for a CSE student using Jeremy's IT Lab's CCNA v1.1 playlist while tracking the published CCNA v2.0 additions. All project files live under E:\CCNA-Companion.

## New in 3.18

- **Your shelf on Today**: after sign-in, the landing page's seven volumes sit at the top of Today. Each spine fills up with your own progress: readiness for the five exam domains, labs completed, and reviews due. Tap a domain to open its readiness breakdown, Labs to open the lab list, or Review to open the review hub.
- **The landing page inside the app**: Settings → About CCNA Companion opens the full landing page while signed in, with "Continue studying" in place of the sign-up buttons.
- **Editorial Settings**: Settings is now a list of numbered sections (01 Account, 02 Language, 03 Appearance…), each with a serif title and description on the left and its controls on the right. Appearance uses ink and paper colour swatches, and the web backup tools sit inside Study preferences.

## New in 3.17

- **New look across the whole app**: an editorial theme with ink-navy and bone-paper colour schemes, a copper accent, large serif headlines, small spaced-out capital labels, thin rules and flat square cards. New users start in the dark ink theme; Settings → Appearance still switches to light. The Android status and navigation bars match.
- **Website landing page**: first-time visitors see a landing page before sign-in. It has a bookshelf of seven coloured "volumes" (the five exam domains, Labs and Review). Tap a volume to see its exam weight, lesson count and practice questions. The page also shows live counts of lessons, questions, labs and mock-exam questions, a numbered feature list, and buttons for sign-up, sign-in and the Android APK. Returning visitors go straight to sign-in, and "About CCNA Companion" on the sign-in screen brings the landing page back.
- Exam domains on the readiness screen wear their volume colours.

## New in 3.16

- **Four new labs (15 in total)**:
  - **Router-on-a-stick**: 802.1Q subinterfaces with `encapsulation dot1q`, and a trunk to the router so VLAN 10 and VLAN 20 can talk.
  - **Spanning tree**: see why the access switch won the root election, move the root to the core switch with `spanning-tree vlan 1 root primary/secondary`, find the blocked port in `show spanning-tree`, then switch to Rapid PVST+. The diagram marks the root and the blocked port.
  - **IPv6**: `ipv6 unicast-routing`, IPv6 interface addresses, a static `ipv6 route`, and ping across. Also `show ipv6 interface brief` and `show ipv6 route`.
  - **Port security**: access mode, `maximum 1`, sticky learning, a rogue device on a hub that err-disables the port, and recovery with `shutdown` / `no shutdown`. Also `show port-security interface` and `show interfaces status`.
- Clearer ping messages when your own gateway doesn't answer.

## New in 3.15

- **Exam readiness dashboard** (Today → Exam readiness): one readiness estimate plus a score for each of the five CCNA v2.0 domains, weighted like the exam. It combines lessons, spaced-review strength, your latest mock and labs. You also get weak spots with one-tap quizzes, a single **Study next** pick (due reviews, mistakes, weakest topic, a matching lab, a mock or your next lesson), an exam-date countdown with the pace you need, and your mock-score trend.
- **Six new labs (11 in total)**: hand out addresses with **DHCP** (`ipconfig /renew` on the PCs), block a host with a **standard ACL**, share one public address with **PAT** (default route, `ip nat inside/outside`, `show ip nat translations`), and bundle two links with **LACP EtherChannel** and trunk them. Two **troubleshooting labs** start broken, with a "where to look" hint before the fix. The simulator now models trunks across switches, EtherChannel, ACLs, NAT and DHCP, and supports `interface range`. Each lab saves your configuration so you can carry on later.
- **Smarter review**: flashcards are graded Again / Hard / Good / Easy, and each button shows when the card will come back. A 7-day forecast and a mastered / learning / new bar sit on the review hub. The **Mistake notebook** collects questions you missed; two right answers in a row clear each one. **Save** any question, in a quiz or in mock-exam review, and add your own notes.
- **Easier to use**: one search box (🔍 or `/`) covers lessons, labs, IOS commands, questions and settings. **Pick up where you left off** brings you back to an unfinished lab or mock. Settings add a **text size** option, **Install the app** on the website, a direct **Android APK** download link and a keyboard-shortcut list.

## New in 3.14

- **Network labs** (Practice → Network labs): five hands-on labs on a live topology — bring up a router link, separate departments with VLANs, connect two LANs with static routes, let OSPF find the routes, and lock down a router with SSH. Type real IOS commands into each device's console (user, privileged, config, interface, router, VLAN and line modes; abbreviations, the `do` prefix, Tab completion and ↑/↓ history). `show ip interface brief`, `show ip route`, `show running-config`, `show vlan brief` and `show ip ospf neighbor` reflect what you configured. Ping between devices: the packet animates along its path, and a failed ping explains the hop and the reason. Objectives tick off live.
- **XP, levels and badges**: lessons, quizzes, mock exams, practice tools and labs earn XP. Climb from Cable Rookie to Network Architect, fill a daily XP goal ring (30/60/100/150), see the last 7 days and where your XP comes from, and unlock 21 badges. Level-ups, badges and goals are celebrated with a short animation (it respects reduced-motion settings).
- **Premium look**: a first-run tour, smoother screen transitions, a wide two-column lab layout on desktop, and polished dark mode for every new screen. Existing users keep their progress and their earned badges appear quietly, without a burst of pop-ups.

## New in 3.13

- **Subnetting trainer** (Practice → Practice tools): unlimited random IPv4 questions on network and broadcast addresses, first and last usable hosts, host counts, masks, prefixes, wildcard masks, the smallest subnet for a number of hosts, and whether two hosts share a subnet. Every answer comes with step-by-step working using the block-size method. Practice mode keeps a streak; the 10-question timed sprint saves your best score and time. Choose last-octet (/24–/30) or all prefixes (/8–/30).
- **IOS command practice**: 63 tasks across device basics, interfaces, VLANs and trunks, STP and EtherChannel, routing and OSPF, DHCP/NAT/NTP/syslog, and ACLs/SSH/port security. Type the command at a realistic prompt such as `SW1(config-if)#`; IOS-style abbreviations (`conf t`, `sh ip int br`, `int g0/1`) are accepted. Each answer explains what the command does. Includes hints, show-answer, topic filters, per-topic accuracy and a searchable command reference.
- Progress in both tools is saved with your account and syncs between devices.

## New in 3.12

- First-time setup is a three-step guide (where you are, schedule, reminders) instead of one long form.
- Today puts the next lesson, study links, timer and **Mark lesson complete** in one card at the top. The lesson checklist and lab tracker fold away, and Today's priorities no longer repeat the lesson.
- Roadmap, Resources and Practice use compact rows: a one-tap completion circle, small Videos/Notes/Card buttons, and a search box in Practice. The Resources list is about 40% shorter on a phone.
- Styled confirmation dialogs replace the browser pop-ups for finishing a mock, resetting progress and importing a backup.
- On tablets and computers the content is centred; on wide screens navigation moves to a sidebar and Today, Roadmap, Resources and Practice use two columns.
- Quizzes and the mock exam work from the keyboard on computers (1–4 to answer, Enter to continue, ← → between mock questions).
- Larger text in buttons and notes, especially in Bangla.
- Fixed: on phones the last item on each screen (for example Reset in Settings) was hidden under the bottom navigation bar.
- The website works offline after the first visit (it is cached by a service worker); progress syncs when the connection returns.

## New in 3.11

- Redesigned sign-in screen with separate Sign in / Create account tabs, show-password buttons, a password strength meter, and confirm-password on sign-up.
- Forgot password, resend confirmation email, and change password in Settings.
- Bangla and English messages for every sign-in error, including no internet, unconfirmed email, and an email that already has an account.
- A revoked or expired session now returns to the sign-in screen with a notice. Before, the app looked signed in but stopped syncing.
- Settings shows sync status and last sync time, with a Sync now button. The app also syncs when it returns to the foreground.
- Progress from two devices is merged instead of the last save overwriting the other.
- Settings → **Where videos play**: keep videos in the app, or open them in the YouTube app so a YouTube Premium account plays them without ads. If the YouTube app isn't installed, the video opens in the browser. The study timer pauses while you're in YouTube.
- Today shows a day streak, this week's study time, quiz accuracy, and the last mock score. Mock results name the five exam domains.

## Included

- Bangla and English interface, with a language switch during setup and in Settings.
- Onboarding for current lesson, daily minutes, weekly study days, target exam date, and reminder time.
- Today's lesson and a rolling seven-day preview that redistributes remaining topics over the available study days before the chosen exam date, or a one-year planning horizon when no date is chosen. Missed study days are counted from the day this planner starts tracking them.
- A one-year roadmap, all 67 public study-note topics, and 13 explicit v2.0 supplement cards.
- Overall Progress lets students undo the last marked lesson or remove completion from any finished lesson. The percentage and current lesson update immediately.
- Account login and per-user cloud sync are configured for the user's Supabase project. Email confirmation is turned off, so new accounts can sign in immediately. The first account can claim existing local progress when its cloud row is empty. See `cloud/SETUP.md`.
- Resource library with search. Topic video lists and notes open inside the app; the Cisco PDF opens in a PDF-capable app.
- A manually started study timer counts while this app is in the foreground, automatically pauses when you leave it, and records time and overtime by topic.
- Light and dark mode, saved on the phone.
- The exam date starts empty and can be set or cleared by the student in Settings.
- A daily inexact notification on selected study days, restored after a phone restart.
- A Practice screen with 13 bilingual v2.0 study cards, 12 original bilingual flashcards and one core multiple-choice self-check question per topic. Topic quizzes now include additional multiple-choice questions from the mock bank; mixed sessions contain five questions.
- Topic-wise v1.1 flashcard quizzes sourced from the linked Jeremy's IT Lab Anki decks. All 67 v1.1 topics have at least nine text questions. The Practice topic list follows the exact 80-card order of Resources → All.
- Study preferences now show all 80 cards in the same order as the roadmap, including clearly labeled v2.0 additions. New setups can start at any card. Existing v2.1 selections are migrated from their old v1.1 topic number to a stable card ID without replacing saved progress.
- Today's lesson places quick study links above the timer controls. They stay visible after starting or pausing study. Each of the 67 v1.1 topics and 13 v2.0 addition cards opens its own topic-specific video list. Every link opens a direct YouTube watch URL, without a full playlist parameter. v2.0 cards also retain the Cisco blueprint, related v1.1 videos and notes, study cards, and quizzes. The v2.0 lists identify Learn with Cisco and independent sources and explain where a lesson covers only part of a topic.
- Local review scheduling: a missed question returns the next day; correct answers return after 3, 7, then 14 days. The Practice screen shows due and new counts.
- Today now ranks due reviews, topics missed in quizzes or the latest mock, and the current lesson. The seven-day preview shows reviews due on planned study days.
- A 40-question, 120-minute bilingual practice mock draws from 112 questions, including 20 original troubleshooting and decision scenarios. Each attempt selects a new set covering the five CCNA v2.0 blueprint domains in a 10/10/8/8/4 distribution and includes a scenario from each domain. No question from the immediately previous attempt appears in the next one, and answer choices are shuffled. It saves answers and the running deadline across app relaunches, then shows a score, domain results, attempted weak topics, and every question's correct answer and explanation. It is not an official Cisco exam or an exact copy of its question format.
- Topic quizzes also include the mock bank's additional multiple-choice questions where available. Each topic has a locally saved lab status: not started, practiced, can do independently, or practice again. The topic video list supplies a lab suggestion when one is available; labs run outside this app.
- Settings have separate controls and times for study-day, due-review, and missed-day reminders. Missed-day reminders are off by default and require timed study to be absent that day. Android schedules one-shot inexact alarms, which are restored after a reboot.

The v1.1 questions use the source decks' original English wording. The interface and self-grading controls are bilingual. Users think of an answer, reveal the deck answer, and mark themselves right or wrong. Seventy-one decks supplied 2,152 usable text cards; cards shared across related topics give 2,249 topic-question entries. Image-only cards are omitted. The Life of a Packet and Complete Cheatsheet cards use clearly named related source decks because those two resources have no standalone flashcard deck.

The 13 v2.0 multiple-choice questions and 156 new bilingual flashcards are original self-check exercises based on the published objective topics and vendor documentation. The mock bank contains those 13 questions, 27 additional original questions, 52 more multiple-choice exercises adapted from the bilingual flashcards, and 20 original scenario questions. Flashcards have no external source links in the student interface. Users reveal an answer and grade themselves; missed cards return the next day, while correct cards return after 3, 7, then 14 days. The practice mock does not replace configuring and troubleshooting in a lab. Packet Tracer is not embedded in this app.

The 13 v2.0 supplement cards sit beside the v1.1 topics in the roadmap and can be filtered in Resources. Each has a direct topic video list from Learn with Cisco and/or DevOps Simplified, separate from the related v1.1 Jeremy videos. The OSPFv3 card uses Cisco's official lesson because the independent lesson's captions contain an unresolved lab inconsistency. SFTP/SCP and Ansible put the official Cisco lessons first; brief independent lessons remain as supplements. The Complete Cheatsheet has no matching lecture in the source playlist, so its video list contains the CCNA Mega Lab as a revision video.

## Download the app (automatic builds)

Every change to the Android app on `main` is built by GitHub Actions (`.github/workflows/android-apk.yml`) and published on the repository's Releases page. The newest APK is always at:

https://github.com/Ahmed252832/ccna-companion/releases/latest/download/CCNA-Companion.apk

Open that link on an Android phone, open the downloaded file, and allow installing from that source if asked. The first time, uninstall any CCNA Companion installed from an older APK, because those were signed with a different key; after that, new builds install over the top. The release signing key is stored as the `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` repository secrets (key alias `ccna`). Keep a private backup of it: Android only installs updates signed with the same key.

## Open in Android Studio

1. Open `E:\CCNA-Companion\ccna-companion` as a project.
2. Use a JDK 17 installation and install Android SDK Platform 34 in Android Studio.
3. Sync Gradle, then run the `app` configuration on an Android 8.0+ emulator or device.

To build an APK from a configured environment:

```powershell
.\gradlew.bat assembleDebug
```

The APK is generated at `app\build\outputs\apk\debug\app-debug.apk` after a successful build. The newest prebuilt debug APK is version 3.10 at `E:\CCNA-Companion\releases\CCNA_Companion_v3_10\CCNA_Companion_v3_10_debug.apk`. Version 3.11 must be built from this source; copy the result to `releases\CCNA_Companion_v3_11\`. Earlier APKs remain in their versioned release folders.

## Local checks

```powershell
node test\smoke.cjs
node test\accounts.cjs
```

The smoke test checks topic-only video lists and direct watch links, quick study links after timer start and pause, all 80 study-preference options, migration of old selections, starting at a v2.0 card, setup, language switching, lesson progression, roadmap, library, quizzes, flashcard self-grading, review dates, adaptive priorities, the weighted mock's save, expiry, score and answer review, reminder preferences, and local persistence. A debug APK was built with JDK 17 and Android SDK Platform 34 available under `E:\CCNA-Companion\toolchain\android-build`.

The APK was installed on an Android 14 emulator. Setup, Bangla/English switching, light/dark mode, lesson completion, the v2.0 resource filter, in-app YouTube playback and notes, and saved progress after relaunch worked in the first-version test. A one-minute timer counted 12 seconds while the app was open, paused on Home, and showed overtime both on the timer and beside the lesson. Time spent viewing notes inside the app was counted. After a force-stop and relaunch, Android's alarm list again contained the study reminder. The second-version Practice screen displayed five-question sessions and answer feedback in the emulator.

For version 2.1, the Android 14 emulator showed v1.1 questions in Resources order, revealed source-deck answers, accepted self-grading, advanced to the next question, and retained the answer count after force-stop and relaunch. No AndroidRuntime crash was logged during that check.

For version 3.0, the APK was installed as an update over version 2.1 on the Android 14 emulator. The existing progress (1 of 80) and recorded study overtime remained visible. Settings showed the interleaved v1.1/v2.0 selection list, including the v2.0 cable card at position 3. The updated package reports versionCode 5/versionName 3.0, and its debug signature verified.

For version 3.2, the Android 14 emulator showed the current topic's study links immediately above the timer. Opening the Interfaces and Cables video list displayed only its lecture and lab videos. The final APK installed successfully as an update and reports versionCode 7/versionName 3.2; its debug signature verified.

For version 3.3, all 13 v2.0 cards have direct topic video lists reachable from Today, Roadmap, Resources, Practice, and the study card. The smoke test checks all 80 lists, direct watch links, the v2.0 cable flow, and the Cisco OSPFv3 replacement. The debug APK built as versionCode 8/versionName 3.3 and installed as an update on the Android 14 emulator. Existing progress, English language, and dark mode remained. Resources → v2.0 additions → cable topic opened its own video list, and its direct watch button played the selected video inside the app. APK signature verification passed.

For version 3.4, all 13 v2.0 topics have 12 new bilingual flashcards plus their existing multiple-choice question. A topic session shows all 13 questions. Mixed sessions include v1.1 flashcards, v2.0 flashcards, and a v2.0 multiple-choice question. The smoke test checks counts, unique IDs, both languages, answer reveal, grading, and saved review dates.

The version 3.4 APK installed as an update on the Android 14 emulator and reports versionCode 9/versionName 3.4. The Practice screen showed 13 questions on the first v2.0 topic, and opening its quiz showed question 1 of 13. Existing app data and English/dark preferences remained after installation.

For version 3.5, the Android 14 emulator showed the adaptive Today card, 40-question mock, persisted answer and running deadline after force-stop/relaunch, domain score, and reminder controls. AlarmManager contained separate study, review, and optional missed-day alarms after the settings were saved. A deliberately early mock submission revealed that unanswered questions should not count as weak-topic evidence; this was corrected and covered by the smoke test. The final APK was rebuilt after that correction.

Version 3.6 fixes three debug findings: the timer now credits study time on both sides of midnight instead of dropping an active session at the day boundary; an active mock no longer queues a hidden topic quiz or study card; and notification permission is requested only after a user saves enabled reminders, not on every launch or when all reminders are disabled. The smoke test includes active-mock navigation, reminder bridge behavior, and a simulated midnight rollover.

The final v3.6 APK installed over v3.5 on the Android 14 emulator without clearing saved progress. With notification permission revoked, turning all three reminders off and saving produced no permission dialog and left zero active CCNA alarms. Turning them back on and saving displayed Android's permission dialog; allowing it restored all three alarms. No AndroidRuntime fatal exception was logged during this check.

Version 3.7 expands the mock question bank to 92 and selects 40 questions by domain quota for each attempt. It records recent question IDs and usage on the device so the next attempt has no question in common with the previous one, even after relaunch. It also randomizes answer choice order while preserving answers and grading for resumed attempts.

The v3.7 smoke test passed consecutive mock rotation, answer order persistence and grading, legacy result display, and the existing study flows. The APK built and installed over v3.6 on the Android 14 emulator. One completed topic, English language, dark mode, and prior mock history remained after the update. The package reports versionCode 12/versionName 3.7, its debug signature verified, and no AndroidRuntime fatal exception appeared during launch.

Version 3.8 adds 20 scenario questions, makes the broader multiple-choice bank available in topic quizzes, tracks lab confidence by topic, and recomputes the next seven study days from remaining topics and the user's optional target date. Missed study days are counted from the first v3.8 plan day, so previously recorded days are not inferred as missed.

Version 3.9 adds direct completion correction in Overall Progress and prepares email/password accounts with per-user local caches and Supabase sync. Account tokens stay in native Android code; the refresh token is encrypted with Android Keystore, and its preferences are excluded from device backups. The supplied `cloud.json` is intentionally blank because no Supabase project has been provided. A live two-device sync test remains pending project setup; the APK runs with local progress until then.

Version 3.10 connects the Android APK and independent Vercel web app to Supabase project `nobfupbkdhdpuwpgwvpz`. The `user_progress` table uses RLS for each authenticated user, and anonymous table access is revoked. A live test confirmed two accounts can sign in, one can save and restore its progress, and the other cannot read or overwrite it; the temporary users and rows were deleted afterward. The Android emulator showed the account sign-in screen after installing versionCode 15/versionName 3.10. The APK build and signature check passed. A physical two-device session has not yet been tested.

The v3.9 smoke test covered mistaken completion and undo, overall progress, current-lesson repair, and existing study flows. A separate account UI test exercised sign-in, sign-out, switching between two simulated accounts, and distinct progress and appearance settings. The Android 14 emulator installed v3.9 over v3.8 without losing its completed lesson, language, theme, or lab status. The final package reports versionCode 14/versionName 3.9, its APK Signature Scheme v2 verified, and no AndroidRuntime fatal exception was found in the launch log. Supabase authentication and remote sync could not be tested live without a configured project.

The v3.8 smoke test passed mock rotation, scenario and topic-question integrity, lab-status persistence, missed-day activity accounting, and target-date replanning. Debugging corrected a missing scenario-label template delimiter, the new asset's test load order, past lab activity being lost when a status changed, and duplicate assignments after a target date. The final APK built and installed over v3.7 on the Android 14 emulator. One completed topic, English, dark mode, and mock history remained. Marking a lab practiced stayed saved after force-stop and relaunch. VersionCode 13/versionName 3.8 and APK Signature Scheme v2 verified. No AndroidRuntime fatal exception was observed; Chromium logged two non-fatal WebView cache messages during launch.

The APK has not been tested on a physical phone. It is a debug build for evaluation, not a Play Store release.

## Data and resource sources

- [Cisco CCNA v2.0 objectives](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [Jeremy's IT Lab playlist](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ)
- [Jeremy's IT Lab public flashcard folder](https://drive.google.com/drive/folders/1PwK_jWqfUtOjV7gHt8ODutq9QA5cxCgi)
- [CCNA Notes topic index](https://ccna-notes.netlify.app/)

The app includes text from the linked flashcard decks for offline personal study. Video, note pages and lab files remain external. If those sites change their URLs, the resource links will need updating.
