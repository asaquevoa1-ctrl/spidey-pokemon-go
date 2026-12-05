(() => {
  'use strict';
  function sourceLabel(e){return window.SpideyPlayer.source(e)}
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const EVENT_SELECTOR='[data-event-id],[data-v22-event]';
  let lastNewsMarkup = null;
  function flyActions(root=document){
    // Limit work to event cards in the changed subtree. Other UI updates must not
    // rescan the full calendar/weekly list on every animation frame.
    const cards=[];
    if(root.matches?.(EVENT_SELECTOR))cards.push(root);
    root.querySelectorAll?.(EVENT_SELECTOR).forEach(card=>cards.push(card));
    const byId=new Map((state.events||[]).map(event=>[event.id,event]));
    for(const card of cards){
      if(card.querySelector('.cc-fly-action'))continue;
      const id=card.dataset.eventId||card.dataset.v22Event,e=byId.get(id);
      if(!window.SpideyFlyCore.eligible(e))continue;
      const nested=card.matches('button,a')||card.closest('button,a');
      const b=document.createElement(nested?'span':'button');b.className=nested?'cc-fly-action cc-fly-label':'action-btn cc-fly-action';b.textContent=nested?'FLY • Rota mundial disponível':'FLY — Ver rota mundial';if(!nested)b.addEventListener('click',ev=>{ev.stopPropagation();window.SpideyFly.open(id)});card.append(b);
    }
  }
  function renderNews(){
    const target=document.getElementById('newsList');if(!target)return;
    const items=window.SpideyNews.build(state.events,getBrazilRange);
    const markup=items.slice(0,24).map(story=>{
      const e=story.event,multiple=story.events.length>1;
      const newsSource=e.news?.source||e.source;
      const newsEvent={...e,source:newsSource};
      const teaser=e.news?.teaser?`<div class="cc-news-teaser">${window.SpideyPlayer.image(e)}</div>`:'';
      return `<article class="cc-news-card" data-news-story="${esc(story.key)}"><span class="eyebrow">${esc(sourceLabel(newsEvent))}</span><p class="microcopy">${esc(newsSource.name||'Fonte do evento')}${story.updated?' • Atualizado '+esc(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit'}).format(new Date(story.updated))):''}</p><h2>${esc(story.title)}</h2>${teaser}<p>${esc(story.summary||'Veja os detalhes e a fonte desta novidade.')}</p>${story.events.filter(item=>item.content_type!=='news').map(item=>`<p class="microcopy">${multiple?'<strong>'+esc(item.title)+'</strong><br>':''}${esc(window.SpideyPlayer.time(item))}</p>`).join('')}<div class="action-row">${story.events.map(item=>`<button class="action-btn" data-news-event="${esc(item.id)}">${multiple?esc(item.news?.window_label||item.title):(item.content_type==='news'?'Ver novidade':'Ver evento')}</button>`).join('')}<a class="action-btn" href="${esc(newsSource.url)}" target="_blank" rel="noopener">Consultar fonte</a></div></article>`;
    }).join('')||'<p class="empty">Nenhuma novidade por enquanto.</p>';
    // Preserve news cards/images when the same catalog is checked again.
    if(lastNewsMarkup!==markup){target.innerHTML=markup;lastNewsMarkup=markup;}
  }
  function mount(){
    const nav=document.querySelector('.app-tabs'),main=document.querySelector('main');if(!nav||!main)return;
    document.body.classList.add('spidey-command-center');
    const intro=document.querySelector('.experience-intro');
    intro.querySelector('.eyebrow').textContent='SEU GUIA POKÉMON GO';
    const shortcuts=document.createElement('div');shortcuts.className='cc-shortcuts';shortcuts.innerHTML='<button class="action-btn" data-cc-view="flyView">Jogar pelo mundo</button><button class="action-btn" data-cc-view="stampsView">Explorar selos</button><button class="action-btn" data-cc-view="newsView">Novidades</button>';intro.append(shortcuts);
    // The production shell already owns the Premium News view and its tab.
    // Keep the lightweight fallback for older QA shells, but never append a
    // second #newsView: duplicate IDs made both the current, expiry-aware feed
    // and the legacy feed visible at once.
    let news=document.getElementById('newsView');
    if(!news){
      news=document.createElement('section');news.id='newsView';news.hidden=true;news.className='app-view';news.innerHTML='<section class="hero hero-compact"><span class="eyebrow">NOVIDADES</span><h1>Fique por dentro</h1><p>Veja o que vem por aí e acompanhe os anúncios de cada evento.</p></section><section class="section"><div id="newsList" class="cc-news-list"></div></section>';main.append(news);
    }
    let b=nav.querySelector('.app-tab[data-view="newsView"]');
    if(!b){b=document.createElement('button');b.className='app-tab';b.dataset.view='newsView';b.textContent='Novidades';nav.append(b);b.addEventListener('click',()=>{renderNews();setView('newsView')})}
    shortcuts.addEventListener('click',e=>{const b=e.target.closest('[data-cc-view]');if(!b)return;if(b.dataset.ccView==='flyView')window.SpideyFly.render();if(b.dataset.ccView==='newsView')renderNews();setView(b.dataset.ccView)});
    news.addEventListener('click',e=>{const b=e.target.closest('[data-news-event]');if(b)openEvent(state.events.find(e=>e.id===b.dataset.newsEvent))});
    // Decorate rendered cards without taking ownership of their data or artwork.
    const pending=new Set();
    let queued=false;
    new MutationObserver(records=>{
      for(const change of records){
        for(const node of change.addedNodes){
          if(node.nodeType!==1||node.matches?.('.cc-fly-action'))continue;
          // New card, card fragment or changes inside an existing card.
          const card=node.matches?.(EVENT_SELECTOR)?node:node.closest?.(EVENT_SELECTOR);
          if(card)pending.add(card);
          if(node.querySelector?.(EVENT_SELECTOR))pending.add(node);
        }
      }
      if(queued||pending.size===0)return;
      queued=true;
      requestAnimationFrame(()=>{
        queued=false;
        const changed=[...pending];pending.clear();
        for(const node of changed)if(node.isConnected)flyActions(node);
      });
    }).observe(main,{childList:true,subtree:true});
    window.addEventListener('spideycontentready',()=>{renderNews();flyActions()});
    const original=openEvent;openEvent=function(e){original(e);const source=detail.querySelector('.detail-body > .eyebrow');if(source)source.textContent=window.SpideyPlayer.source(e);const approved=window.SPIDEY_APPROVED_ART_MASTER?.[e.id];detail.classList.toggle('player-art-unavailable',Boolean(approved&&window.SPIDEY_UNAVAILABLE_ART?.[approved.file]));if(approved&&window.SPIDEY_UNAVAILABLE_ART?.[approved.file]&&!window.SpideyPlayer.reviewCorrection(e)){detail.querySelector('.detail-hero')?.remove();const note=document.createElement('p');note.className='player-art-notice';note.textContent='A arte deste evento está temporariamente indisponível.';detail.prepend(note)}const review=window.SPIDEY_PREVIEW_ART?.[e.id];if(approved?.display==='full_poster'||review&&(!approved||window.SpideyPlayer.reviewCorrection(e))){const hero=detail.querySelector('.detail-hero');if(hero){const holder=document.createElement('div');holder.innerHTML=window.SpideyPlayer.image(e);hero.replaceWith(holder.firstElementChild)}}if(window.SpideyFlyCore.eligible(e)){const b=document.createElement('button');b.className='action-btn cc-fly-action';b.textContent='Ver rota mundial';b.addEventListener('click',()=>{dialog.close();window.SpideyFly.open(e.id)});detail.querySelector('.detail-body')?.append(b)}dialog.scrollTop=0};
    renderNews();flyActions();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
