const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/videos.js'), 'utf8'), context);
const groups = vm.runInContext('[TOPIC_VIDEOS, V2_TOPIC_VIDEOS]', context);
const entries = groups.flatMap((group, version) => Object.entries(group).flatMap(([topic, videos]) =>
  videos.map(video => ({version: version ? 'v2.0' : 'v1.1', topic, ...video}))));
const selected = process.argv.includes('--v2-details') ? entries.filter(entry => entry.version === 'v2.0') : entries;
const results = new Array(selected.length);
let cursor = 0;

async function check(entry) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${entry.id}`)}&format=json`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(12000)});
      if (response.status === 429 && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        continue;
      }
      const data = response.ok ? await response.json() : null;
      return {version: entry.version, topic: entry.topic, id: entry.id, status: response.status,
        expectedTitle: entry.title, actualTitle: data?.title || '', channel: data?.author_name || ''};
    } catch (error) {
      if (attempt === 1) return {version: entry.version, topic: entry.topic, id: entry.id, status: 'network-error', error: error.message};
    }
  }
}

async function worker() {
  while (cursor < selected.length) {
    const index = cursor++;
    results[index] = await check(selected[index]);
  }
}

(async () => {
  await Promise.all(Array.from({length: 4}, worker));
  const failures = results.filter(result => result.status !== 200);
  console.log(JSON.stringify({checked: results.length, reachable: results.length - failures.length, failures}, null, 2));
  if (process.argv.includes('--v2-details')) console.log(JSON.stringify(results, null, 2));
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
