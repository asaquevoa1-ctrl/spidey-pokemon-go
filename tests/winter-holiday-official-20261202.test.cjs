'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const byId = id => events.find(event => event.id === id);
const app = fs.readFileSync('spidey-app/app.js', 'utf8');
const dateOnly = fs.readFileSync('spidey-app/date-only.js', 'utf8');
const context = { window: {}, Date, Number, Boolean, Intl };
vm.createContext(context);
vm.runInContext(dateOnly, context);
context.getBrazilRange = event => ({
  start: new Date(event.schedule?.start_brazil || event.schedule?.start_local),
  end: new Date(event.schedule?.end_brazil || event.schedule?.end_local),
});
vm.runInContext(app.slice(
  app.indexOf('function eventVisibleInPublicAgenda'),
  app.indexOf('function isEventActive'),
), context);

const officialUrl = 'https://pokemongo.com/pt-BR/news/winter-holiday-2026';
const officialEnglishUrl = 'https://pokemongo.com/news/winter-holiday-2026';
const collectorItem = JSON.parse(fs.readFileSync(
  'queue/pending/2026-12-03/oficial-noticia-22f8343aca4a.json',
  'utf8',
));
const pokeMinersItem = JSON.parse(fs.readFileSync(
  'queue/pending/2026-12-03/unwrap-festive-encounters-during-pokemon-go-s-winter-holiday-event-6063d6b5dd48.json',
  'utf8',
));

test('recollected official URL is linked to the published canonical story', () => {
  assert.equal(collectorItem.url, officialUrl);
  assert.equal(collectorItem.status, 'duplicado');
  assert.equal(collectorItem.etapa_editorial, 'vinculado_ao_registro_canonico');
  assert.equal(collectorItem.related_event_id, 'official-news-winter-holiday-2026');
  assert.deepEqual(collectorItem.related_event_ids, [
    '2026-12-22-winter-holiday',
    '2026-12-25-winter-holiday-additional-go-pass-tasks',
    '2026-12-26-winter-holiday-unlimited-go-points',
    '2026-12-28-winter-holiday-claim-window',
  ]);
  assert.equal(collectorItem.editorial_detail_pending, false);
});

test('later English collector copy is archived as the same canonical story', () => {
  assert.equal(pokeMinersItem.url, officialEnglishUrl);
  assert.equal(pokeMinersItem.status, 'duplicado');
  assert.equal(pokeMinersItem.etapa_editorial, 'vinculado_ao_registro_canonico');
  assert.equal(pokeMinersItem.duplicate_of, `oficial-${officialUrl}`);
  assert.equal(pokeMinersItem.canonical_url, officialUrl);
  assert.equal(pokeMinersItem.related_event_id, 'official-news-winter-holiday-2026');
  assert.deepEqual(pokeMinersItem.related_event_ids, collectorItem.related_event_ids);
  assert.equal(pokeMinersItem.editorial_detail_pending, false);
});

test('Winter Holiday upgrades the existing date-only record without changing its id', () => {
  const event = byId('2026-12-22-winter-holiday');
  assert.ok(event);
  assert.equal(events.filter(item => item.id === event.id).length, 1);
  assert.equal(event.source.url, officialUrl);
  assert.equal(event.schedule.precision, undefined);
  assert.equal(event.schedule.start_local, '2026-12-22T10:00:00-03:00');
  assert.equal(event.schedule.end_local, '2026-12-28T20:00:00-03:00');
  assert.equal(event.audit.confirmed_from_date_only_record, true);
  assert.equal(event.audit.history_preserved, true);
  assert.equal(event.presentation.requires_art, false);
  assert.equal(event.presentation.fallback_visual, 'date');
});

