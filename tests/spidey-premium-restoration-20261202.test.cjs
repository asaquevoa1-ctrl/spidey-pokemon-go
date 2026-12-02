'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {sources,validate}=require('../scripts/check_editorial_integrity.cjs');
const {events,master}=sources();
const js=f=>fs.readFileSync(path.join(__dirname,'..','spidey-app',f),'utf8');
const range=e=>({start:new Date(e.schedule?.start_local??e.schedule?.start_date),end:new Date(e.schedule?.end_local??e.schedule?.end_date)});
const now=new Date('2026-12-02T22:24:00Z');
const find=id=>events.find(e=>e.id===id);
function setup(){
  const window={SPIDEY_APPROVED_ART_MASTER:master,SpideyPlayer:{image:e=>master[e.id].file}};
  const ctx={window,document:{readyState:'loading',addEventListener(){}},URL,Date,Intl};
  vm.runInNewContext(js('spidey-universe-3d.js'),ctx);
  vm.runInNewContext(js('news-feed.js'),ctx);
  vm.runInNewContext(js('news-premium-20261102.js'),ctx);
  return window;
}
test('Galeria inicial prioriza Minior Geminidas em vez de pôsteres antigos de eventos prolongados',()=>{
  const w=setup(),focus=find('2026-national-trust-27-sites');
  const deck=w.SpideyUniverse3D.approvedEvents(events.filter(e=>e.status==='published'),focus,now,
    e=>master[e.id]?.file,e=>e.title,e=>e.schedule?.start_local,range);
  assert.equal(deck[0].id,'2026-12-minior-geminids');
  assert.ok(deck.includes(deck.find(e=>e.id===focus.id)));
  assert.match(deck[0].art,/minior-geminids-20261211-16/);
});
test('Novidades usa a arte original de Alola no próprio anúncio, sem emprestar a outro assunto',()=>{
  const w=setup();
  const groups=w.SpideyNewsPremium.chooseGroups(events,now);
  const alola=groups.find(g=>g.event.id==='2027-02-go-tour-alola-save-the-date');
  assert.ok(alola,'A versão publicada precisa incluir o anúncio no feed, não só no agrupador');
  assert.equal(w.SpideyNewsPremium.chooseGroups(events,new Date('2027-03-01T22:24:00Z'))
    .some(g=>g.event.id==='2027-02-go-tour-alola-save-the-date'),false);
  assert.match(w.SpideyNewsPremium.posterForGroup(alola),/go-tour-alola-2027-spidey-v1/);
  const ticket=groups.find(g=>g.event.id==='official-news-live-events-ticketing-improvements-2026');
  assert.equal(w.SpideyNewsPremium.posterForGroup(ticket),'');
  const minior=find('2026-12-minior-geminids');
  assert.equal(w.SpideyNewsPremium.posterForGroup({...alola,events:[...alola.events,minior]}),'');
  w.SPIDEY_UNAVAILABLE_ART={[master[minior.id].file]:true};
  assert.equal(w.SpideyNewsPremium.posterForGroup({event:minior,events:[minior]}),'');
});
test('A publicação de nova campanha exige pôster mesmo se os dados tentarem dispensá-lo',()=>{
  const input=sources();
  const e={id:'test-campanha-nova',status:'published',category:'event',source:{confidence:'official'},presentation:{requires_art:false,fallback_visual:'date'}};
  input.events.push(e);
  assert.ok(validate(input).some(x=>x.id===e.id&&x.code==='PREMIUM_ART_REQUIRED'));
  input.master[e.id]={file:'assets/events/premium/teste.avif',status:'PENDING_REVIEW',display:'full_poster'};
  assert.ok(validate(input).some(x=>x.id===e.id&&x.code==='PREMIUM_ART_REQUIRED'));
  input.master[e.id].status='APPROVED';
  assert.ok(!validate(input).some(x=>x.id===e.id));
});
