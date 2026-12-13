'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const queuePath = 'queue/pending/2026-12-11/oficial-noticia-pokemon-fossil-museum-gwangju-2026.json';
const queue = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;

test('comunicado oficial de Gwangju fica completo na fila e bloqueado por arte Premium', () => {
  assert.equal(queue.canonical_source_url, 'https://pokemongo.com/ko/news/ko-fossil-museum');
  assert.equal(queue.source_classification, 'official_announcement_korean');
  assert.equal(queue.editorial_detail_pending, false);
  assert.equal(queue.status, 'aguardando_arte_premium');
  assert.equal(queue.arte_obrigatoria, true);
  assert.equal(queue.proibir_render_arte, true);
  assert.equal(queue.proibir_fallback, true);
  assert.equal(queue.publication_blocked_by, 'premium_art_required');
  assert.equal(queue.calendar_eligible_after_art_qa, true);
});

test('campanha diária e prazo posterior da Pesquisa Temporária são preservados separadamente', () => {
  const schedule = queue.verified_schedule;
  assert.equal(schedule.local_timezone, 'Asia/Seoul');
  assert.equal(schedule.start_local, '2026-12-18T09:00:00+09:00');
  assert.equal(schedule.end_local, '2027-08-31T18:00:00+09:00');
  assert.equal(schedule.daily_hours_local, '09:00–18:00');
  assert.equal(schedule.start_brazil, '2026-12-17T21:00:00-03:00');
  assert.equal(schedule.end_brazil, '2027-08-31T06:00:00-03:00');
  assert.equal(schedule.timed_research_claim_deadline_local, '2027-09-30T20:00:00+09:00');
  assert.equal(schedule.timed_research_claim_deadline_brazil, '2027-09-30T08:00:00-03:00');
});

test('detalhes oficiais não ganham tarefas, coordenadas ou regras inventadas', () => {
  assert.equal(queue.verified_details.wild_encounters.length, 11);
  assert.deepEqual(queue.verified_details.snapshot_surprises.map(item => item.encounter), ['Tyrunt', 'Amaura']);
  assert.equal(queue.verified_details.field_research.individual_tasks_published, false);
  assert.equal(queue.coordinates_confirmed, false);
  assert.deepEqual(queue.locations, []);
  assert.equal(queue.collector_match_found, false);
  assert.match(queue.source_discrepancy.community_page_error, /2027/);
});

test('campanha não aparece nas superfícies públicas antes do pôster e do QA', () => {
  assert.equal(events.some(item => item.id === queue.related_event_id), false);
  assert.doesNotMatch(fs.readFileSync('spidey-app/news-feed.js', 'utf8'), /pokemon-fossil-museum-gwangju/i);
});
