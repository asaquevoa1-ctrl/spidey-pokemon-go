/* FLY Premium: atalhos de navegação de longa lista, sem recalcular/alterar rotas.
   Usa a instância de FLY já montada em fly-v1.js. */
(() => {
  'use strict';
  function init(){
    const root=document.getElementById('flyView');
    const hero=root?.querySelector('.hero.hero-compact');
    if(!root||!hero||root.querySelector('.fly-premium-quick-nav'))return false;
    const nav=document.createElement('nav');
    nav.className='fly-premium-quick-nav';
    nav.setAttribute('aria-label','Atalhos da rota mundial');
    const defs=[
      {to:'flyRouteList',label:'Ver coordenadas',icon:'◎'},
      {to:'flyNow',label:'Ver horários',icon:'◷'}
    ];
    defs.forEach(({to,label,icon})=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.dataset.flyJump=to;
      const ornament=document.createElement('span');
      ornament.setAttribute('aria-hidden','true');
      ornament.textContent=icon;
      const title=document.createElement('span');title.textContent=label;
      btn.append(ornament,title);
      nav.appendChild(btn);
    });
    nav.addEventListener('click',e=>{
      const btn=e.target.closest?.('[data-fly-jump]');
      if(!btn||!nav.contains(btn))return;
      const target=root.querySelector('#'+btn.dataset.flyJump);
      if(!target)return;
      const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView?.({behavior:reduce?'auto':'smooth',block:'start'});
      // Mantém leitura acessível ao navegar pelo botão na lista longa.
      if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
      target.focus?.({preventScroll:true});
    });
    hero.insertAdjacentElement('afterend',nav);
    return true;
  }
  window.SpideyFlyPremium=Object.freeze({init});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.addEventListener('spideycontentready',init);
  window.addEventListener('spideyviewchange',init);
})();

