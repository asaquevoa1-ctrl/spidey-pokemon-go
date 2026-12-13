'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const data=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8'));
const byId=id=>data.events.find(event=>event.id===id);

test('New Year 2027 keeps the discovered story id and completes official details',()=>{
  const story=byId('official-news-auto-d532bbdd7523');
  assert(story);
  assert.equal(story.status,'published');
  assert.equal(story.source.url,'https://pokemongo.com/pt-BR/news/new-years-2027');
  assert.equal(story.audit.editorial_detail_pending,false);
  assert.equal(story.audit.full_article_reviewed,true);
  assert.equal(story.official_schedule.start_local,'2026-12-29T10:00:00');
  assert.equal(story.official_schedule.end_local,'2027-01-04T20:00:00');
  assert.equal(story.official_schedule.timed_research_claim_deadline_local,'2027-01-04T20:00:00');
  assert.equal(story.official_schedule.lucky_trade_change_start_brazil,'2026-12-29T15:00:00-03:00');
  assert.equal(story.verified_details.timed_research_paths.length,3);
  assert.equal(story.verified_details.two_km_eggs.length,18);
});

test('New Year remains informative news and respects the Premium art gate',()=>{
  const story=byId('official-news-auto-d532bbdd7523');
  assert.equal(story.calendar.mode,'hidden');
  assert.equal(story.presentation.requires_art,true);
  assert.equal(story.presentation.art_status,'pending_premium_qa');
  assert.equal(story.presentation.fallback_visual,'none');
  assert.equal(story.notifications.enabled,false);
  assert.equal(story.schedule,undefined);
  assert.match(story.news.summary,/29\/12.*04\/01/);
});

test('official and collector queue records are grouped without duplication',()=>{
  const official=JSON.parse(fs.readFileSync('queue/pending/2026-12-07/oficial-noticia-8038b63f6c9a.json','utf8'));
  const collector=JSON.parse(fs.readFileSync('queue/pending/2026-12-08/celebrate-the-start-of-2027-with-pokemon-go-s-new-year-s-event-d692e14b64af.json','utf8'));
  assert.equal(official.editorial_detail_pending,false);
  assert.equal(official.publication_blocked_by,'premium_art_required');
  assert.equal(official.individual_tasks_status,'not_published_by_official_source');
  assert.equal(collector.status,'duplicado');
  assert.equal(collector.duplicate_of,official._source_id);
  assert.equal(collector.canonical_event_id,'official-news-auto-d532bbdd7523');
  assert.equal(data.events.filter(event=>event.source?.url?.includes('/new-years-2027')).length,1);
});
