'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=JSON.parse(fs.readFileSync('spidey-app/data/events.json','utf8'));
const byId=id=>data.events.find(event=>event.id===id);

test('Inteleon completes the existing save-date id with official local hours',()=>{
 const event=byId('2026-12-05-max-battle-day-save-date');
 assert(event);
 assert.equal(event.title,'Dia de Batalhas Max: Inteleon Gigamax');
 assert.equal(event.source.url,'https://pokemongo.com/pt-BR/news/gigantamax-inteleon-max-battle-day-2026');
 assert.equal(event.schedule.start_local,'2026-12-05T14:00:00-03:00');
 assert.equal(event.schedule.end_local,'2026-12-05T17:00:00-03:00');
 assert.equal(event.pokemon[0].name,'Inteleon Gigamax');
 assert.equal(event.pokemon[0].shiny,true);
 assert.match(event.pokemon[0].note,/sem garantia/i);
 assert.equal(event.audit.confirmed_from_save_date,true);
 assert.equal(event.presentation.requires_art,false);
 assert.equal(event.gpx.enabled,false);
 assert.equal(event.notifications.enabled,false);
});

test('official story groups but does not collapse three different windows',()=>{
 const news=byId('official-news-gigantamax-inteleon-max-battle-day-2026');
 assert(news);
 assert.equal(news.audit.editorial_detail_pending,false);
 assert.equal(news.audit.full_article_reviewed,true);
 assert.deepEqual(news.related_event_ids,[
  '2026-12-04-inteleon-remote-raid-limit',
  '2026-12-05-inteleon-exploration-bonuses',
  '2026-12-05-max-battle-day-save-date'
 ]);

 const remote=byId('2026-12-04-inteleon-remote-raid-limit');
 assert.equal(remote.schedule.start_local,'2026-12-04T16:00:00-08:00');
 assert.equal(remote.schedule.end_local,'2026-12-05T20:00:00-08:00');
 assert.equal(remote.schedule.start_brazil,'2026-12-04T21:00:00-03:00');
 assert.equal(remote.schedule.end_brazil,'2026-12-06T01:00:00-03:00');
 assert.match(remote.notes.join(' '),/não afirma participação remota/i);

 const explore=byId('2026-12-05-inteleon-exploration-bonuses');
 assert.equal(explore.schedule.start_local,'2026-12-05T00:00:00-03:00');
 assert.equal(explore.schedule.end_local,'2026-12-05T17:00:00-03:00');
 assert.match(explore.notes.join(' '),/primeiro coletar todas/i);
});

test('ticket details separate official totals from corroborated community tasks',()=>{
 const event=byId('2026-12-05-max-battle-day-save-date');
 const text=[event.summary,...event.notes].join(' ');
 for(const fact of ['1 Cogumelo Max','25.000 PE','6.400 Partículas Max','800 Partículas Max']) assert.match(text,new RegExp(fact.replace('.', '\\.')));
 assert.match(text,/COMUNIDADE.*capture um Pokémon.*vença 1, 2, 3, 4, 5, 6 e 7 Batalhas Max/i);
 assert.match(text,/Niantic.*recompensas totais.*não a associação/i);
 assert.equal(event.audit.research.classification,'community_observed_corroborated');
 assert.equal(event.audit.research.official_individual_task_details_available,false);
 assert.equal(event.audit.research.tasks.length,3);
 assert.equal(event.audit.research.final_reward,'25.000 PE');
 assert.equal(event.verification_sources.filter(source=>source.confidence==='verified_community').length,2);
 const visibleCommunityDetail=event.bonuses.find(item=>item.startsWith('COMUNIDADE • Pesquisa paga observada'));
 assert(visibleCommunityDetail);
 assert.match(visibleCommunityDetail,/capture um Pokémon.*vença 1, 2, 3, 4, 5, 6 e 7 Batalhas Max.*25\.000 PE/i);
 assert.doesNotMatch(text,/R\$|Poképarada confirmada|coordenada confirmada/i);
});

test('news story exposes the community update without duplicating the campaign',()=>{
 const news=byId('official-news-gigantamax-inteleon-max-battle-day-2026');
 assert.equal(news.news.label,'OFICIAL + COMUNIDADE • PESQUISA OBSERVADA');
 assert.match(news.news.summary,/duas fontes comunitárias/i);
 assert.equal(news.audit.community_timed_research_reviewed_in_full,true);
 assert.equal(news.audit.official_individual_task_details_available,false);
 assert.equal(data.events.filter(event=>event.id==='2026-12-05-max-battle-day-save-date').length,1);
 assert.equal(data.events.filter(event=>event.id==='official-news-gigantamax-inteleon-max-battle-day-2026').length,1);
});

test('season teaser links the later confirmation and leaves other dates unannounced',()=>{
 const season=byId('2026-12-daydream-destinations-season');
 const inteleon=season.pokemon.find(item=>item.name==='Inteleon Gigamax');
 const toxtricity=season.pokemon.find(item=>item.name==='Toxtricity Gigamax');
 assert.match(inteleon.note,/05\/12.*14h.*17h/);
 assert.match(toxtricity.note,/data específica não informada/i);
 assert.deepEqual(season.related_event_ids,['2026-12-05-max-battle-day-save-date']);
});
