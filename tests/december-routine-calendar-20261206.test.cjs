'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const events=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8')).events;
const byId=id=>events.find(event=>event.id===id);
const ids={
  spotlight:[
    '2026-12-10-spotlight-starly','2026-12-17-spotlight-bergmite',
    '2026-12-24-spotlight-delibird',
    '2026-12-31-spotlight-plusle-minun'
  ],
  raidHour:[
    '2026-12-02-raid-hour-regidrago','2026-12-09-raid-hour-champions',
    '2026-12-16-raid-hour-ho-oh','2026-12-23-raid-hour-lugia',
    '2026-12-30-raid-hour-therian-trio'
  ],
  raids:[
    '2026-12-02-raids-regidrago','2026-12-16-raids-ho-oh',
    '2026-12-23-raids-lugia','2026-12-30-raids-therian-trio'
  ],
  mega:[
    '2026-12-02-mega-slowbro-raids','2026-12-09-mega-gengar-raids',
    '2026-12-16-mega-skarmory-raids','2026-12-23-mega-glalie-raids',
    '2026-12-30-mega-falinks-raids'
  ],
  maxMonday:[
    '2026-12-07-max-monday-deino','2026-12-14-max-monday-eevee',
    '2026-12-21-max-monday-alolan-sandshrew','2026-12-28-max-monday-magikarp'
  ]
};

test('official December infographic windows are complete and grouped under the existing story',()=>{
  const all=Object.values(ids).flat();
  assert.equal(all.length,22);
  for(const id of all){
    const event=byId(id);
    assert.ok(event,id);
    assert.equal(event.related_news_id,'official-news-auto-51ffde89c630',id);
    assert.equal(event.source.confidence,'official',id);
    assert.equal(event.audit.editorial_detail_pending,false,id);
    assert.equal(event.audit.full_article_and_infographic_reviewed,true,id);
    assert.equal(event.audit.standalone_poster_required,false,id);
    assert.equal(event.presentation.requires_art,false,id);
    assert.equal(event.presentation.no_unverified_poster,true,id);
    assert.equal(event.notifications.enabled,false,id);
  }
});

test('ended Wimpod Spotlight stays in the curated queue because it never received approved Premium art',()=>{
  assert.equal(byId('2026-12-03-spotlight-wimpod'),undefined);
  const queue=JSON.parse(fs.readFileSync('queue/pending/2026-12-03/g47ix-evento-916119a3d4d3.json','utf8'));
  assert.equal(queue.editorial_detail_pending,false);
  assert.equal(queue.publication_blocked_by,'premium_art_required');
});

test('recurring local-clock windows are eligible for the automatic FLY route',()=>{
  const sandbox={window:{},Intl,Date,Math,Object,Set,fetch(){throw Error('network not allowed')}};
  vm.runInNewContext(fs.readFileSync('spidey-app/fly-core.js','utf8'),sandbox);
  for(const id of [...ids.spotlight,...ids.raidHour,...ids.maxMonday]){
    const event=byId(id);
    assert.equal(sandbox.window.SpideyFlyCore.eligible(event),true,id);
    assert.match(event.schedule.start_local,/T\d{2}:\d{2}:00-03:00$/,id);
    assert.match(event.schedule.end_local,/T\d{2}:\d{2}:00-03:00$/,id);
  }
});

test('raid rotations stay date-only and expire after the final IANA calendar day',()=>{
  const window={};
  vm.runInNewContext(fs.readFileSync('spidey-app/date-only.js','utf8'),{window,Date,Intl,Object});
  for(const id of [...ids.raids,...ids.mega]){
    const event=byId(id);
    assert.equal(event.schedule.precision,'date',id);
    assert.equal(event.schedule.start_local,undefined,id);
    assert.equal(event.schedule.end_local,undefined,id);
  }
  const regidrago=byId('2026-12-02-raids-regidrago');
  assert.notEqual(window.SpideyDateOnly.status(regidrago,new Date('2026-12-09T02:59:59Z')),'Data encerrada');
  assert.equal(window.SpideyDateOnly.status(regidrago,new Date('2026-12-09T03:00:00Z')),'Data encerrada');
});

test('Shadow Dialga keeps community dates separate from official species confirmation',()=>{
  const event=byId('2026-12-shadow-dialga-raids');
  assert.ok(event);
  assert.equal(event.source.confidence,'verified_community');
  assert.equal(event.verification_sources[0].confidence,'official');
  assert.equal(event.schedule.precision,'date');
  assert.equal(event.schedule.end_date,'2027-01-05');
  assert.match(event.notes.join(' '),/não publica datas em texto/i);
  assert.equal(event.audit.collector_record,'queue/pending/2026-11-30/g47ix-noticia-b4b5fd5dbf97.json');
  assert.equal(event.presentation.requires_art,false);
});
