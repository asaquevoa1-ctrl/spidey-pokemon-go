'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const queuePath = name => `queue/pending/2026-12-03/${name}.json`;
const readQueue = name => JSON.parse(fs.readFileSync(queuePath(name), 'utf8'));

test('community summaries of Winter Holiday and Alola link to canonical stories', () => {
  const winter = readQueue('g47ix-evento-3207d2a15e63');
  const alola = readQueue('g47ix-noticia-178b77b1a515');
  assert.equal(winter.status, 'duplicado');
  assert.equal(winter.related_event_id, 'official-news-winter-holiday-2026');
  assert.equal(winter.related_event_ids.length, 4);
  assert.equal(alola.status, 'duplicado');
  assert.equal(alola.related_event_id, '2027-02-go-tour-alola-save-the-date');
  assert.deepEqual(alola.related_event_ids, ['2027-go-tour-alola-global']);
  assert.equal(winter.editorial_detail_pending, false);
  assert.equal(alola.editorial_detail_pending, false);
});

test('Wimpod details are verified but remain outside public catalog until Premium art QA', () => {
  const wimpod = readQueue('g47ix-evento-916119a3d4d3');
  assert.equal(wimpod.status, 'aguardando_arte_premium');
  assert.equal(wimpod.canonical_source_url, 'https://leekduck.com/events/pokemonspotlighthour2026-12-03/');
  assert.equal(wimpod.verified_schedule.start_local, '2026-12-03T18:00:00');
  assert.equal(wimpod.verified_schedule.end_local, '2026-12-03T19:00:00');
  assert.equal(wimpod.verified_details.bonus, '2× Doces por transferência');
  assert.equal(wimpod.verified_details.shiny_boost_announced, false);
  assert.equal(wimpod.publication_blocked_by, 'premium_art_required');
  assert.equal(events.some(event => /wimpod.*spotlight|spotlight.*wimpod/i.test(`${event.id} ${event.title}`)), false);
});

test('Alola community advice and Mimikyu rumor stay labeled and out of the calendar', () => {
  const background = readQueue('g47ix-evento-4e9a432e2b61');
  const mimikyu = readQueue('g47ix-evento-d9c1a2bac5ba');
  const story = events.find(event => event.id === '2027-02-go-tour-alola-save-the-date');
  assert.equal(background.status, 'informacao_comunitaria_nao_confirmada');
  assert.equal(background.calendar_eligible, false);
  assert.match(background.unconfirmed_scope, /não confirma/i);
  assert.equal(mimikyu.status, 'rumor');
  assert.equal(mimikyu.calendar_eligible, false);
  assert.equal(mimikyu.date_announced, false);
  assert.equal(story.audit.official_background_retention_confirmation_found, false);
  assert.equal(story.audit.official_shiny_mimikyu_confirmation_found, false);
  assert.match(story.notes.join(' '), /RUMOR • ESTREIA A CONFIRMAR/);
  assert.match(story.notes.join(' '), /não confirma que o fundo será preservado/i);
});
