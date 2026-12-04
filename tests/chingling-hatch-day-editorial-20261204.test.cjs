'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const queue = JSON.parse(fs.readFileSync(
  'queue/pending/2026-12-04/oficial-noticia-chingling-hatch-day-2026.json',
  'utf8'
));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;

test('Chingling official announcement is fully curated with the canonical source', () => {
  assert.equal(queue.source_classification, 'official_announcement');
  assert.equal(queue.canonical_source_url, 'https://pokemongo.com/pt-BR/news/chingling-hatch-day-2026');
  assert.equal(queue.verified_schedule.start_local, '2026-12-26T11:00:00');
  assert.equal(queue.verified_schedule.end_local, '2026-12-26T17:00:00');
  assert.equal(queue.verified_details.featured_pokemon, 'Chingling');
  assert.equal(queue.verified_details.shiny_hatch_chance_increased, true);
  assert.equal(queue.verified_details.bonuses.length, 4);
  assert.equal(queue.editorial_detail_pending, false);
});

test('Chingling remains outside public surfaces until Premium art QA', () => {
  assert.equal(queue.status, 'aguardando_arte_premium');
  assert.equal(queue.publication_blocked_by, 'premium_art_required');
  assert.equal(queue.calendar_eligible_after_art_qa, true);
  assert.equal(events.some(event => event.id === queue.related_event_id), false);
});

test('official quantities are preserved without importing community-only claims', () => {
  assert.deepEqual(queue.verified_details.free_timed_research.rewards_confirmed, [
    'Incubadora de Ovo',
    'PE'
  ]);
  assert.equal(queue.verified_details.paid_timed_research.price_usd, 1.99);
  assert.equal(queue.verified_details.web_store_box.price_usd, 1.99);
  assert.equal(queue.gerar_gpx, false);
});
