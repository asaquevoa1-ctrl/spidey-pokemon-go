'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const queue = JSON.parse(fs.readFileSync(
  'queue/pending/2026-12-04/oficial-noticia-summer-splash-2026.json',
  'utf8'
));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;

test('Summer Splash official announcement is fully curated with canonical sources', () => {
  assert.equal(queue.source_classification, 'official_announcement');
  assert.equal(queue.canonical_source_url, 'https://pokemongo.com/pt-BR/news/pokemon-go-summer-splash-2026');
  assert.equal(queue.alternate_source_url, 'https://pokemongo.com/news/pokemon-go-summer-splash-2026');
  assert.equal(queue.verified_schedule.start_local, '2026-12-07T10:00:00');
  assert.equal(queue.verified_schedule.end_local, '2027-01-31T20:00:00');
  assert.equal(queue.verified_schedule.stage_unlocks_local.length, 3);
  assert.equal(queue.editorial_detail_pending, false);
});

test('Summer Splash remains outside public surfaces until Premium art QA', () => {
  assert.equal(queue.status, 'aguardando_arte_premium');
  assert.equal(queue.publication_blocked_by, 'premium_art_required');
  assert.equal(queue.calendar_eligible_after_art_qa, true);
  assert.equal(events.some(event => event.id === queue.related_event_id), false);
});

test('regional research and Rio exploration retain only official claims', () => {
  assert.equal(queue.verified_details.regions.length, 9);
  assert.ok(queue.verified_details.regions.includes('Brasil'));
  assert.deepEqual(queue.verified_details.scavenger_hunt.cities_confirmed_in_detailed_list, [
    'Rio de Janeiro, Rio de Janeiro, Brasil',
    'Melbourne, Victoria, Austrália',
    'Buenos Aires, Buenos Aires, Argentina',
    'Santiago, Santiago, Chile'
  ]);
  assert.equal(queue.verified_details.scavenger_hunt.coordinates_confirmed, false);
  assert.equal(queue.gerar_gpx, false);
});

test('English introductory city discrepancy is audited without duplicating locations', () => {
  assert.deepEqual(queue.source_discrepancy.english_intro, [
    'Brisbane, Australia',
    'Rio de Janeiro, Brazil',
    'Buenos Aires, Argentina',
    'Viña del Mar, Chile'
  ]);
  assert.deepEqual(queue.source_discrepancy.english_intro_current, [
    'Brisbane, Australia',
    'Rio de Janeiro, Brazil',
    'Buenos Aires, Argentina',
    'Santiago, Chile'
  ]);
  assert.match(queue.source_discrepancy.official_change_history, /Viña del Mar.*Santiago/);
  assert.match(queue.source_discrepancy.current_discrepancy, /Brisbane.*Melbourne/);
  assert.equal(queue.source_discrepancy.pt_br_intro_and_detailed_list_agree, true);
  assert.match(queue.source_discrepancy.editorial_resolution, /Rio de Janeiro, Melbourne, Buenos Aires e Santiago/);
});
