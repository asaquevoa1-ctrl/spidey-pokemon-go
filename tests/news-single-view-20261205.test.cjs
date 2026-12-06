'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('spidey-app/index.html', 'utf8');
const commandCenter = fs.readFileSync('spidey-app/command-center.js', 'utf8');
const sw = fs.readFileSync('spidey-app/sw.js', 'utf8');

test('the production shell owns one News view and one News tab', () => {
  assert.equal((html.match(/id="newsView"/g) || []).length, 1);
  assert.equal((html.match(/class="app-tab" data-view="newsView"/g) || []).length, 1);
  assert.match(html, /class="spidey-news-hero hero hero-compact"/);
  assert.match(commandCenter, /let news=document\.getElementById\('newsView'\)/);
  assert.match(commandCenter, /if\(!news\)\{/);
  assert.match(commandCenter, /nav\.querySelector\('\.app-tab\[data-view="newsView"\]'\)/);
});

test('the duplicate-view fix invalidates browser and PWA caches', () => {
  assert.match(html, /command-center\.js\?v=20261205-news-single-view1/);
  assert.match(sw, /const CACHE = 'spidey-app-[0-9]{8}-[^']+'/);
  assert.match(sw, /'\.\/command-center\.js'/);
});
