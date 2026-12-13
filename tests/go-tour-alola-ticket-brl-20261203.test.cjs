'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=path=>fs.readFileSync('spidey-app/'+path,'utf8');
const prices=[
  ['kaohsiung','kaohsiung','NT$ 818','R$ 139','twd-to-brl-rate'],
  ['losangeles','los-angeles','US$ 30','R$ 168','usd-to-brl-rate'],
  ['global','global','US$ 14,99','R$ 84','usd-to-brl-rate']
];

test('Alola: os três detalhes da agenda mantêm moeda original, estimativa datada e aviso',()=>{
  const events=JSON.parse(read('data/events.json')).events;
  for(const [,slug,original,brl] of prices){
    const event=events.find(e=>e.id==='2027-go-tour-alola-'+slug);
    const summary=event.public_summary||event.summary;
    assert.ok(summary.includes(original+' (cerca de '+brl+')'),slug);
    assert.match(summary,/03\/12\/2026, sem taxas\. O valor final pode variar/);
    if(slug==='global')assert.match(summary,/Acesso gratuito e ingresso opcional.*loja brasileira/);
    if(slug==='los-angeles'){
      assert.equal(event.source.url,'https://pokemongo.com/gotour/losangeles');
      assert.equal(event.schedule.sessions.length,3);
      assert.equal(event.gpx.enabled,false);
    }
  }
});

test('Alola: selecionar cada cartão na Home mostra preço e cotação correspondentes',()=>{
  const target={innerHTML:'',hidden:true};
  const root={
    setAttribute(){},querySelectorAll(){return []},
    querySelector(s){return s==='#alolaTourDetailMount'?target:{addEventListener(){}}}
  };
  let onClick;
  const document={
    readyState:'complete',getElementById:()=>({querySelector:()=>null,prepend(){}}),
    createElement:()=>root,addEventListener:(type,cb)=>{if(type==='click')onClick=cb}
  };
  vm.runInNewContext(read('go-tour-alola-2027.js'),{document,window:{addEventListener(){}}});
  for(const [key,,original,brl,pair] of prices){
    const button={dataset:{alolaSelect:key},closest:()=>root};
    onClick({target:{closest:s=>s.includes('[data-alola-select]')?button:null}});
    assert.equal(target.hidden,false,key);
    assert.ok(target.innerHTML.includes(original+' (cerca de '+brl+')'),key);
    assert.ok(target.innerHTML.includes('currency-converter/'+pair),key);
    assert.match(target.innerHTML,/03\/12\/2026, sem taxas\. O valor final pode variar/);
    if(key==='global')assert.match(target.innerHTML,/Acesso gratuito.*Ingresso opcional/);
  }
  const html=read('index.html'),sw=read('sw.js');
  assert.match(html,/go-tour-alola-2027\.js\?v=20261203-alola-ingressos-brl1/);
  assert.match(sw,/const CACHE = 'spidey-app-[0-9]{8}-[^']+'/);
  assert.match(sw,/'\.\/go-tour-alola-2027\.js'/);
});
