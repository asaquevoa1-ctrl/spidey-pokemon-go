'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8'));
const byId=id=>data.events.find(event=>event.id===id);
const collectorItem=JSON.parse(fs.readFileSync('queue/pending/2026-12-02/a-refreshed-ticketing-experience-is-here-just-in-time-for-pokemon-go-t-b205f1b9fbeb.json','utf8'));

test('collector EN ticketing item is linked to the existing canonical story',()=>{
  assert.equal(collectorItem.status,'duplicado');
  assert.equal(collectorItem.etapa_editorial,'vinculado_ao_registro_canonico');
  assert.equal(collectorItem.duplicate_of,'oficial-https://pokemongo.com/pt-BR/news/live-events-ticketing-improvements-2026');
  assert.equal(collectorItem.related_event_id,'official-news-live-events-ticketing-improvements-2026');
  assert.equal(collectorItem.editorial_detail_pending,false);
});

test('official ticketing story is fully reviewed and groups existing GO Tour ids',()=>{
  const news=byId('official-news-live-events-ticketing-improvements-2026');
  assert(news);
  assert.equal(news.source.url,'https://pokemongo.com/pt-BR/news/live-events-ticketing-improvements-2026');
  assert.equal(news.audit.editorial_detail_pending,false);
  assert.equal(news.audit.full_article_reviewed,true);
  assert.deepEqual(news.audit.official_languages_checked,['pt-BR','en']);
  assert.deepEqual(news.related_event_ids,[
    '2026-12-02-go-tour-alola-ticket-sales-start',
    '2027-go-tour-alola-kaohsiung',
    '2027-go-tour-alola-los-angeles',
    '2027-go-tour-alola-global'
  ]);
  for(const id of news.related_event_ids) assert(byId(id),id);
});

test('ticket sale start preserves PST and Brazil as one milestone without an invented end',()=>{
  const sale=byId('2026-12-02-go-tour-alola-ticket-sales-start');
  assert.equal(sale.calendar.mode,'start');
  assert.equal(sale.schedule.start_local,'2026-12-02T16:00:00-08:00');
  assert.equal(sale.schedule.end_local,sale.schedule.start_local);
  assert.equal(sale.schedule.start_brazil,'2026-12-02T21:00:00-03:00');
  assert.equal(sale.schedule.end_brazil,sale.schedule.start_brazil);
  assert.equal(sale.audit.point_in_time,true);
  assert.equal(sale.audit.no_end_date_announced,true);
  assert.equal(sale.audit.price_unannounced,true);
  assert.equal(sale.notifications.enabled,false);
  assert.equal(sale.gpx.enabled,false);
});

test('Kaohsiung and Los Angeles keep canonical ids and approved art unchanged',()=>{
  for(const id of ['2027-go-tour-alola-kaohsiung','2027-go-tour-alola-los-angeles']){
    const event=byId(id);
    assert.equal(event.art.url,'assets/events/premium/go-tour-alola-2027-spidey-v1.avif');
    assert.equal(event.art.web_sha256,'d85f36424bae2581447c52362494bfa4cb81fb2429de0834226ddc8b19e30242');
    assert.equal(event.visual_qa.status,'APPROVED');
    assert.equal(event.audit.ticket_sales_start_announced,true);
    assert.equal(event.audit.ticket_price_announced,id==='2027-go-tour-alola-kaohsiung');
    assert.match([event.summary,...event.notes].join(' '),/02\/12.*16h PST.*21h em Brasília/i);
  }
});

test('the new announcement does not confirm Poipole, prices, stock or event gameplay',()=>{
  const story=byId('2027-02-go-tour-alola-save-the-date').audit.previous_coverage;
  const news=byId('official-news-live-events-ticketing-improvements-2026');
  const publicText=[story.summary,...story.notes,news.summary,...news.notes].join(' ');
  assert.equal(story.audit.official_poipole_confirmation_found,false);
  assert.equal(story.audit.masterwork_tasks_or_rewards_announced,false);
  assert.equal(story.audit.ticket_price_announced,false);
  assert.match(publicText,/Poipole Brilhante.*não confirmad/i);
  assert.match(publicText,/não (?:informa|confirma) preço/i);
  assert.doesNotMatch(publicText,/R\$|US\$|estoque garantido|Fundo Especial confirmado|Poképarada confirmada|coordenada confirmada/i);
});

test('ticketing usability details match the official full article',()=>{
  const news=byId('official-news-live-events-ticketing-improvements-2026');
  const text=[news.summary,...news.notes].join(' ');
  for(const claim of ['pokemongo.com/tickets','Central de Treinadores de Pokémon','Apple','Grandes Amigos','quatro minutos','dez minutos']) assert.match(text,new RegExp(claim,'i'));
  assert.match(text,/contas infantis.*responsável/i);
  assert.equal(news.audit.no_personal_account_accessed,true);
});
