'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const summer = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/oficial-noticia-summer-splash-2026.json', 'utf8'));
const summerMiner = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/enjoy-summer-in-the-southern-hemisphere-with-water-type-pokemon-edc1c209dcdc.json', 'utf8'));
const chingling = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/oficial-noticia-chingling-hatch-day-2026.json', 'utf8'));
const chinglingG47 = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/g47ix-evento-5a312028b88b.json', 'utf8'));
const inteleonG47 = JSON.parse(fs.readFileSync('queue/pending/2026-12-04/g47ix-noticia-514d73e13d72.json', 'utf8'));

test('automatic Summer Splash headline is archived after full canonical review', () => {
  const auto = events.find(event => event.id === 'official-news-auto-8911d6ff883d');
  assert.equal(auto.status, 'archived');
  assert.equal(auto.superseded_by, summer._source_id);
  assert.equal(auto.audit.editorial_detail_pending, false);
  assert.equal(auto.audit.full_article_reviewed, true);
  assert.equal(auto.presentation.requires_art, true);
  assert.equal(events.filter(event => event.status === 'published' && event.source?.url === summer.canonical_source_url).length, 0);
});

test('English Summer Splash recollection is linked without creating a public event', () => {
  assert.equal(summerMiner.status, 'duplicado');
  assert.equal(summerMiner.duplicate_of, summer._source_id);
  assert.equal(summerMiner.related_event_id, summer.related_event_id);
  assert.equal(summerMiner.editorial_detail_pending, false);
  assert.ok(summer.collector_source_ids.includes(summerMiner._source_id));
  assert.equal(events.some(event => event.id === summer.related_event_id), false);
});

test('Chingling community tasks remain explicitly community-sourced', () => {
  assert.equal(chingling.community_observations.source_classification, 'verified_community');
  assert.equal(chingling.community_observations.free_timed_research_tasks[0].reward, '5.000 PE');
  assert.equal(chingling.community_observations.paid_timed_research_tasks.length, 3);
  assert.match(chingling.community_observations.official_confirmation_status, /comunidade/);
  assert.equal(chinglingG47.status, 'duplicado');
  assert.equal(chinglingG47.duplicate_of, chingling._source_id);
  assert.match(chinglingG47.editorial_note, /não foi promovida/);
});

test('Inteleon G47IX reminder is linked to the already published official story', () => {
  assert.equal(inteleonG47.status, 'duplicado');
  assert.equal(inteleonG47.related_event_id, 'official-news-gigantamax-inteleon-max-battle-day-2026');
  assert.equal(inteleonG47.editorial_detail_pending, false);
  assert.equal(events.filter(event => event.id === inteleonG47.related_event_id).length, 1);
});
