'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const collector = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/a-ringing-good-time-awaits-on-chingling-hatch-day-1a510cd5cf62.json', 'utf8'));
const canonical = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/oficial-noticia-chingling-hatch-day-2026.json', 'utf8'));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;

test('Chingling collector item is linked to the existing canonical editorial record', () => {
  assert.equal(collector.status, 'duplicado');
  assert.equal(collector.etapa_editorial, 'vinculado_ao_registro_canonico');
  assert.equal(collector.duplicate_of, canonical._source_id);
  assert.equal(collector.canonical_source_url, canonical.canonical_source_url);
  assert.equal(collector.alternate_source_url, canonical.alternate_source_url);
  assert.equal(collector.related_event_id, canonical.related_event_id);
  assert.equal(collector.editorial_detail_pending, false);
});

test('canonical Chingling record preserves confirmed details and Premium-art publication gate', () => {
  assert.equal(canonical.status, 'aguardando_arte_premium');
  assert.equal(canonical.etapa_editorial, 'detalhes_confirmados_arte_pendente');
  assert.equal(canonical.collector_match_found, true);
  assert.ok(canonical.collector_source_ids.includes(collector._source_id));
  assert.ok(canonical.collector_source_ids.includes('g47ix-2128552879480807514'));
  assert.equal(canonical.editorial_detail_pending, false);
  assert.equal(canonical.arte_obrigatoria, true);
  assert.equal(canonical.proibir_fallback, true);
  assert.equal(canonical.publication_blocked_by, 'premium_art_required');
});

test('collector reconciliation does not create a public Chingling event without approved Premium art', () => {
  assert.equal(events.filter(event => event.id === canonical.related_event_id).length, 0);
  assert.equal(events.filter(event => /chingling-hatch-day-2026/.test(event.source?.url || '')).length, 0);
});
