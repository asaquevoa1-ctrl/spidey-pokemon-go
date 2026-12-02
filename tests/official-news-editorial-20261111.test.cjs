'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const events=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8')).events;
const byId=id=>events.find(event=>event.id===id);

test('the three official collector headlines are fully reviewed',()=>{
 for(const id of ['official-news-auto-6e45ee38e2b8','official-news-auto-1027790d90b8','official-news-auto-8a38cf8f2093']){
  const event=byId(id);
  assert(event,id);
  assert.equal(event.audit.editorial_detail_pending,false,id);
  assert.equal(event.audit.classification,'official_announcement_editorially_verified',id);
 }
});

test('Machamp research preserves acquisition and completion as distinct windows',()=>{
 const acquisition=byId('2026-11-06-gmax-machamp-research-acquisition');
 const completion=byId('2026-11-06-gmax-machamp-research-completion');
 assert.equal(acquisition.schedule.end_local,'2026-11-08T23:59:00-03:00');
 assert.equal(completion.schedule.end_local,'2026-11-15T23:59:00-03:00');
 assert.match(completion.summary,/Somente para quem recebeu/);
 assert.match(completion.notes.join(' '),/Doces Machop GG/);
 assert.match(completion.notes.join(' '),/tarefas individuais não foram publicadas/i);
 assert.equal(completion.pokemon[0].shiny,true);
});

test('Black Friday keeps the general promotion and shorter box window separate',()=>{
 const coins=byId('2026-11-08-black-friday-double-pokecoins');
 const box=byId('2026-11-08-seasonal-delights-box');
 assert.equal(coins.schedule.start_local,'2026-11-08T17:00:00-08:00');
 assert.equal(coins.schedule.end_local,'2026-11-29T20:00:00-08:00');
 assert.equal(coins.schedule.end_brazil,'2026-11-30T01:00:00-03:00');
 assert.equal(box.schedule.end_local,'2026-11-27T20:00:00-08:00');
 assert.equal(box.schedule.end_brazil,'2026-11-28T01:00:00-03:00');
 assert.match(box.notes.join(' '),/40 Incubadoras/);
 assert.match(box.notes.join(' '),/três compras/);
});

test('save-the-date keeps unannounced records date-only and allows official confirmation in place',()=>{
 const ids=[
  '2026-12-05-max-battle-day-save-date','2026-12-12-community-day-save-date',
  '2026-12-19-raid-day-save-date','2026-12-26-hatch-day-save-date',
  '2027-01-02-community-day-classic-save-date','2027-01-09-super-mega-raid-day-save-date',
  '2027-01-16-community-day-save-date','2027-01-23-max-battle-day-save-date',
  '2027-01-30-super-mega-raid-day-save-date','2027-02-06-community-day-save-date',
  '2027-02-13-raid-day-save-date'
 ];
 assert.deepEqual(byId('official-news-auto-8a38cf8f2093').related_event_ids,ids);
 for(const id of ids.filter(id=>!['2026-12-05-max-battle-day-save-date','2026-12-12-community-day-save-date','2026-12-19-raid-day-save-date'].includes(id))){
  const event=byId(id);
  assert.equal(event.schedule.precision,'date',id);
  for(const field of ['start_local','end_local','start_brazil','end_brazil']) assert.equal(event.schedule[field],undefined,`${id} ${field}`);
  assert.equal(event.pokemon,undefined,id);
  assert.equal(event.bonuses,undefined,id);
  assert.equal(event.notifications.enabled,false,id);
  assert.equal(event.gpx.enabled,false,id);
 }
 const confirmed=byId('2026-12-12-community-day-save-date');
 assert.equal(confirmed.schedule.start_local,'2026-12-12T14:00:00-03:00');
 assert.equal(confirmed.schedule.end_local,'2026-12-12T17:00:00-03:00');
 assert.equal(confirmed.source.confidence,'official');
 assert.equal(confirmed.audit.confirmed_from_save_date,true);
 const inteleon=byId('2026-12-05-max-battle-day-save-date');
 assert.equal(inteleon.schedule.start_local,'2026-12-05T14:00:00-03:00');
 assert.equal(inteleon.schedule.end_local,'2026-12-05T17:00:00-03:00');
 assert.equal(inteleon.audit.confirmed_from_save_date,true);
 const clones=byId('2026-12-19-raid-day-save-date');
 assert.equal(clones.schedule.start_local,'2026-12-19T14:00:00-03:00');
 assert.equal(clones.schedule.end_local,'2026-12-19T17:00:00-03:00');
 assert.equal(clones.audit.confirmed_from_save_date,true);
});

test('date-only expiry uses the event IANA day through its last local second',()=>{
 const window={};
 vm.runInContext(fs.readFileSync('spidey-app/date-only.js','utf8'),vm.createContext({window,Date,Intl,Object}));
 const event=byId('2027-01-23-max-battle-day-save-date');
 assert.match(window.SpideyDateOnly.status(event,new Date('2027-01-24T02:59:59Z')),/^Hoje/);
 assert.equal(window.SpideyDateOnly.status(event,new Date('2027-01-24T03:00:00Z')),'Data encerrada');
});

test('the Mewtwo clone rumor remains historical after the later official confirmation',()=>{
 const rumor=byId('2026-11-03-clone-special-raid-day-rumor');
 assert.equal(rumor.status,'archived');
 assert.equal(rumor.superseded_by,'2026-12-19-raid-day-save-date');
 assert.equal(rumor.audit.official_date_confirmed,true);
 assert.equal(rumor.audit.species_still_unconfirmed,false);
 assert.equal(rumor.audit.confirmed_by_official_announcement,true);
 assert.equal(byId('2026-12-19-raid-day-save-date').pokemon[0].name,'Mewtwo de Armadura');
});

test('Into the Wild keeps Pass, claim and Silver Bottle Cap deadlines distinct',()=>{
 const pass=byId('2026-11-09-into-the-wild-go-pass');
 const claim=byId('2026-11-09-into-the-wild-pass-claim');
 const cap=byId('2026-11-09-silver-bottle-cap-use-deadline');
 assert.equal(pass.schedule.end_local,'2026-11-15T18:00:00-03:00');
 assert.equal(claim.schedule.end_local,'2026-11-17T23:59:00-03:00');
 assert.equal(cap.schedule.end_local,'2026-11-22T23:59:00-03:00');
 assert.match(pass.summary,/Deluxe/);
 assert.match(cap.notes.join(' '),/Grande Companheiro/);
 assert.match(cap.notes.join(' '),/365 dias/);
 assert.match(cap.notes.join(' '),/Pokémon HOME/);
 assert.doesNotMatch(cap.summary,/SHUNDO|garant/i);
});
