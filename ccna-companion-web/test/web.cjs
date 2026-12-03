const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.parentElement = null; }
  setAttribute() {}
  addEventListener(type, fn) { this.listeners[type] = fn; }
  append(...children) { for (const child of children) this.appendChild(child); }
  appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
  insertAdjacentElement(position, child) { this.appendChild(child); }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(x => x !== this); }
  focus() {}
  click() { this.clicked = true; }
}

const events = {};
const windowEvents = {};
const settingsParent = new Element('div');
const form = new Element('form');
settingsParent.appendChild(form);
const body = new Element('body');
const document = {
  hidden: false,
  documentElement: {lang: 'en'},
  body,
  createElement: tag => new Element(tag),
  getElementById: id => id === 'settings-form' ? form : id === 'web-backup' ? settingsParent.children.find(x => x.id === id) : null,
  addEventListener: (type, fn) => { events[type] = fn; },
  removeEventListener: type => { delete events[type]; }
};
let settled = 0;
let saved = 0;
let reloaded = 0;
let importedRaw = null;
const nativeOpen = (...args) => args;
const context = vm.createContext({
  window: {open: nativeOpen, addEventListener: (type, fn) => { windowEvents[type] = fn; }, alert() {}},
  document, location: {href: 'https://example.net/', reload: () => reloaded++},
  state: {lang: 'en', ready: true, timer: {startedAt: 1}},
  settleTimer: () => settled++, save: () => saved++, render: () => {},
  localStorage: {setItem: (key, value) => { if (key === 'ccna-state') importedRaw = value; }}, confirm: () => true,
  URL: Object.assign(URL, {createObjectURL: () => 'blob:test', revokeObjectURL: () => {}}),
  Blob, Date, JSON, setTimeout: () => {}
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/web.js'), 'utf8'), context);
assert.ok(document.getElementById('web-backup'));
assert.equal(vm.runInContext("window.open('https://www.youtube.com/watch?v=H8W9oMNSuwo')", context), null);
assert.equal(body.children.length, 1);
const fallback = body.children[0].children[0].children[2];
fallback.listeners.click();
assert.equal(settled, 1);
assert.equal(saved, 1);
document.hidden = true;
events.visibilitychange();
assert.equal(settled, 2);
assert.equal(vm.runInContext("window.open('https://example.net/notes')", context)[0], 'https://example.net/notes');
events.click({target: {id: 'web-export'}});
assert.equal(settled, 3);
assert.equal(saved, 3);
assert.equal(body.children.some(x => x.tag === 'a'), false);
assert.equal(reloaded, 0);
const backup = {format: 'ccna-companion-backup', version: 1, state: {ready: true, done: ['base-0']}};
const input = {id: 'web-import-file', files: [{text: async () => JSON.stringify(backup)}], value: 'backup.json'};
events.change({target: input}).then(() => {
  assert.equal(JSON.parse(importedRaw).done[0], 'base-0');
  assert.equal(reloaded, 1);
  assert.equal(input.value, '');
  console.log('Web controls passed: embedded video, timer pause, backup download, and backup import.');
}).catch(error => { console.error(error); process.exitCode = 1; });
