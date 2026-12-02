'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const events=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8')).events;
const byId=id=>events.find(event=>event.id===id);

test('CCXP collector headline is completed as one official story',()=>{
  const story=byId('official-news-auto-a000efc2f1ae');
  assert(story);
  assert.equal(story.source.url,'https://pokemongo.com/pt-BR/news/pokemon-go-at-ccxp2026');
  assert.equal(story.audit.editorial_detail_pending,false);
  assert.equal(story.audit.full_article_reviewed,true);
  assert.equal(story.audit.official_english_version_found,false);
  assert.equal(story.audit.intro_schedule_conflict_preserved,true);
  assert.deepEqual(story.related_event_ids,[
    '2026-12-03-pokemon-go-ccxp',
    '2026-12-04-pokemon-go-ccxp',
    '2026-12-05-pokemon-go-ccxp',
    '2026-12-06-pokemon-go-ccxp'
  ]);
});

test('CCXP keeps four daily windows without bridging overnight',()=>{
  const expected=[
    ['2026-12-03-pokemon-go-ccxp','2026-12-03T12:00:00-03:00','2026-12-03T21:00:00-03:00'],
    ['2026-12-04-pokemon-go-ccxp','2026-12-04T12:00:00-03:00','2026-12-04T21:00:00-03:00'],
    ['2026-12-05-pokemon-go-ccxp','2026-12-05T11:00:00-03:00','2026-12-05T20:00:00-03:00'],
    ['2026-12-06-pokemon-go-ccxp','2026-12-06T11:00:00-03:00','2026-12-06T20:00:00-03:00']
  ];
  for(const [id,start,end] of expected){
    const event=byId(id);
    assert(event,id);
    assert.equal(event.schedule.local_timezone,'America/Sao_Paulo');
    assert.equal(event.schedule.start_local,start);
    assert.equal(event.schedule.end_local,end);
    assert.equal(event.presentation.requires_art,false);
    assert.equal(event.gpx.enabled,false);
    assert.equal(event.notifications.enabled,false);
  }
  assert(Date.parse(expected[0][2])<Date.parse(expected[1][1]));
  assert(Date.parse(expected[1][2])<Date.parse(expected[2][1]));
  assert(Date.parse(expected[2][2])<Date.parse(expected[3][1]));
});

test('Sunday window has an exact local closing boundary',()=>{
  const sunday=byId('2026-12-06-pokemon-go-ccxp');
  const end=Date.parse(sunday.schedule.end_local);
  assert(Date.parse('2026-12-06T19:59:59-03:00')<end);
  assert.equal(Date.parse('2026-12-06T20:00:00-03:00'),end);
  assert(Date.parse('2026-12-06T20:00:01-03:00')>end);
});

test('collector queue is resolved and expired PvP reminder stays off current surfaces',()=>{
  for(const file of [
    'queue/pending/2026-12-02/oficial-noticia-a12a7a3eeb77.json',
    'queue/pending/2026-12-02/oficial-noticia-165ff3de3d1a.json',
    'queue/pending/2026-12-02/g47ix-atualizacao-8db80f35f456.json'
  ]){
    const item=JSON.parse(fs.readFileSync(file,'utf8'));
    assert.equal(item.editorial_detail_pending,false,file);
    assert(item.related_event_id,file);
  }
  const reminder=JSON.parse(fs.readFileSync('queue/pending/2026-12-02/g47ix-atualizacao-8db80f35f456.json','utf8'));
  assert.equal(reminder.status,'curated_grouped_expired');
  assert.equal(events.some(event=>event.source?.url===reminder.url),false);
});
