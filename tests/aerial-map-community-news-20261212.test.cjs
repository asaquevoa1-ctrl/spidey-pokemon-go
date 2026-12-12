'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const story = events.find(item => item.id === '2026-12-11-aerial-map-view-community-test');
const pendingPath = 'queue/pending/2026-12-12/g47ix-noticia-ad9af30dbeb2.json';
const curatedPath = 'queue/curated/g47ix-noticia-ad9af30dbeb2.json';

test('vista aérea vira uma única notícia comunitária sem calendário ou arte de campanha', () => {
  assert.ok(story);
  assert.equal(events.filter(item => item.id === story.id).length, 1);
  assert.equal(story.content_type, 'news');
  assert.equal(story.status, 'published');
  assert.equal(story.source.confidence, 'verified_community');
  assert.equal(story.calendar.mode, 'hidden');
  assert.equal(story.schedule, undefined);
  assert.equal(story.presentation.requires_art, false);
  assert.equal(story.notifications.enabled, false);
  assert.equal(story.audit.scope, 'news_only');
});

test('disponibilidade limitada e ausência de confirmação oficial permanecem explícitas', () => {
  assert.equal(story.audit.official_announcement_found, false);
  assert.equal(story.audit.official_release_date_found, false);
  assert.equal(story.audit.availability_not_universal, true);
  assert.equal(story.audit.ab_test_is_inference, true);
  assert.match(story.notes.join(' '), /pode mostrar/);
  assert.match(story.notes.join(' '), /não foi encontrada data de lançamento geral/);
  assert.match(story.notes.join(' '), /não esta camada aérea adicional/);
  assert.match(story.news.label, /COMUNIDADE/);
});

test('coleta fica concluída e ligada à história canônica', () => {
  const pending = JSON.parse(fs.readFileSync(pendingPath, 'utf8'));
  const curated = JSON.parse(fs.readFileSync(curatedPath, 'utf8'));
  assert.equal(pending.status, 'completed');
  assert.equal(pending.editorial_detail_pending, false);
  assert.equal(pending.arte_obrigatoria, false);
  assert.equal(pending.curated_path, curatedPath);
  assert.deepEqual(pending.related_event_ids, [story.id]);
  assert.equal(curated.status, 'published_as_informational_news');
  assert.equal(curated.art_required_for_publication, false);
});

test('Novidades exibe a história sem transformá-la em evento datado', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync('spidey-app/news-feed.js', 'utf8'), {window, URL});
  const cards = window.SpideyNews.build(events, () => null, new Date('2026-12-12T02:37:00-03:00'));
  const card = cards.find(item => item.event.id === story.id);
  assert.ok(card);
  assert.match(card.title, /vista aérea/i);
});
