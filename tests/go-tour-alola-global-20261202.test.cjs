'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const db=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8')).events;
const global=db.find(x=>x.id==='2027-go-tour-alola-global'), news=db.find(x=>x.id===global.related_news_id);
const guide=fs.readFileSync('spidey-app/go-tour-alola-2027.js','utf8');
test('Alola Global oficial contém duas sessões e não inventa coordenadas',()=>{
  assert.equal(global.source.url,'https://pokemongo.com/pt-BR/gotour/global');
  assert.deepEqual(global.schedule.sessions.map(x=>[x.start.slice(0,16),x.end.slice(0,16)]),[
    ['2027-02-27T10:00','2027-02-27T18:00'],['2027-02-28T10:00','2027-02-28T18:00']]);
  assert.equal(global.audit.global_ticket_price_usd,14.99);
  assert.equal(global.locations.length,0);
  assert.equal(global.notifications.enabled,false);
  assert.equal(global.gpx.enabled,false);
  assert.equal(global.audit.canonical_story_id,news.audit.canonical_story_id);
  assert.equal(news.news.expire_when_related_windows_end,true);
});
test('Guia Global distingue ingresso de gratuidade e horários de reides e pesquisas',()=>{
  for(const s of ['Para todos','Com ingresso','Unown A, L, M, N, O, S e U','Sábado:</b> Lunala','Domingo:</b> Solgaleo',
    'Pesquisa Magistral de Poipole Brilhante não expira','22/02 às 10h','17h59','50 doces','20 corações','Ovos de 10 km'])
    assert.ok(guide.includes(s),s);
  for(const s of ['10h–11h · 14h–15h','11h–12h · 15h–16h','12h–13h · 16h–17h','13h–14h · 17h–18h'])
    assert.ok(guide.includes(s),s);
  assert.match(guide,/Imagem do anúncio oficial · Pokémon GO/);
  assert.match(guide,/go-tour-alola-2027-spidey-v1\.avif/);
  const media=fs.readFileSync('spidey-app/assets/events/official/alola-2027/type-null-silvally.webp');
  assert.equal(media.toString('ascii',8,12),'WEBP');
});