/* World Atlas: independent city explorer; never changes the 64 official Fly points. */
(() => {
  'use strict';
  const localCity={name:'Ponta Grossa, Paraná',flag:'🇧🇷',timezone:'America/Sao_Paulo',lat:-25.094999,lon:-50.161999,reference:true};
  const cityArt=Object.freeze({
    // Add a verified original city artwork URL here only after its asset is committed.
  });
  const css = '.spidey-world-atlas{margin:14px 0;padding:18px;border:1px solid #947441;border-radius:20px;background:radial-gradient(ellipse at 100% 0%,#4a3920 0%,transparent 52%),linear-gradient(145deg,#182332,#0b111b);color:#f7edda;box-shadow:0 10px 25px #0004;overflow:hidden}.spidey-world-atlas *{box-sizing:border-box}.spidey-world-atlas .atlas-kicker{font-size:.68rem;letter-spacing:.21em;color:#f2ca80;font-weight:700}.spidey-world-atlas h2{font-family:Georgia,serif;color:#fff3d8;font-size:clamp(1.45rem,5vw,2.1rem);margin:5px 0 8px}.spidey-world-atlas p{margin:6px 0;color:#d8d5cb;font-size:.82rem;line-height:1.45}.spidey-world-atlas label{display:block;margin-top:12px;font-size:.78rem;color:#f2ca80}.spidey-world-atlas select{width:100%;min-height:44px;background:#182230;color:#fff;border:1px solid #987a48;border-radius:10px;padding:9px;margin:5px 0 12px;font-size:1rem}.spidey-world-atlas .atlas-city{display:block;font-family:Georgia,serif;font-size:1.35rem;color:#fff4dd;overflow-wrap:anywhere}.spidey-world-atlas .atlas-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.spidey-world-atlas .atlas-facts>div{background:#ffffff0a;border:1px solid #ffffff20;padding:10px;border-radius:12px;min-width:0}.spidey-world-atlas .atlas-facts span{display:block;color:#e0c18a;font-size:.7rem;margin-bottom:4px}.spidey-world-atlas .atlas-facts strong{display:block;font-size:.85rem;color:#fff;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.spidey-world-atlas .atlas-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.spidey-world-atlas button{border-radius:10px;min-height:44px;padding:8px;border:1px solid #d7ae67;font-weight:700;color:#f5d59a;background:#182230;cursor:pointer}.spidey-world-atlas button[data-atlas-copy]{background:linear-gradient(135deg,#ffdf9a,#b88639);color:#18130a}.spidey-world-atlas .atlas-art{width:100%;height:auto;border-radius:14px;margin:8px 0;display:block}.spidey-world-atlas [hidden]{display:none!important}.spidey-world-atlas .atlas-status{min-height:1.2em}';
  let root,points=[localCity],active=localCity,loading=false,loaded=false;
  const coord=p=>p.lat.toFixed(6)+', '+p.lon.toFixed(6);
  const fmt=(zone)=>new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
  function updateClock(){if(!root||root.closest('[hidden]')||document.hidden)return;root.querySelector('[data-atlas-local]').textContent=fmt(active.timezone);root.querySelector('[data-atlas-br]').textContent=fmt('America/Sao_Paulo');}
  function show(){
    if(!root)return;
    root.querySelector('.atlas-city').textContent=active.flag+' '+active.name;
    root.querySelector('[data-atlas-coordinate]').textContent=coord(active);
    root.querySelector('[data-atlas-zone]').textContent=active.timezone;
    root.querySelector('[data-atlas-note]').textContent=active.reference?'Referência urbana de Ponta Grossa (IBGE / UNGEGN). Não representa uma Poképarada nem altera a rota mundial.':'Referência urbana da lista Fly. Não representa uma Poképarada específica.';
    root.querySelector('.atlas-status').textContent='';
    const im=root.querySelector('.atlas-art'),art=cityArt[active.name];
    im.hidden=true;im.removeAttribute('src');
    if(art){im.alt='Maquete artística de '+active.name;im.onload=()=>{if(im.getAttribute('src')===art)im.hidden=false;};im.onerror=()=>{im.hidden=true;};im.src=art;}
    updateClock();
  }
  function fill(){
    const s=root.querySelector('select');const previous=active.name;
    s.replaceChildren(...points.map((p,i)=>{const o=node('option','',p.flag+' '+p.name);o.value=String(i);return o;}));
    const i=Math.max(0,points.findIndex(p=>p.name===previous));s.value=String(i);active=points[i];show();
  }
  function init(){
    const view=document.getElementById('flyView');const hero=view?.querySelector('.hero.hero-compact');
    if(!hero)return;
    if(!root){
      const style=node('style');style.id='spidey-atlas-style';style.textContent=css;document.head.append(style);
      root=node('section','spidey-world-atlas');root.setAttribute('aria-label','Spidey World Atlas');
      root.innerHTML='<div class="atlas-kicker">SPIDEY · WORLD ATLAS</div><h2>Explore o mundo</h2><p>Escolha um destino, confira seu horário e copie as coordenadas.</p><label for="atlasDestination">Destino</label><select id="atlasDestination"></select><img class="atlas-art" hidden decoding="async" loading="lazy" alt=""><strong class="atlas-city"></strong><div class="atlas-facts"><div><span>Horário local</span><strong data-atlas-local>—</strong></div><div><span>Horário de Brasília</span><strong data-atlas-br>—</strong></div><div><span>Coordenadas</span><strong data-atlas-coordinate></strong></div><div><span>Fuso horário</span><strong data-atlas-zone></strong></div></div><div class="atlas-actions"><button type="button" data-atlas-copy>Copiar coordenadas</button><button type="button" data-atlas-route>Ver rota mundial</button></div><p data-atlas-note></p><p class="atlas-status" role="status"></p>';
      // Preserve the event selector at the top of FLY on narrow screens.
      // The Atlas is context, not a gate in front of the route controls.
      const selector=view.querySelector('#flyEventSelect');
      const quick=view.querySelector('.fly-premium-quick-nav');
      (selector||quick||hero).insertAdjacentElement('afterend',root);
      root.querySelector('select').addEventListener('change',e=>{active=points[Number(e.target.value)]||localCity;show();});
      root.querySelector('[data-atlas-copy]').addEventListener('click',async()=>{const s=root.querySelector('.atlas-status'),value=coord(active);try{await navigator.clipboard.writeText(value);s.textContent='Coordenadas copiadas.';}catch{window.prompt('Copie as coordenadas:',value);}});
      root.querySelector('[data-atlas-route]').addEventListener('click',()=>{const t=view.querySelector('#flyRouteList');if(!t)return;t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});t.setAttribute('tabindex','-1');t.focus({preventScroll:true});});
      fill();
      setInterval(updateClock,15000);
      document.addEventListener('visibilitychange',updateClock);
    }
    updateClock();
    if(!loaded&&!loading&&window.SpideyFlyCore){
      loading=true;window.SpideyFlyCore.loadPoints().then(list=>{
        points=[localCity,...list.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.timezone)];
        loaded=true;fill();
      }).catch(()=>{root.querySelector('.atlas-status').textContent='Lista mundial temporariamente indisponível.';}).finally(()=>{loading=false;});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('spideycontentready',init);window.addEventListener('spideyviewchange',init);
})();