test('one official story groups the event and all distinct GO Pass windows', () => {
  const news = byId('official-news-winter-holiday-2026');
  assert.ok(news);
  assert.equal(news.source.url, officialUrl);
  assert.equal(news.content_type, 'news');
  assert.equal(news.calendar.mode, 'hidden');
  assert.equal(news.audit.full_article_reviewed, true);
  assert.equal(news.audit.editorial_detail_pending, false);
  assert.equal(news.audit.portuguese_official_page_available, true);
  assert.deepEqual(news.audit.official_languages_checked, ['pt-BR', 'en']);
  assert.equal(news.audit.localization_reconciled, true);
  assert.deepEqual(news.related_event_ids, [
    '2026-12-22-winter-holiday',
    '2026-12-25-winter-holiday-additional-go-pass-tasks',
    '2026-12-26-winter-holiday-unlimited-go-points',
    '2026-12-28-winter-holiday-claim-window',
  ]);
});

test('costumes, shiny debut and Super Max details match the official article', () => {
  const event = byId('2026-12-22-winter-holiday');
  const pokemon = event.pokemon.map(item => `${item.name} ${item.note}`).join(' ');
  assert.match(pokemon, /Tangela.*Tangrowth.*Wooper de Paldea.*Clodsire/);
  assert.match(pokemon, /Rolycoly.*Brilhante/);
  assert.match(event.notes.join(' '), /Mega Glalie.*Raio Congelante\+.*80.*170/);
  assert.match(event.bonuses.join(' '), /metade da distância/);
  assert.match(event.bonuses.join(' '), /1,5× PE em Reides/);
  assert.equal(event.field_research_tasks, undefined);
  assert.equal(event.go_pass_tasks, undefined);
  assert.equal(event.gpx.enabled, false);
});

test('official pt-BR localization is canonical and English remains an audit source', () => {
  const news = byId('official-news-winter-holiday-2026');
  const event = byId('2026-12-22-winter-holiday');
  const related = news.related_event_ids.map(byId);
  assert.equal(news.title, 'Encontre surpresas festivas durante as Festas de fim de ano do Pokémon GO');
  assert.equal(event.title, 'Festas de fim de ano 2026');
  assert.equal(event.verification_sources.some(source => source.url === officialEnglishUrl), true);
  assert.equal(related.every(item => item.source.url === officialUrl), true);
});

test('additional tasks, unlimited points and claim deadline keep exact boundaries', () => {
  const tasks = byId('2026-12-25-winter-holiday-additional-go-pass-tasks');
  const points = byId('2026-12-26-winter-holiday-unlimited-go-points');
  const claim = byId('2026-12-28-winter-holiday-claim-window');
  assert.equal(tasks.schedule.start_local, '2026-12-25T10:00:00-03:00');
  assert.equal(tasks.schedule.end_local, '2026-12-28T20:00:00-03:00');
  assert.equal(points.schedule.start_local, '2026-12-26T00:00:00-03:00');
  assert.equal(points.schedule.end_local, '2026-12-28T20:00:00-03:00');
  assert.equal(claim.schedule.start_local, '2026-12-28T20:00:00-03:00');
  assert.equal(claim.schedule.end_local, '2026-12-30T20:00:00-03:00');
  assert.match(tasks.notes[0], /não cria recompensas ou etapas não publicadas/i);
  assert.match(claim.notes[0], /não é uma extensão/i);
});

test('main event and final claim window disappear exactly at their end boundaries', () => {
  const event = byId('2026-12-22-winter-holiday');
  const claim = byId('2026-12-28-winter-holiday-claim-window');
  assert.equal(context.eventVisibleInPublicAgenda(event, new Date('2026-12-28T19:59:59-03:00')), true);
  assert.equal(context.eventVisibleInPublicAgenda(event, new Date('2026-12-28T20:00:00-03:00')), false);
  assert.equal(context.eventVisibleInPublicAgenda(claim, new Date('2026-12-30T19:59:59-03:00')), true);
  assert.equal(context.eventVisibleInPublicAgenda(claim, new Date('2026-12-30T20:00:00-03:00')), false);
});
