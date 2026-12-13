'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const readQueue = name => JSON.parse(fs.readFileSync(`queue/pending/2026-12-07/${name}.json`, 'utf8'));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const byId = id => events.find(event => event.id === id);

test('G47IX weekly roundup links existing canonical windows without creating an event', () => {
  const weekly = readQueue('g47ix-evento-d994510a9e74');
  assert.equal(weekly.status, 'duplicado');
  assert.equal(weekly.editorial_detail_pending, false);
  assert.equal(weekly.calendar_eligible, false);
  assert.deepEqual(weekly.related_event_ids, [
    '2026-12-08-unannounced-event',
    '2026-12-minior-geminids',
    '2026-12-12-community-day-save-date',
    '2026-12-13-community-day-sunday',
    '2026-12-12-community-day-extended-bonuses',
    '2026-12-10-spotlight-starly',
    '2026-12-09-mega-gengar-raids'
  ]);
  for (const id of weekly.related_event_ids) assert.ok(byId(id), id);
  assert.equal(events.some(event => event.id === 'g47ix-2129706478961557523'), false);
});

test('G47IX Indonesia summary links the official story and does not invent attacks', () => {
  const item = readQueue('g47ix-noticia-87ae6c87c3e8');
  const story = byId('official-news-pikachus-indonesia-journey-2026');
  assert.equal(item.status, 'duplicado');
  assert.equal(item.editorial_detail_pending, false);
  assert.equal(item.related_event_id, story.id);
  assert.equal(item.canonical_source_url, 'https://pokemongo.com/news/pikachus-indonesia-journey-2026');
  assert.match(item.editorial_note, /não anuncia golpes exclusivos/i);
  assert.match(story.notes.join(' '), /Fundo de Localização de Jacarta/);
  assert.doesNotMatch(story.notes.join(' '), /golpes exclusivos|ataques especiais/i);
  for (const id of item.related_event_ids) assert.ok(byId(id), id);
  assert.equal(events.some(event => event.id === 'g47ix-2129757794295218487'), false);
});
