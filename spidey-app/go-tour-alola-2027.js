/* GO Tour Alola 2027 · arte Premium original do Spidey.
 * O pôster de Solgaleo e Lunala permanece o original aprovado.
 * Datas e cidades: https://pokemongo.com/pt-BR/news/save-the-date-go-tour-2027
 */
(() => {
  'use strict';
  const LA_SOURCE='https://pokemongo.com/gotour/losangeles';
  const KAO_SOURCE='https://pokemongo.com/pt-BR/gotour/kaohsiung';
  const GLOBAL_SOURCE='https://pokemongo.com/pt-BR/gotour/global';
  const TYPE_NULL_MEDIA='assets/events/official/alola-2027/type-null-silvally.webp';
  const ART='assets/events/premium/go-tour-alola-2027-spidey-v1.avif';
  const EVENTS=Object.freeze([
    {key:'kaohsiung',id:'2027-go-tour-alola-kaohsiung',flag:'🇹🇼',name:'Kaohsiung',location:'Taiwan',date:'19–21',kind:'Presencial',copy:'19 a 21/02/2027, das 9h às 17h em Taiwan. Em Brasília: das 22h da véspera às 6h do dia do evento. Love River Bay e Pier-2 Art Center. Ingresso de um dia: NT$ 818 (cerca de R$ 139).'},
    {key:'losangeles',id:'2027-go-tour-alola-los-angeles',flag:'🇺🇸',name:'Los Angeles',location:'Califórnia, EUA',date:'19–21',kind:'Presencial',copy:'19 a 21/02/2027, das 9h às 17h em Los Angeles (das 14h às 22h em Brasília), no Rose Bowl Stadium e no Brookside Golf Course. Ingresso de um dia: US$ 30 (cerca de R$ 168).'},
    {key:'global',id:'2027-go-tour-alola-global',flag:'🌎',name:'Global',location:'Mundo todo',date:'27–28',kind:'Mundial',copy:'27 e 28 de fevereiro de 2027, das 10h às 18h no horário de cada região.'}
  ]);
  let selected=null;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const todayBrazil=()=>{
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
  };
  function countdown(){
    const d=todayBrazil(),now=Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));
    const days=Math.round((Date.UTC(2027,1,19)-now)/86400000);
    if(days>1)return 'Faltam '+days+' dias';
    if(days===1)return 'Começa amanhã';
    if(d<='2027-02-21')return 'Presenciais agora';
    if(d<'2027-02-27')return 'Global em breve';
    if(d<='2027-02-28')return 'Global agora';
    return 'Edição encerrada';
  }
  function globalGuide(){
    const habitats=[
      ['Campo de Treinamento Magistral','10h–11h · 14h–15h','Rattata e Grimer de Alola, Marowak de Alola, Rowlet, Litten, Popplio, Pikipek, Yungoos, Crabrawler, Stufful, Passimian e Komala.'],
      ['Recife Rochoso Abundante','11h–12h · 15h–16h','Geodude e Marowak de Alola, Rowlet, Litten, Popplio, Mareanie, Dewpider, Fomantis, Wimpod e Bruxish, entre outros.'],
      ['Mini Mercado Medonho','12h–13h · 16h–17h','Raichu, Sandshrew, Vulpix e Meowth de Alola, Rowlet, Litten, Popplio, Grubbin, Sandygast, Togedemaru e Mimikyu.'],
      ['Quiosque de Surfe Paradisíaco','13h–14h · 17h–18h','Raichu, Diglett e Exeggutor de Alola, Rowlet, Litten, Popplio, Cutiefly, Mudbray, Morelull, Bounsweet, Oranguru e Jangmo-o.']
    ];
    return '<div class="alola-guide" aria-label="Guia Global">'+
     '<div class="alola-guide-grid">'+
      '<section aria-label="Para todos"><h4>Para todos</h4><p>Acesso gratuito. Das 0h às 23h59: até seis trocas especiais por dia, metade da Poeira nas trocas e até três corações por atividade de companheiro selecionada.</p><p>Tapu Koko, Lele, Bulu e Fini podem aparecer no Incenso, inclusive no de Aventura Diária.</p></section>'+
      '<section aria-label="Com ingresso"><h4>Com ingresso</h4><p>Ingresso opcional: US$ 14,99 (cerca de R$ 84). A loja brasileira pode cobrar um preço local diferente. Nos horários do evento: chance maior de Brilhantes, Incenso em dobro e Unown A, L, M, N, O, S e U no Incenso.</p><p>O dia todo: até nove passes ao girar Ginásios e evoluções de Pikachu, Exeggcute e Cubone para as formas de Alola.</p></section>'+
     '</div>'+
     '<details class="alola-guide-section"><summary>Reides e estreias</summary><div class="alola-guide-content">'+
      '<figure class="alola-guide-media"><img src="'+TYPE_NULL_MEDIA+'" alt="Tipo Nulo e Silvally na imagem oficial do GO Tour" width="750" height="427" loading="lazy" decoding="async"><figcaption>Imagem do anúncio oficial · Pokémon GO</figcaption></figure>'+
      '<p><b>1 estrela, nos dois dias:</b> quatro Pikachu com boné, gorro ou chapéus de Elio e Selene.</p>'+
      '<p><b>5 estrelas, nos dois dias:</b> Tipo Nulo e os quatro Tapus. <b>Sábado:</b> Lunala. <b>Domingo:</b> Solgaleo.</p>'+
      '<p><b>Tipo Nulo → Silvally:</b> 50 doces após ganhar 20 corações com Tipo Nulo como companheiro. <b>Comfey Brilhante:</b> estreia global em Ovos de 10 km.</p>'+
     '</div></details>'+
     '<details class="alola-guide-section"><summary>Habitats e Ovos</summary><div class="alola-guide-content">'+
      '<p>Horários locais, iguais no sábado e no domingo.</p><dl class="alola-guide-habitats">'+habitats.map(([name,hours,pokemon])=>'<dt>'+escape(name)+' <span>'+escape(hours)+'</span></dt><dd>'+escape(pokemon)+'</dd>').join('')+'</dl>'+
      '<p><b>Ovos 2 km:</b> seis formas de Alola anunciadas, além de Exeggcute, Cubone e Pichu. <b>5 km:</b> Salandit, Turtonator, Drampa e Dhelmise, entre outros. <b>10 km:</b> os quatro estilos de Oricorio e Comfey.</p>'+
     '</div></details>'+
     '<details class="alola-guide-section"><summary>Pesquisas e escolha Sol ou Lua</summary><div class="alola-guide-content">'+
      '<p><b>Grátis:</b> Pesquisa Especial do Rhi com Tipo Nulo a partir de 22/02 às 10h locais. Nas tarefas de campo, Pyukumuku e outros Pokémon temáticos.</p>'+
      '<p><b>Com ingresso:</b> a Pesquisa Magistral de Poipole Brilhante não expira. A Pesquisa Temporária Sol ou Lua vai de sábado às 10h a domingo às 17h59 locais.</p>'+
      '<p><b>Sol:</b> Solgaleo com Fundo Especial, 5 doces extras nas suas reides e duração dobrada de Solaraço. <b>Lua:</b> Lunala com Fundo Especial, 5 doces extras nas suas reides e duração dobrada de Feixe Espectral.</p>'+
     '</div></details></div>';
  }
  function exchangeNote(key){
    const pair=key==='kaohsiung'?'twd-to-brl-rate':'usd-to-brl-rate';
    return '<p class="alola-tour-detail-confirm">Estimativa pela <a href="https://wise.com/br/currency-converter/'+pair+'" target="_blank" rel="noopener noreferrer">cotação da Wise</a> de 03/12/2026, sem taxas. O valor final pode variar.</p>';
  }
  function detail(item){
    return '<div class="alola-tour-detail" id="alolaTourSelectedDetail" aria-live="polite">'+
      '<div class="alola-tour-detail-heading"><span class="alola-tour-detail-flag" aria-hidden="true">'+escape(item.flag)+'</span>'+
      '<div><small>'+escape(item.kind)+' · '+escape(item.location)+'</small><h3>'+escape(item.name)+'</h3></div>'+
      '<strong>'+escape(item.date)+' <small>FEV</small></strong></div>'+
      '<p>'+escape(item.copy)+'</p>'+(item.key==='global'?globalGuide():'')+exchangeNote(item.key)+
      '<div class="alola-tour-detail-actions"><button type="button" data-alola-open="'+escape(item.id)+'">Ver evento completo <span aria-hidden="true">↗</span></button>'+
      '<a href="'+(item.key==='global'?GLOBAL_SOURCE:item.key==='kaohsiung'?KAO_SOURCE:LA_SOURCE)+'" rel="noopener noreferrer" target="_blank">Fonte oficial</a></div>'+
      '<p class="alola-tour-action-status" role="status" aria-live="polite"></p></div>';
  }
  function selection(root){
    root.querySelectorAll('[data-alola-select]').forEach(button=>{
      const yes=button.dataset.alolaSelect===selected;
      button.classList.toggle('is-selected',yes);
      button.setAttribute('aria-expanded',String(yes));
      button.setAttribute('aria-pressed',String(yes));
    });
    const target=root.querySelector('#alolaTourDetailMount');
    if(!target)return;
    target.hidden=!selected;
    target.innerHTML=selected?detail(EVENTS.find(i=>i.key===selected)||EVENTS[0]):'';
  }
  function mount(){
    const home=document.getElementById('playerHome');
    if(!home||home.querySelector('#spideyGoTourAlola2027'))return;
    const root=document.createElement('section');
    root.id='spideyGoTourAlola2027';
    root.className='alola-tour-2027';
    root.setAttribute('aria-labelledby','alolaTour2027Title');
    root.innerHTML='<header class="alola-tour-top">'+
      '<div class="alola-tour-heading"><img class="alola-tour-brand-logo" src="assets/branding/20261019/spidey-icon-cosmic-192.png" width="42" height="42" alt=""><div><span class="alola-tour-eyebrow">✦ SPIDEY · PRÓXIMA GRANDE AVENTURA</span>'+
      '<h2 id="alolaTour2027Title">GO Tour <em>Alola 2027</em></h2></div></div>'+
      '<span class="alola-tour-countdown">'+escape(countdown())+'</span></header>'+
      '<div class="alola-tour-poster">'+
      '<img class="alola-tour-premium-art" src="'+ART+'" alt="Arte Premium Spidey: Solgaleo e Lunala temáticos num cenário tropical com as três datas oficiais" loading="lazy" decoding="async">'+
      '<button type="button" class="alola-tour-view-art" data-alola-art-open>Ver arte completa</button>'+
      '</div>'+
      '<div class="alola-tour-events-title"><span>ESCOLHA SEU EVENTO</span><small>Datas confirmadas</small></div>'+
      '<div class="alola-tour-cards" role="group" aria-label="Eventos GO Tour Alola 2027">'+EVENTS.map(item=>
        '<button type="button" class="alola-tour-card alola-tour-'+escape(item.key)+'" data-alola-select="'+escape(item.key)+'" aria-controls="alolaTourDetailMount" aria-expanded="false" aria-pressed="false">'+
        '<span class="alola-tour-card-flag" aria-hidden="true">'+escape(item.flag)+'</span>'+
        '<strong>'+escape(item.name)+'</strong>'+
        '<small>'+escape(item.location)+'</small>'+
        '<span class="alola-tour-card-date"><b>'+escape(item.date)+'</b> <span>FEV</span></span>'+
        '</button>').join('')+'</div>'+
      '<div id="alolaTourDetailMount" hidden></div>'+
      '<dialog id="alolaTourPosterDialog" class="alola-tour-lightbox" aria-label="Pôster GO Tour Alola 2027"><button type="button" data-alola-art-close>✕ Fechar</button><img src="'+ART+'" alt="Pôster Premium Spidey GO Tour Alola 2027 completo"></dialog>'+
      '<footer class="alola-tour-bottom"><span>Guia oficial do Global disponível.</span><a href="'+GLOBAL_SOURCE+'" target="_blank" rel="noopener noreferrer">Comunicado oficial ↗</a></footer>';
    const img=root.querySelector('.alola-tour-premium-art');
    img.addEventListener('error',()=>{
      root.querySelector('.alola-tour-poster').classList.add('image-unavailable');
      root.querySelector('[data-alola-art-open]')?.setAttribute('hidden','');
    },{once:true});
    const anchor=home.querySelector('#spideyCalendarPremium')||home.querySelector('.spidey-command-cockpit')||home.querySelector('.player-home-head');
    if(anchor)anchor.insertAdjacentElement('afterend',root);
    else home.prepend(root);
    selection(root);
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('#spideyGoTourAlola2027 [data-alola-art-open]')) {
      document.getElementById('alolaTourPosterDialog')?.showModal();
      return;
    }
    if(event.target.closest('#spideyGoTourAlola2027 [data-alola-art-close]')) {
      document.getElementById('alolaTourPosterDialog')?.close();
      return;
    }
    const choose=event.target.closest('#spideyGoTourAlola2027 [data-alola-select]');
    if(choose){
      selected=choose.dataset.alolaSelect===selected?null:choose.dataset.alolaSelect;
      selection(choose.closest('#spideyGoTourAlola2027'));
      return;
    }
    const open=event.target.closest('#spideyGoTourAlola2027 [data-alola-open]');
    if(open&&window.SpideyOpenSharedEvent?.(open.dataset.alolaOpen)!==true){
      const status=open.closest('.alola-tour-detail')?.querySelector('.alola-tour-action-status');
      if(status)status.textContent='Atualizando a agenda. Consulte a fonte oficial enquanto isso.';
    }
  });
  window.addEventListener('spideyhomeupdated',mount);
  window.addEventListener('spideycontentready',mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();