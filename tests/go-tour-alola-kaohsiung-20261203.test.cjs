'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('spidey-app/'+f,'utf8');
const events=JSON.parse(read('data/events.json')).events;
const event=events.find(x=>x.id==='2027-go-tour-alola-kaohsiung');
test('O detalhe mantém o pôster de Alola, em vez de montar um bloco de texto',()=>{
  const window={};
  const image={dataset:{},removeAttribute(){},replaceWith(){assert.fail('O cartaz válido não deve ser substituído')}};
  const detail={querySelector:s=>s==='.detail-hero'?image:null};
  const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []}};
  const c=vm.createContext({window,document,detail,state:{events},eventList:{},renderEvents(){},openEvent(){},
    MutationObserver:class{observe(){}},setTimeout(){},queueMicrotask(){}});
  for(const p of ['premium-approved-master.js','preview-art.js','art-system.js','premium-event-art.js'])vm.runInContext(read(p),c);
  const original=window.SPIDEY_APPROVED_ART_MASTER[event.id];
  vm.runInContext('openEvent(state.events.find(e=>e.id==="2027-go-tour-alola-kaohsiung"))',c);
  assert.equal(image.src,original.file+'?v='+original.sha256.slice(0,12));
  for(const id of ['global','kaohsiung','los-angeles']){
    const item=events.find(x=>x.id==='2027-go-tour-alola-'+id);
    for(const role of ['thumb','card','weekly','hero','poster'])
      assert.equal(window.SpideyArt.resolve(item,role).url,original.file);
  }
  assert.equal(window.SpideyArt.usable({url:original.file,width:700,height:1114,sha256:'f'.repeat(64),
    approvedEventId:event.id},'hero'),false);
  assert.equal(window.SpideyArt.usable({url:'assets/events/premium/image.avif',width:700,height:1114},'hero'),false);
});
test('Kaohsiung tem três datas, horários locais e conversão correta sem coordenadas inventadas',()=>{
  assert.equal(event.schedule.sessions.length,3);
  assert.equal(event.schedule.sessions[0].start,'2027-02-19T09:00:00+08:00');
  assert.equal(event.schedule.sessions[2].end,'2027-02-21T17:00:00+08:00');
  assert.equal(new Date(event.schedule.sessions[0].start).getTime(),Date.parse('2027-02-18T22:00:00-03:00'));
  assert.equal(new Date(event.schedule.sessions[2].end).getTime(),Date.parse('2027-02-21T06:00:00-03:00'));
  assert.equal(event.audit.ticket_price_twd,818);
  assert.match(event.summary,/Love River Bay e no Pier-2 Art Center/);
  assert.match(event.summary,/NT\$ 818/);
  assert.equal(event.locations.length,0);
  assert.equal(event.gpx.enabled,false);
  assert.equal(event.notifications.enabled,false);
});
