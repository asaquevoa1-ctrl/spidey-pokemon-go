'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const summer = read('queue/pending/2026-12-04/oficial-noticia-summer-splash-2026.json');
const summerCollector = read('queue/pending/2026-12-13/oficial-noticia-2378f53b7ca0.json');
const newYear = read('queue/pending/2026-12-07/oficial-noticia-8038b63f6c9a.json');
const newYearCollector = read('queue/pending/2026-12-13/oficial-noticia-8038b63f6c9a.json');
const events = read('spidey-app/data/events.json').events;

test('13 December collector records link to their existing canonical stories', () => {
  for (const [collector, canonical] of [[summerCollector, summer], [newYearCollector, newYear]]) {
    assert.equal(collector.status, 'duplicado');
    assert.equal(collector.etapa_editorial, 'vinculado_ao_registro_canonico');
    assert.equal(collector.duplicate_of, canonical._source_id);
    assert.equal(collector.canonical_source_url, canonical.canonical_source_url);
    assert.equal(collector.alternate_source_url, canonical.alternate_source_url);
    assert.equal(collector.related_event_id, canonical.related_event_id);
    assert.equal(collector.editorial_detail_pending, false);
    assert.ok(canonical.collector_source_ids.includes(collector.collector_record_id));
  }
});

test('Summer Splash community tasks stay explicitly non-official and non-public', () => {
  const community = summer.community_observations;
  assert.equal(community.source_classification, 'verified_community');
  assert.equal(community.official_status, 'nao_publicado_pela_fonte_oficial');
  assert.equal(community.explore_together.coordinates_confirmed, false);
  assert.equal(summer.publication_blocked_by, 'premium_art_required');
  assert.equal(events.filter(event => event.id === summer.related_event_id).length, 0);
  assert.equal(events.filter(event => event.status === 'published' && /pokemon-go-summer-splash-2026/.test(event.source?.url || '')).length, 0);
});

test('restored public shell keeps one News view and the approved Collections module', () => {
  const html = fs.readFileSync('spidey-app/index.html', 'utf8');
  const center = fs.readFileSync('spidey-app/command-center.js', 'utf8');
  assert.equal((html.match(/id="newsView"/g) || []).length, 1);
  assert.match(center, /document\.getElementById\('newsView'\)/);
  assert.match(html, /id="spideyDexView"/);
  assert.match(html, /spidey-dex-v1\.js/);
  assert.equal(fs.existsSync('spidey-app/spidey-dex-v1.js'), true);
});
