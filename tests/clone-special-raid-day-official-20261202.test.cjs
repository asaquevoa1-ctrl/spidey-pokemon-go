'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8'));
const byId=id=>data.events.find(event=>event.id===id);

test('clone raid day completes the existing save-date id without losing history',()=>{
  const event=byId('2026-12-19-raid-day-save-date');
  assert(event);
  assert.equal(event.title,'Dia de Reides Especial: Clones — Mewtwo de Armadura');
  assert.equal(event.source.url,'https://pokemongo.com/pt-BR/news/clone-special-raid-day-2026');
  assert.equal(event.schedule.start_local,'2026-12-19T14:00:00-03:00');
  assert.equal(event.schedule.end_local,'2026-12-19T17:00:00-03:00');
  assert.equal(event.pokemon[0].name,'Mewtwo de Armadura');
  assert.equal(event.pokemon[0].shiny,false);
  assert.equal(event.audit.confirmed_from_save_date,true);
  assert.equal(event.audit.history_preserved,true);
  assert.equal(event.presentation.requires_art,false);
  assert.equal(event.gpx.enabled,false);
  assert.equal(event.notifications.enabled,false);
});

test('one official story groups five distinct calendar windows',()=>{
  const news=byId('official-news-auto-d2bd472f9bd5');
  assert.equal(news.audit.editorial_detail_pending,false);
  assert.equal(news.audit.full_article_reviewed,true);
  assert.deepEqual(news.related_event_ids,[
    '2026-12-18-clone-remote-raid-limit',
    '2026-12-19-clone-all-day-bonuses',
    '2026-12-19-clone-raids-morning',
    '2026-12-19-raid-day-save-date',
    '2026-12-19-clone-raids-evening'
  ]);
  for(const id of news.related_event_ids) assert(byId(id),`missing ${id}`);
});

test('approximate clone windows stay explicit and do not promise shiny availability',()=>{
  const morning=byId('2026-12-19-clone-raids-morning');
  const evening=byId('2026-12-19-clone-raids-evening');
  assert.equal(morning.schedule.start_local,'2026-12-19T06:00:00-03:00');
  assert.equal(morning.schedule.end_local,'2026-12-19T14:00:00-03:00');
  assert.equal(evening.schedule.start_local,'2026-12-19T17:00:00-03:00');
  assert.equal(evening.schedule.end_local,'2026-12-19T21:00:00-03:00');
  for(const event of [morning,evening]){
    assert.match([event.summary,...event.notes].join(' '),/aproximadamente/i);
    assert(event.pokemon.every(item=>item.shiny===false));
  }
});

test('remote limit preserves PST and Brazil conversions',()=>{
  const remote=byId('2026-12-18-clone-remote-raid-limit');
  assert.equal(remote.schedule.start_local,'2026-12-18T02:00:00-08:00');
  assert.equal(remote.schedule.end_local,'2026-12-20T01:59:00-08:00');
  assert.equal(remote.schedule.start_brazil,'2026-12-18T07:00:00-03:00');
  assert.equal(remote.schedule.end_brazil,'2026-12-20T06:59:00-03:00');
});

test('all-day local bonuses expire after the official last minute',()=>{
  const bonus=byId('2026-12-19-clone-all-day-bonuses');
  const end=Date.parse(bonus.schedule.end_local);
  assert(Date.parse('2026-12-19T23:58:59-03:00')<=end);
  assert(Date.parse('2026-12-20T00:00:00-03:00')>end);
  assert.match(bonus.bonuses.join(' '),/seis Passes de Reide gratuitos/i);
  assert.doesNotMatch([bonus.summary,...bonus.notes].join(' '),/R\$|tarefa individual confirmada|coordenada confirmada/i);
});

test('superseded rumor remains archived and links the official confirmation',()=>{
  const rumor=byId('2026-11-03-clone-special-raid-day-rumor');
  assert.equal(rumor.status,'archived');
  assert.equal(rumor.superseded_by,'2026-12-19-raid-day-save-date');
  assert.equal(rumor.audit.confirmed_by_official_announcement,true);
  assert.equal(rumor.audit.historical_record_preserved,true);
});
