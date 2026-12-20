#!/usr/bin/env node
// Keeps the three copies of the study app identical.
//   Shared study files: canonical in ccna-companion/app/src/main/assets (Android)
//   Web-only files:     canonical in ccna-companion-standalone/dist
// Usage: node tools/sync-assets.cjs          copy files
//        node tools/sync-assets.cjs --check  exit 1 if any copy differs
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const android = path.join(root, 'ccna-companion/app/src/main/assets');
const standalone = path.join(root, 'ccna-companion-standalone/dist');
const legacyWeb = path.join(root, 'ccna-companion-web/dist');
const shared = ['topics.js', 'videos.js', 'practice.js', 'flashcards.js', 'v2_flashcards.js', 'mock.js', 'mock_scenarios.js', 'mock_variants.js', 'app.js', 'tools.js', 'labs.js', 'review.js', 'ready.js', 'gamify.js', 'ux.js', 'landing.js', 'style.css'];
const webOnly = ['cloud-bridge.js', 'web.js', 'web.css', 'sw.js', 'index.html', 'icon.svg', 'manifest.webmanifest'];
const plan = [
  ...shared.flatMap(name => [[android, standalone, name], [android, legacyWeb, name]]),
  ...webOnly.map(name => [standalone, legacyWeb, name])
];
const check = process.argv.includes('--check');
let differences = 0;
for (const [from, to, name] of plan) {
  const source = path.join(from, name), target = path.join(to, name);
  const same = fs.existsSync(target) && fs.readFileSync(source).equals(fs.readFileSync(target));
  if (same) continue;
  differences++;
  if (check) console.log(`out of date: ${path.relative(root, target)}`);
  else fs.copyFileSync(source, target);
}
if (check) { console.log(differences ? `${differences} file(s) out of date. Run: node tools/sync-assets.cjs` : 'All app copies are in sync.'); process.exit(differences ? 1 : 0); }
console.log(`Synced ${differences} file(s).`);
