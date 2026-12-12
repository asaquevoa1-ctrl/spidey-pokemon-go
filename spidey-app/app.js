const BRAZIL_CALENDAR_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});

function brazilDateKey(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const parts = Object.fromEntries(BRAZIL_CALENDAR_FORMAT.formatToParts(date)
    .filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Grid dates represent the day printed on a button, rather than an instant.
function calendarDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function calendarToday(reference = new Date()) {
  const [year, month, day] = brazilDateKey(reference).split('-').map(Number);
  return new Date(year, month - 1, day);
}

const initialCalendarDay = calendarToday();
const state = {
  events: [],
  flyEvents: [],
  stamps: [],
  month: new Date(initialCalendarDay.getFullYear(), initialCalendarDay.getMonth(), 1),
  deferredInstall: null,
};

const $ = (selector) => document.querySelector(selector);
const calendar = $('#calendar');
const eventList = $('#eventList');
const stampList = $('#stampList');
const mapSummary = $('#mapSummary');
const dialog = $('#eventDialog');
const detail = $('#eventDetail');
const toast = $('#toast');

const MONTHS = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function parseDate(value) {
  return value ? new Date(value) : null;
}

function formatDateTime(date, timeZone = 'America/Sao_Paulo') {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    hour12: false, timeZone,
  }).format(date);
}

function formatDateOnly(value) {
  if (!value) return 'A confirmar';
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(year, month - 1, day));
}

function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function endOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999); }

function getBrazilRange(event) {
  if (typeof window !== 'undefined' && window.SpideyDateOnly?.valid(event)) return window.SpideyDateOnly.bounds(event);
  return {
    start: parseDate(event.schedule?.start_brazil || event.schedule?.start_local),
    end: parseDate(event.schedule?.end_brazil || event.schedule?.end_local),
  };
}

function eventVisibleInPublicAgenda(event, now = new Date()) {
  if (event?.status !== 'published') return false;
  // News is an announcement, not a live event. Its archive is separate.
  if (event.content_type === 'news') return true;
  // Date-only events end after their last LOCAL calendar day, not BRT midnight.
  if (window.SpideyDateOnly?.valid(event)) {
    return window.SpideyDateOnly.localDay(event, now) <= event.schedule.end_date;
  }
  const { end } = getBrazilRange(event);
  // Never advertise an event with an unknown end as active indefinitely.
  return Boolean(end && Number.isFinite(end.getTime()) && end.getTime() > now.getTime());
}

function isEventActive(event, now = new Date()) {
  if (window.SpideyDateOnly?.valid(event)) return false;
  const sessions = event.schedule?.sessions;
  return sessions?.length ? sessions.some(session => new Date(session.start) <= now && now < new Date(session.end))
    : getBrazilRange(event).start <= now && now < getBrazilRange(event).end;
}

function overlapsDay(event, day) {
  const { start, end } = getBrazilRange(event);
  if (!start || !end) return false;
  const firstDay = brazilDateKey(start);
  const lastDay = brazilDateKey(end);
  const selectedDay = calendarDateKey(day);
  return Boolean(firstDay && lastDay && firstDay <= selectedDay && lastDay >= selectedDay);
}

function formatRange(event) {
  if (window.SpideyDateOnly?.valid(event)) return window.SpideyDateOnly.label(event);
  if (event.schedule?.sessions?.length) return event.schedule.sessions.map(session =>
    `${formatDateTime(new Date(session.start))} → ${formatDateTime(new Date(session.end))}`).join('; ');
  const { start, end } = getBrazilRange(event);
  if (!start || !end) return 'Horário a confirmar';
  const zone = event.schedule?.brazil_timezone || 'America/Sao_Paulo';
  return `${formatDateTime(start, zone)} → ${formatDateTime(end, zone)}`;
}

function eventArtVisible(event) {
  if (event?.presentation?.hide_poster_until_corrected === true || event?.id === '2026-09-tcg-30th-us-retail') return false;
  if (event?.presentation?.no_unverified_poster !== true) return true;
  return Boolean(window.SPIDEY_APPROVED_ART_MASTER?.[event.id]?.file ||
    event.official_media?.classification === 'official_illustration' ||
    (event.art?.url && !/spidey-logo|fallback/i.test(event.art.url)));
}

function verifiedDateVisual(event) {
  const iso = String(event?.schedule?.start_date || event?.schedule?.start_local || '');
  const match = iso.match(/^\d{4}-(\d{2})-(\d{2})/);
  const months = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  const day = match ? match[2] : 'GO';
  const month = match ? months[Number(match[1]) - 1] : 'EVENTO';
  return `<span class="spidey-verified-date" role="img" aria-label="Evento confirmado, início em ${day}/${match ? match[1] : '--'}"><span class="spidey-verified-date-kicker">DATA CONFIRMADA</span><strong>${day}</strong><small>${month}</small></span>`;
}

function generatedEventArtUrl(event) {
  const id = String(event?.id || 'evento')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'evento';
  return `assets/events/generated/${id}.svg`;
}

function eventImage(event) {
  // Keep calendar cards and event details aligned with the canonical Premium registry.
  // Never use stale event.art.url when an approved replacement exists.
  const approved = window.SPIDEY_APPROVED_ART_MASTER?.[event?.id];
  if (approved?.file && !window.SPIDEY_UNAVAILABLE_ART?.[approved.file]) {
    return approved.file + (approved.sha256 ? '?v=' + approved.sha256.slice(0, 12) : '');
  }
  if (!window.SPIDEY_APPROVED_ART_MASTER?.[event.id] && event.official_media?.classification === 'official_illustration') {
    return `${event.official_media.file}?v=${event.official_media.sha256.slice(0, 12)}`;
  }
  const artUrl = String(event.art?.url || '').trim();
  const forbidden = !artUrl || /^data:/i.test(artUrl) || /spidey-logo/i.test(artUrl) || /fallback.*logo/i.test(artUrl);
  const url = forbidden ? generatedEventArtUrl(event) : artUrl;
  const version = forbidden ? '' : (event.art?.web_sha256 || event.art?.sha256);
  return url.startsWith('assets/') && version ? `${url}?v=${String(version).slice(0, 12)}` : url;
}

function validCoordinate(point) {
  const latRaw = point?.latitude;
  const lonRaw = point?.longitude;
  if (latRaw === null || latRaw === undefined || latRaw === '' || lonRaw === null || lonRaw === undefined || lonRaw === '') return false;
  const latitude = Number(latRaw);
  const longitude = Number(lonRaw);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function exactPokestop(stop) {
  return validCoordinate(stop) && stop.coordinate_type === 'exact_pokestop' && ['confirmed', 'verified', 'official', 'community_verified'].includes(stop.coordinate_confidence);
}

function renderStats() {
  const now = new Date();
  const monthStart = calendarDateKey(new Date(state.month.getFullYear(), state.month.getMonth(), 1));
  const monthEnd = calendarDateKey(new Date(state.month.getFullYear(), state.month.getMonth() + 1, 0));
  $('#nowCount').textContent = state.events.filter((event) => {
    const { start, end } = getBrazilRange(event);
    return start && end && isEventActive(event, now);
  }).length;
  $('#monthCount').textContent = state.events.filter((event) => {
    const { start, end } = getBrazilRange(event);
    return start && end && brazilDateKey(start) <= monthEnd && brazilDateKey(end) >= monthStart;
  }).length;
  $('#nextCount').textContent = state.events.filter((event) => {
    const { start } = getBrazilRange(event);
    return start && start > now;
  }).length;
}

function renderCalendar() {
  calendar.innerHTML = '';
  $('#monthLabel').textContent = MONTHS.format(state.month);
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  const first = new Date(year, month, 1);
  const gridStart = new Date(year, month, 1 - first.getDay());
  const today = calendarDateKey(calendarToday());
  const current=calendarToday();
  $('#prevMonth').disabled=state.month.getFullYear()<=current.getFullYear() && state.month.getMonth()<=current.getMonth();

  for (let i = 0; i < 42; i += 1) {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + i);
    const events = state.events.filter((event) => overlapsDay(event, day));
    const button = document.createElement('button');
    button.className = 'calendar-day';
    if (day.getMonth() !== month) button.classList.add('outside');
    if (calendarDateKey(day) === today) button.classList.add('today');
    if (events.length) button.classList.add('has-event');
    button.innerHTML = `<span class="day-number">${day.getDate()}</span><span class="event-dots">${events.slice(0, 4).map(() => '<i class="event-dot"></i>').join('')}</span>`;
    button.title = events.length ? `${events.length} evento(s)` : 'Sem eventos';
    button.addEventListener('click', () => {
      if (events.length === 1) openEvent(events[0]);
      else if (events.length > 1) renderEvents(events);
      else showToast('Nenhum evento neste dia.');
    });
    calendar.appendChild(button);
  }
  renderStats();
}

function renderEvents(events = state.events.filter((event) => event.content_type !== 'news')) {
  const now = new Date();
  const sorted = events.filter(event => event.content_type !== 'news' && eventVisibleInPublicAgenda(event, now)).sort((a, b) => (getBrazilRange(a).start?.getTime() || Number.MAX_SAFE_INTEGER) - (getBrazilRange(b).start?.getTime() || Number.MAX_SAFE_INTEGER));
  eventList.innerHTML = '';
  if (!sorted.length) {
    eventList.innerHTML = '<p class="empty">Nenhum evento disponível.</p>';
    return;
  }
  sorted.forEach((event) => {
    const card = document.createElement('article');
    card.className = 'event-card';
    card.dataset.eventId = event.id;
    card.tabIndex = 0;
    card.setAttribute('role','button');
    card.setAttribute('aria-label', 'Ver evento: ' + event.title);
    card.innerHTML = `
      ${eventArtVisible(event) ? `<img class="event-thumb" loading="lazy" decoding="async" src="${eventImage(event)}" alt="${event.art?.alt || event.title}" onerror="this.onerror=null;this.src=this.dataset.fallback" data-fallback="${generatedEventArtUrl(event)}">` : verifiedDateVisual(event)}
      <div>
        <span class="eyebrow">${event.location_label || event.locations?.[0]?.label || 'Evento'}</span>
        <h3>${event.title}</h3>
        <div class="event-meta">${formatRange(event)}<br>${event.summary || ''}</div>
        <div class="badges">${(event.tags || []).slice(0, 3).map((tag) => `<span class="badge">${tag}</span>`).join('')}</div>
      </div>`;
    card.addEventListener('click', () => openEvent(event));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openEvent(event); });
    eventList.appendChild(card);
  });
}

function locationRows(event) {
  const locations = event.locations || [];
  const verified = locations.filter(validCoordinate);
  if (!verified.length) return '<p class="empty">Coordenadas não confirmadas para este evento. Consulte o endereço oficial; nenhum ponto foi inventado.</p>';
  return verified.map((loc, index) => {
    const airportReference = loc.coordinate_type === 'airport_terminal_reference' && loc.exact_raid_gym_verified === false;
    const stadiumReference = loc.coordinate_type === 'stadium_venue_reference' && loc.exact_raid_gym_verified === false;
    const landmarkReference = loc.coordinate_type === 'landmark_reference' && loc.exact_raid_gym_verified === false;
    const siteReference = loc.coordinate_type === 'venue_reference' && loc.exact_pokestop_verified === false;
    const venueReference = airportReference || stadiumReference || landmarkReference || siteReference;
    const communityReference = loc.coordinate_type === 'community_site_reference' && loc.exact_pokestop_verified === false;
    const communityValue=communityReference && /^-?\d{1,2}\.\d+,-?\d{1,3}\.\d+$/.test(String(loc.coordinate_text||'')) ? loc.coordinate_text : null;
    const value = communityValue || (venueReference || event.id === '2026-10-24-spidey-full-day-guide') && /^-?\\d{1,2}\\.\\d+,-?\\d{1,3}\\.\\d+$/.test(String(loc.coordinate_text || ''))
      ? loc.coordinate_text : `${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}`;
    const description = airportReference ? '<small>Referência do aeroporto/terminal • NÃO é Ginásio ANA verificado</small><br>'
      : stadiumReference ? '<small>Referência do Estádio de Seul • NÃO é Ginásio de reide verificado</small><br>'
      : landmarkReference ? '<small>Marco de orientação no Paseo de la Reforma. NÃO é Ginásio, Poképarada, Power Spot, ponto de selos nem limite confirmado do evento.</small><br>'
      : siteReference ? '<small>Referência da sede, NÃO é Poképarada, Ginásio ou perímetro verificado de bônus.</small><br>'
      : communityReference ? '<small>Referência comunitária não verificada para ativação de pesquisa, Poképarada ou Ginásio.</small><br>' : '';
    return `<div class="coordinates"><div><strong>${loc.label || `Ponto ${index + 1}`}</strong><br>${description}<code>${value}</code></div><button class="action-btn copy-coord" data-value="${value}">Copiar</button></div>`;
  }).join('');
}

function xmlSafe(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function downloadText(filename, content, type = 'application/gpx+xml;charset=utf-8') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function gpxDocument(name, points) {
  const waypoints = points.map((point) => `  <wpt lat="${point.latitude}" lon="${point.longitude}"><name>${xmlSafe(point.name)}</name></wpt>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Spidey Pokemon GO" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${xmlSafe(name)}</name></metadata>\n${waypoints}\n</gpx>`;
}

function downloadGpx(event) {
  const points = (event.locations || []).filter(validCoordinate).map((loc) => ({ ...loc, name: loc.label || event.title }));
  downloadText(event.gpx?.filename || `${event.slug || event.id || 'spidey-evento'}.gpx`, gpxDocument(event.title, points));
  showToast('GPX gerado.');
}

function renderStampStats() {
  const rallies = state.stamps.filter((rally) => rally.status === 'published');
  const stops = rallies.flatMap((rally) => rally.stops || []);
  $('#stampRallyCount').textContent = rallies.length;
  $('#stampStopCount').textContent = stops.length;
  $('#stampReadyCount').textContent = rallies.filter(r => r.stops?.length && r.stops.every(exactPokestop)).length;
}

let lastStampCatalog=null;
function renderStamps() {
  const rallies = state.stamps.filter((rally) => rally.status === 'published');
  // Keep the same card DOM and handlers when the player returns to Selos unchanged.
  if(lastStampCatalog===state.stamps && stampList.dataset.stampCardsReady==='true') {
    renderStampStats();
    return;
  }
  lastStampCatalog=state.stamps;
  stampList.innerHTML = '';
  stampList.dataset.stampCardsReady='true';
  if (!rallies.length) {
    stampList.innerHTML = '<p class="empty">Nenhum Stamp Rally disponível.</p>';
    renderStampStats();
    return;
  }
  // Área exclusiva de Singapura, sem duplicar o card no catálogo geral.
  const singaporeId = 'pokexciting-singapore-changi-jewel-five-stamps-2026';
  const singapore = rallies.find((rally) => rally.id === singaporeId);
  let singaporeArea = null;
  if (singapore) {
    singaporeArea = document.createElement('section');
    singaporeArea.className = 'stamp-singapore-area';
    singaporeArea.setAttribute('aria-label', 'Selos de Singapura');
    // No improvised character art. Keep event information and route usable until a verified approved asset is integrated.
    singaporeArea.innerHTML = `<div class="stamp-singapore-art stamp-singapore-editorial" role="group" aria-label="PokéXciting! Singapura, 7 e 8 de novembro, cinco selos em Changi e Jewel" style="min-height:190px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(20px,5vw,38px);background:linear-gradient(125deg,#111d49,#26366b 58%,#123c60);color:#fff;border-radius:20px;border:1px solid rgba(172,220,255,.38)">
      <span style="font-size:.78rem;letter-spacing:.16em;font-weight:800;color:#b6e9ff">SINGAPURA · 7–8 NOV 2026</span>
      <strong style="font-size:clamp(1.8rem,6vw,3rem);line-height:1.15;margin:.7rem 0">PokéXciting!</strong>
      <span style="font-size:1.05rem;font-weight:700;color:#e5f5ff">5 selos em Changi e Jewel</span>
      <span style="margin-top:.8rem;color:#cbdaf4">Pikachu com fantasia azul · Fundo de localização</span>
    </div><div class="stamp-singapore-heading"><span class="eyebrow">DESTAQUE · SINGAPURA</span><h3>5 selos em Changi e Jewel</h3><p>Rota com cinco coordenadas comunitárias. Abra para consultar e copiar todos os pontos.</p></div>`;
    stampList.appendChild(singaporeArea);
  }
  rallies.forEach((rally) => {
    if (rally.collection_type === 'event_guide') {
      // Publisher has not released a stamp count or individual locations; don't invent one.
      const card = document.createElement('article');
      card.className = 'stamp-card stamp-guide-card';
      card.dataset.stampGuide = rally.id;
      card.tabIndex = 0;
      card.setAttribute('role','button');
      card.setAttribute('aria-label','Abrir guia: '+rally.title);
      const head = document.createElement('div');
      head.className = 'stamp-card-top';
      const mark = document.createElement('span');mark.className = 'stamp-icon';mark.textContent = '◎';
      const wrap = document.createElement('div');
      const label = document.createElement('span');label.className = 'eyebrow';label.textContent = rally.route_references?.length ? `GUIA LOCAL · ${rally.route_references.length} PONTOS DO MAPA` : 'GUIA LOCAL · SELOS A DESCOBRIR';
      const title = document.createElement('h3');title.textContent = rally.title;
      wrap.append(label,title);head.append(mark,wrap);
      const description = document.createElement('p');description.textContent = rally.public_summary || rally.summary || '';
      const footer = document.createElement('p');footer.className = 'microcopy';footer.textContent = rally.route_references?.length ? 'Referências da comunidade · Coordenadas copiáveis · Ver roteiro' : 'Poképaradas identificadas no próprio jogo · Sem número de selos divulgado · Ver guia';
      card.append(head,description,footer);
      card.addEventListener('click',()=>openStampRally(rally));
      card.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();openStampRally(rally);}});
      stampList.appendChild(card);
      return;
    }
    const stops = rally.stops || [];
    const exact = stops.filter(exactPokestop).length;
    const card = document.createElement('article');
    card.className = rally.id === singaporeId ? 'stamp-card stamp-singapore-feature' : 'stamp-card';
    card.tabIndex = 0;
    card.innerHTML = `
      <div class="stamp-card-top">
        <span class="stamp-icon">◎</span>
        <div>
          <span class="eyebrow">${rally.stamp_count || stops.length} ${rally.collection_type === 'pokelids' ? 'POKÉLIDS' : 'SELOS'}</span>
          <h3>${rally.title}</h3>
        </div>
      </div>
      <p>${rally.public_summary ?? rally.summary ?? ''}</p>
      <div class="stamp-meta"><strong>${rally.collection_type === 'pokelids' ? stops.filter(validCoordinate).length : rally.collection_type === 'historical_community_reference' ? stops.filter(validCoordinate).length : rally.coordinate_policy === 'venue_references_no_gpx' ? stops.filter(s => s.reference_only_copyable && validCoordinate(s)).length : rally.id === singaporeId ? stops.filter(validCoordinate).length : exact}</strong> ${rally.collection_type === 'pokelids' ? `locais oficiais · ${rally.prefecture_count} prefeituras` : rally.collection_type === 'historical_community_reference' ? 'coordenadas comunitárias' : rally.coordinate_policy === 'venue_references_no_gpx' ? 'lugares de referência (não Poképaradas)' : rally.id === singaporeId ? 'coordenadas comunitárias' : 'coordenadas exatas'}</div>
      <div class="badges">${stops.slice(0, 4).map((stop) => `<span class="badge">${stop.city}</span>`).join('')}</div>`;
    card.addEventListener('click', () => openStampRally(rally));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStampRally(rally); } });
    (rally.id === singaporeId ? singaporeArea : stampList).appendChild(card);
  });
  renderStampStats();
}

function stampCoordinateLabel(stop) {
  if (stop.coordinate_type === 'exact_pokestop' && exactPokestop(stop)) return 'PokéStop exata';
  if (stop.image_kind === 'lid_artwork' && validCoordinate(stop)) return 'Local oficial da PokéLid';
  if (stop.coordinate_type === 'venue_reference' && stop.reference_only_copyable === true && validCoordinate(stop)) return 'Referência do lugar • não é Poképarada';
  if (stop.coordinate_type === 'venue_reference') return 'Local do evento • coordenada ainda não confirmada';
  return 'Coordenada a confirmar';
}

function stampStopHtml(rally, stop) {
  const exact = exactPokestop(stop);
  const value = validCoordinate(stop) ? `${Number(stop.latitude).toFixed(6)}, ${Number(stop.longitude).toFixed(6)}` : '';
  return `
    <article class="stamp-stop ${exact ? 'is-exact' : 'needs-coordinate'}">
      <div class="stamp-stop-head">
        <div>
          <span class="eyebrow">SELO ${stop.stamp_number || ''}</span>
          <h3>${stop.city} · ${stop.country}</h3>
        </div>
      </div>
      <p><strong>${stop.venue || 'Local a confirmar'}</strong></p>
      <p class="microcopy">${formatDateOnly(stop.available_from)} → ${formatDateOnly(stop.available_until)}</p>
      <div class="coordinate-state ${exact ? 'confirmed' : 'pending'}">${stampCoordinateLabel(stop)}</div>
      ${value ? `<div class="coordinates"><code>${value}</code><button class="action-btn copy-stamp-coord" data-value="${value}">Copiar</button></div>` : '<p class="microcopy">Sem latitude/longitude confirmada. GPX bloqueado para evitar ponto falso.</p>'}
      ${exact && stop.gpx_enabled !== false ? `<button class="action-btn gold download-stop-gpx" data-stop-id="${stop.id}">Baixar GPX desta Stop</button>` : ''}
    </article>`;
}

function openStampRally(rally) {
  beginAppDialog();
  const stops = rally.stops || [];
  const exactStops = stops.filter(exactPokestop);
  const fullGpx = exactStops.length === stops.length && stops.length > 0;
  detail.innerHTML = `
    <div class="detail-body stamp-detail">
      <span class="eyebrow">GO STAMP RALLY</span>
      <h2>${rally.title}</h2>
      <p>${rally.public_summary ?? rally.summary ?? ''}</p>
      <div class="info-grid">
        <div class="info-box"><span>GPX confirmado</span><strong>${exactStops.length}/${stops.length} Stops</strong></div>
      </div>
      <div class="action-row">
        ${rally.collection_type === 'historical_community_reference' ? '<button id="copyCommunityRallyAll" class="action-btn gold">Copiar todas as coordenadas</button>' : ''}
        ${fullGpx ? '<button id="downloadRallyGpx" class="action-btn gold">Baixar GPX completo</button>' : ''}
        ${rally.source?.url ? `<a class="action-btn" href="${rally.source.url}" target="_blank" rel="noopener">Fonte oficial</a>` : ''}
      </div>
      ${!fullGpx ? '<p class="microcopy">GPX completo fica bloqueado até todas as PokéStops terem coordenadas exatas confirmadas.</p>' : ''}
      <div class="stamp-stops">${stops.map((stop) => stampStopHtml(rally, stop)).join('')}</div>
      ${(rally.rewards || []).length ? `<h3>Recompensas</h3><ul class="bonus-list">${rally.rewards.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}
      ${(rally.public_notes ?? rally.notes ?? []).length ? `<h3>Observações</h3><ul class="bonus-list">${(rally.public_notes ?? rally.notes ?? []).map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}
    </div>`;

  detail.querySelector('#copyCommunityRallyAll')?.addEventListener('click', async () => {
    const coordinates = stops.filter(validCoordinate).map(stop => Number(stop.latitude).toFixed(6) + ',' + Number(stop.longitude).toFixed(6)).join('\n');
    try {
      await navigator.clipboard.writeText(coordinates);
      showToast('Coordenadas da região copiadas.');
    } catch {
      showToast('Não foi possível copiar as coordenadas.');
    }
  });
  detail.querySelectorAll('.copy-stamp-coord').forEach((button) => {
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(button.dataset.value);
      showToast('Coordenada da Poképarada copiada.');
    });
  });
  detail.querySelectorAll('.download-stop-gpx').forEach((button) => {
    button.addEventListener('click', () => {
      const stop = stops.find((item) => item.id === button.dataset.stopId);
      if (!stop || !exactPokestop(stop)) return;
      downloadText(`${rally.slug}-${stop.city.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.gpx`, gpxDocument(`${rally.title} - ${stop.city}`, [{ ...stop, name: stop.venue || stop.city }]));
      showToast('Rota da Poképarada baixada.');
    });
  });
  detail.querySelector('#downloadRallyGpx')?.addEventListener('click', () => {
    if (!fullGpx) return;
    downloadText(`${rally.slug}.gpx`, gpxDocument(rally.title, exactStops.map((stop) => ({ ...stop, name: `${stop.city} - ${stop.venue}` }))));
    showToast('Rota completa baixada.');
  });
  showAppDialog();
}

function renderMapSummary() {
  const exact = state.stamps.flatMap((rally) => (rally.stops || []).map((stop) => ({ rally, stop }))).filter(({ stop }) => exactPokestop(stop));
  if (!exact.length) {
    mapSummary.innerHTML = '<span class="eyebrow">SEM PONTOS FALSOS</span><h2>Mapa aguardando coordenadas exatas</h2><p>A estrutura está pronta, mas nenhuma local será convertida em PokéStop por aproximação. Quando uma Stop for confirmada, ela aparecerá aqui.</p>';
    return;
  }
  mapSummary.innerHTML = `<span class="eyebrow">COORDENADAS CONFIRMADAS</span><h2>${exact.length} Poképaradas no mapa</h2><div class="map-point-list">${exact.map(({ rally, stop }) => `<div class="coordinates"><div><strong>${stop.city} · ${rally.title}</strong><br><code>${Number(stop.latitude).toFixed(6)}, ${Number(stop.longitude).toFixed(6)}</code></div><button class="action-btn copy-map-coord" data-value="${Number(stop.latitude).toFixed(6)}, ${Number(stop.longitude).toFixed(6)}">Copiar</button></div>`).join('')}</div>`;
  mapSummary.querySelectorAll('.copy-map-coord').forEach((button) => button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(button.dataset.value);
    showToast('Coordenada copiada.');
  }));
}

function nightOutBackgroundHighlight(event) {
  if (event?.location_background?.confirmed !== true) return '';
  if (!['2026-pokemon-night-out-la','2026-pokemon-night-out-london'].includes(event.id)) return '';
  const city = event.id.endsWith('-london') ? 'Londres' : 'Los Angeles';
  return `<section class="spidey-location-reward" data-night-out-city="${city}" aria-label="Fundo de Localização especial confirmado">
    <span class="spidey-location-reward-eyebrow">✦ Fundo de Localização confirmado</span>
    <strong>${city} · Exclusivo do evento</strong>
    <span class="spidey-location-reward-details">Pokémon capturados nas Reides especiais recebem o Fundo de Localização da cidade.</span>
    <span class="spidey-location-reward-meta"><span>★ 1 · Pikachu</span><span>★ 3 · Gengar</span></span>
  </section>`;
}
window.SpideyNightOutHighlight = nightOutBackgroundHighlight;

function renderMaxBattleGuide(event) {
  const guide = event.max_battle_guide;
  if (!guide || !Array.isArray(guide.illustrated_selection) || !guide.illustrated_selection.length) return '';
  const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[char]));
  const items = guide.illustrated_selection.map(name => '<li>' + escapeText(name) + '</li>').join('');
  return '<section class="dynamax-guide" aria-label="Guia dos Pokémon Dinamax">' +
    '<h3>' + escapeText(guide.heading) + '</h3>' +
    '<p>' + escapeText(guide.official_rule) + '</p>' +
    '<p class="dynamax-guide-highlight">' + escapeText(guide.special_background) + '</p>' +
    '<details class="dynamax-roster">' +
      '<summary>Ver ' + guide.illustrated_selection.length + ' aparições da seleção ilustrada</summary>' +
      '<p class="dynamax-guide-source">' + escapeText(guide.selection_label) + '</p>' +
      '<ul class="dynamax-roster-list">' + items + '</ul>' +
    '</details>' +
    '<p class="dynamax-guide-source">' + escapeText(guide.background_reference) + '</p>' +
    '<p class="dynamax-guide-source">' + escapeText(guide.capture_method) + '</p>' +
    '</section>';
}

function newsVerificationSources(event) {
  if (event?.content_type !== 'news' || !Array.isArray(event.verification_sources)) return '';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const links = event.verification_sources.slice(0, 6).map(source => {
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:') return '';
      return '<li><a href="' + safe(url.href) + '" target="_blank" rel="noopener noreferrer">'
        + safe(source.name || 'Fonte complementar') + '</a></li>';
    } catch (_) { return ''; }
  }).filter(Boolean).join('');
  return links ? '<h3>Fontes para conferir</h3><ul class="event-notes">' + links + '</ul>' : '';
}

function renderCommunityReports(event) {
  const reports = event?.community_reports;
  if (!reports || !Array.isArray(reports.groups) || !reports.groups.length) return '';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const groupHtml = reports.groups.map(group => '<section class="spidey-laic-community-group"><h4>' +
    safe(group.title) + '</h4><ul class="bonus-list">' +
    (group.items || []).map(item => '<li>' + safe(item) + '</li>').join('') +
    '</ul></section>').join('');
  return '<section class="spidey-laic-community" aria-label="Informações comunitárias ainda não confirmadas">' +
    '<span class="spidey-laic-community-tag">' + safe(reports.label || 'COMUNIDADE · A CONFIRMAR') + '</span>' +
    '<h3>Pesquisas, encontros e bônus no local</h3>' +
    '<p class="spidey-laic-claimed-window">' + safe(reports.claimed_window) + '</p>' +
    groupHtml +
    '<p class="spidey-laic-community-warning">' + safe(reports.warning) + '</p>' +
    '</section>';
}

function openEvent(event) {
  if (!event) return;
  beginAppDialog();
  const newsOnly = event.content_type === 'news';
  detail.dataset.eventId = event.id;
  const localStart = parseDate(event.schedule?.start_local);
  const localEnd = parseDate(event.schedule?.end_local);
  const brazilStart = parseDate(event.schedule?.start_brazil || event.schedule?.start_local);
  const brazilEnd = parseDate(event.schedule?.end_brazil || event.schedule?.end_local);
  const localZone = event.schedule?.local_timezone || 'UTC';
  const dateOnly = window.SpideyDateOnly?.valid(event) === true;
  const brazilZone = event.schedule?.brazil_timezone || 'America/Sao_Paulo';
  const bonuses = event.bonuses || [];
  const pokemon = event.pokemon || [];
  const isNationalTrust=event.id==='2026-national-trust-27-sites';
  // O conteúdo procurado deve ser o PRIMEIRO elemento do detalhe,
  // antes do pôster vertical: no Samsung a arte inteira ocupava mais
  // de uma tela, dando a falsa impressão de que as coordenadas sumiram.
  const embeddedTrustLocations=(event.locations||[]).filter(loc=>loc.coordinate_type==='community_site_reference'&&validCoordinate(loc));
  const trustRows=embeddedTrustLocations.map((p,i)=>{
    const coord=String(p.coordinate_text||'');
    return '<li class="nt-event-simple-row"><span class="nt-place-number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><strong>'+xmlSafe(p.label.split(' • ')[0])+'</strong><code>'+coord+'</code></div><button type="button" class="action-btn copy-coord" data-value="'+coord+'">Copiar</button></li>';
  }).join('');
  const trustCoordinatesMarkup='<section id="nationalTrustEventCoords" class="nt-event-coordinates nt-event-coordinates-first" aria-label="27 coordenadas National Trust">'+
    '<div class="nt-event-topline"><span>🇬🇧 NATIONAL TRUST</span><strong>27 LOCAIS</strong></div>'+
    '<h2>Coordenadas para copiar</h2>'+
    '<div class="nt-bulk-actions"><button type="button" id="ntEventCopyAll" class="action-btn nt-copy-all">Copiar todas as 27</button>'+
    '<p class="nt-copy-hint">Uma coordenada por linha, pronta para colar no Data Hub.</p>'+
    '<p id="ntEventCopyStatus" class="nt-copy-status" role="status"></p>'+
    '<details class="nt-manual-copy"><summary>Ver a lista em texto</summary><textarea id="ntEventAllText" rows="6" readonly aria-label="As 27 coordenadas prontas para copiar"></textarea></details></div>'+
    (embeddedTrustLocations.length===27
      ? '<ol class="nt-event-simple-list">'+trustRows+'</ol>'
      : '<p data-nt-event-status role="status">Abrindo a lista de coordenadas…</p><div data-nt-event-list class="nt-event-list"></div>')+'</section>';
  detail.innerHTML = `
    ${isNationalTrust ? trustCoordinatesMarkup : ''}
    ${newsOnly ? '' : (eventArtVisible(event) ? (event.id === "2026-11-20-laic-2027-sao-paulo" ? `<section class="spidey-laic-hero" aria-label="LAIC 2027 São Paulo: arte promocional oficial em composição Spidey"><img class="spidey-laic-hero-image" src="${eventImage(event)}" alt="${event.art?.alt || event.title}" loading="eager" decoding="async" onerror="this.hidden=true"><div class="spidey-laic-hero-overlay"><span class="spidey-laic-hero-brand"><img src="assets/branding/20261019/spidey-icon-cosmic-192.png" alt="" width="42" height="42"><span>SPIDEY · POKÉMON GO</span></span><span class="spidey-laic-hero-kicker">CAMPEONATO INTERNACIONAL</span><strong>LAIC <em>2027</em></strong><span class="spidey-laic-hero-city">SÃO PAULO · BRASIL</span><span class="spidey-laic-hero-date">20—22 NOV · DISTRITO ANHEMBI</span></div><span class="spidey-laic-official-credit">Imagem promocional: Pokémon Championships</span></section>` : `<img class="detail-hero" src="${eventImage(event)}" alt="${event.art?.alt || event.title}" onerror="this.onerror=null;this.src=this.dataset.fallback" data-fallback="${generatedEventArtUrl(event)}">`) : verifiedDateVisual(event))}
    <div class="detail-body">
      <span class="eyebrow">${event.source?.name || 'SPIDEY'}</span>
      <h2>${event.public_title || event.title}</h2><p>${isNationalTrust ? '27 localidades do National Trust, com referências para copiar disponíveis no início desta tela. A parceria segue até 31/12/2026.' : (event.public_summary || event.summary || '')}</p>
      ${nightOutBackgroundHighlight(event)}
      ${newsOnly ? '' : `<div class="info-grid">
        ${dateOnly ? `<div class="info-box"><span>Período no local</span><strong>${window.SpideyDateOnly.label(event)}</strong></div><div class="info-box"><span>Horário diário</span><strong>Não divulgado</strong></div>` : `<div class="info-box"><span>Horário local</span><strong>${localStart && localEnd ? `${formatDateTime(localStart, localZone)} → ${formatDateTime(localEnd, localZone)}` : 'A confirmar'}</strong></div><div class="info-box"><span>Brasil</span><strong>${brazilStart && brazilEnd ? `${formatDateTime(brazilStart, brazilZone)} → ${formatDateTime(brazilEnd, brazilZone)}` : 'A confirmar'}</strong></div>`}
      </div>
      ${isNationalTrust ? '<p class="microcopy">Os 27 locais estão listados no início deste evento, com botões para copiar cada coordenada de referência.</p>' :
        `<h3>Coordenadas</h3>${window.SpideyFlyCore?.eligible(event)
          ? '<p class="microcopy">Evento mundial: horários e coordenadas de referência aparecem no FLY, por cidade e em Brasília. As referências urbanas não são Ginásios confirmados.</p>'
          : locationRows(event)}`}
      ${event.companion_art?.url ? `<div class="spidey-companion-art">
        <h3>${event.companion_art.title || 'Coordenadas ilustradas'}</h3>
        <a href="${event.companion_art.url}?v=${String(event.companion_art.web_sha256 || '').slice(0,12)}" target="_blank" rel="noopener" aria-label="Abrir arte completa de coordenadas">
          <img loading="lazy" class="spidey-companion-preview" src="${event.companion_art.url}?v=${String(event.companion_art.web_sha256 || '').slice(0,12)}" alt="${event.companion_art.alt || 'Mapa de referência'}">
        </a>
        <a class="action-btn gold" download href="${event.companion_art.url}?v=${String(event.companion_art.web_sha256 || '').slice(0,12)}">Baixar arte de coordenadas</a>
        <p><small>Referências de locais, não coordenadas de Ginásios ou pontos exclusivos garantidos.</small></p>
      </div>` : ''}`}
      <div class="action-row">
        ${window.SpideyFlyCore?.eligible(event) ? '<button class="action-btn gold" id="openEventFly" type="button">🌍 Ver rota mundial no FLY • horários e coordenadas</button>' : ''}
        ${['2026-10-24-spidey-full-day-guide','2026-11-21-community-day-preview'].includes(event.id) && event.art?.url ? `<a class="action-btn gold" download href="${eventImage(event)}">Baixar pôster Premium</a>` : ''}
        ${event.gpx?.enabled !== false && (event.locations || []).length ? '<button id="downloadGpx" class="action-btn gold">Baixar GPX</button>' : ''}
        ${event.source?.url ? `<a class="action-btn" href="${event.source.url}" target="_blank" rel="noopener">${event.source.confidence === 'official' ? 'Anúncio oficial' : 'Ver fonte'}</a>` : ''}
      </div>
      ${renderCommunityReports(event)}
       ${pokemon.length ? `<h3>Pokémon em destaque</h3><ul class="bonus-list">${pokemon.map((item) => `<li>${item.name}${item.note ? ` — ${item.note}` : ''}</li>`).join('')}</ul>` : ''}
      ${renderMaxBattleGuide(event)}
      ${bonuses.length ? `<h3>Bônus e informações</h3><ul class="bonus-list">${bonuses.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}
      ${newsOnly && Array.isArray(event.news?.details) && event.news.details.length ? `<h3>Detalhes confirmados</h3><ul class="bonus-list news-public-details">${event.news.details.map((item) => `<li>${xmlSafe(item)}</li>`).join('')}</ul>` : ''}
      ${newsOnly && Array.isArray(event.news?.community_details) && event.news.community_details.length ? `<h3>Pesquisas observadas pela comunidade</h3><p class="microcopy">Informações comunitárias verificadas em guias atuais; não fazem parte do anúncio oficial.</p><ul class="bonus-list news-community-details">${event.news.community_details.map((item) => `<li>${xmlSafe(item)}</li>`).join('')}</ul>` : ''}
      ${newsVerificationSources(event)}
    </div>`;
  if(event.id==='2026-national-trust-27-sites' && embeddedTrustLocations.length!==27){
    window.SpideyNationalTrustCore?.renderEventCoordinates?.(
      detail.querySelector('#nationalTrustEventCoords'),
      ()=>detail.dataset.eventId===event.id
    );
  }
  if(isNationalTrust){
    const copyAll=detail.querySelector('#ntEventCopyAll');
    const manual=detail.querySelector('.nt-manual-copy');
    const box=detail.querySelector('#ntEventAllText');
    const feedback=detail.querySelector('#ntEventCopyStatus');
    const fullList=embeddedTrustLocations.length===27
      ? embeddedTrustLocations.map(p=>String(p.coordinate_text)).join('\n')
      : (window.SpideyNationalTrustCore?.allCoordinatesText?.()||'');
    if(box)box.value=fullList;
    copyAll?.addEventListener('click',async()=>{
      const payload=fullList;
      if(!payload){
        feedback.textContent='Não consegui abrir a lista. Acesse Trust · 27.';
        return;
      }
      box.value=payload;
      feedback.textContent='';
      try{
        if(!navigator.clipboard?.writeText)throw Error('Clipboard indisponível');
        await navigator.clipboard.writeText(payload);
        feedback.textContent='Pronto! 27 coordenadas copiadas. Agora é só colar no Data Hub.';
        showToast('27 coordenadas copiadas!');
      }catch{
        manual.open=true;box.focus();box.select();
        feedback.textContent='Não consegui copiar sozinho. Selecione a lista abaixo para copiar.';
      }
    });
  }
  detail.querySelectorAll('.copy-coord').forEach((button) => button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(button.dataset.value);
    showToast('Coordenadas copiadas.');
  }));
  detail.querySelector('#openEventFly')?.addEventListener('click', () => window.SpideyFly?.open(event.id));
  detail.querySelector('#downloadGpx')?.addEventListener('click', () => downloadGpx(event));
  showAppDialog();
  if(isNationalTrust){
    dialog.scrollTop=0;
    detail.scrollTop=0;
  }
}

// Safe public lookup for event deep-links. Never expose an unpublished or expired event.
window.SpideyFindShareEvent = (id) => state.events.find(event => event.id === id && event.status === 'published') || null;
window.SpideyOpenSharedEvent = (id) => {
  const event = window.SpideyFindShareEvent(id);
  if (!event) return false;
  openEvent(event);
  return true;
};

function setView(viewId) {
  const previousView=document.querySelector('.app-view:not([hidden])')?.id;
  if (!document.getElementById(viewId) || document.getElementById(viewId)?.classList.contains('app-view') === false) viewId='calendarView';
  window.SpideyNavigation?.trackView(viewId);
  document.querySelectorAll('.app-view').forEach((view) => { view.hidden = view.id !== viewId; });
  document.querySelectorAll('.app-tab').forEach((tab) => {
    const active = tab.dataset.view === viewId;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  });
  if (viewId === 'weeklyView' && typeof renderWeeklyView === 'function') renderWeeklyView();
  if (viewId === 'stampsView') renderStamps();
  if (viewId === 'pvpView') window.SpideyPvp?.load(true);
  if (viewId === 'rocketGuideView') window.SpideyRocket?.load();
  if (viewId === 'mapView') {
    if (typeof renderMapV2 === 'function') renderMapV2();
    else renderMapSummary();
  }
  if(previousView!==viewId) window.dispatchEvent(new CustomEvent('spideyviewchange',{detail:{from:previousView,to:viewId}}));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

let contentLoading = null;
let catalogFingerprint = '';
let lastContentCheck = 0;
function beginAppDialog() { window.SpideyNavigation?.beginDialog(); }
function showAppDialog() {
  if (window.SpideyNavigation) window.SpideyNavigation.openDialog();
  else if (!dialog.open) dialog.showModal();
}
async function loadContent({ refresh = false } = {}) {
  if (contentLoading) return contentLoading;
  contentLoading = (async () => {
    try {
      const [eventsResult, stampsResult] = await Promise.allSettled([
        window.SpideyCatalog.load('events'), window.SpideyCatalog.load('stamps'),
      ]);
      if (stampsResult.status === 'fulfilled') {
        state.stamps = stampsResult.value.rallies.filter(rally => rally.status === 'published');
        lastStampCatalog = null;
        renderStamps();
      }
      if (eventsResult.status !== 'fulfilled') {
        if (stampsResult.status === 'fulfilled') return;
        throw eventsResult.reason;
      }
      const eventsData = eventsResult.value;
      const stampsData = stampsResult.status === 'fulfilled' ? stampsResult.value : {rallies:state.stamps};
      const events = eventsData.events.filter(event => eventVisibleInPublicAgenda(event));
      // FLY uses the entire verified global catalog: a worldwide raid continues after it ends in Brazil.
      const flyEvents = eventsData.events.filter(event => window.SpideyFlyCore?.eligible(event));
      const stamps = stampsData.rallies.filter(rally => rally.status === 'published');
      const fingerprint = JSON.stringify([events.map(e => [e.id,e.updated_at,e.status]), flyEvents.map(e => [e.id,e.updated_at,e.status]), stamps.map(s => [s.id,s.status])]);
      lastContentCheck = Date.now();
      const status = document.getElementById('calendarUpdateStatus');
      if (status) status.textContent = 'Novidades no mesmo link. A agenda é atualizada automaticamente.';
      window.dispatchEvent(new Event('spideycatalogchecked'));
      if (fingerprint === catalogFingerprint) return;
      catalogFingerprint = fingerprint;
      state.events = events; state.flyEvents = flyEvents; state.stamps = stamps;
      renderCalendar(); renderEvents(); renderStamps();
      if (typeof renderWeeklyView === 'function') renderWeeklyView();
      if (typeof renderMapV2 === 'function') renderMapV2(); else renderMapSummary();
      window.dispatchEvent(new Event('spideycontentready'));
      if (refresh) window.dispatchEvent(new Event('spideycatalogupdated'));
    } catch (error) {
      console.error('Spidey agenda indisponível');
      const status = document.getElementById('calendarUpdateStatus');
      if (status) status.textContent = state.events.length ? 'Mostrando a última agenda salva. Tentaremos atualizar quando houver conexão.' : 'Não foi possível atualizar a agenda. Tente novamente quando estiver online.';
      if (!state.events.length) {
        eventList.innerHTML = '<p class="empty">Não foi possível carregar os eventos.</p>';
        if (stampList) {
          stampList.innerHTML = '<p class="empty">Não foi possível carregar os selos.</p>';
          stampList.removeAttribute('data-stamp-cards-ready');
        }
      }
    }
  })().finally(() => { window.dispatchEvent(new Event('spideycontentsettled')); contentLoading = null; });
  return contentLoading;
}
function pruneExpiredPublicEvents() {
  if (!state.events.length) return 0;
  const now = new Date();
  const remaining = state.events.filter(event => eventVisibleInPublicAgenda(event, now));
  const removed = state.events.length - remaining.length;
  if (!removed) return 0;
  state.events = remaining;
  renderCalendar();
  renderEvents();
  if (typeof renderWeeklyView === 'function') renderWeeklyView();
  if (typeof renderMapV2 === 'function') renderMapV2(); else renderMapSummary();
  window.dispatchEvent(new Event('spideycontentready'));
  return removed;
}
function refreshContent() {
  // Remove finished events even on an offline Samsung with a cached catalog.
  pruneExpiredPublicEvents();
  if (Date.now() - lastContentCheck >= 60000) loadContent({ refresh: true });
}
setInterval(() => {
  if (document.visibilityState === 'visible') pruneExpiredPublicEvents();
}, 60 * 1000);
setInterval(() => { if (document.visibilityState === 'visible') refreshContent(); }, 15 * 60000);
window.addEventListener('online', refreshContent);
window.addEventListener('focus', refreshContent);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshContent(); });

async function enableNotifications() {
  if (window.SpideyPush?.subscribeRemotePush) return window.SpideyPush.subscribeRemotePush();
  $('#notificationStatus').textContent = 'Notificações indisponíveis no momento.';
}

$('#prevMonth').addEventListener('click', () => {
  const current=calendarToday();
  if (state.month.getFullYear()<current.getFullYear()||(state.month.getFullYear()===current.getFullYear()&&state.month.getMonth()<=current.getMonth()))return;
  state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCalendar();
});
$('#nextMonth').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCalendar(); });
$('#todayButton').addEventListener('click', () => {
  const now = calendarToday();
  state.month = new Date(now.getFullYear(), now.getMonth(), 1);
  renderCalendar();
  renderEvents(state.events.filter((event) => overlapsDay(event, now)));
  document.querySelector('.event-list').scrollIntoView({ behavior: 'smooth' });
});
$('#notificationButton').addEventListener('click', enableNotifications);
$('#closeDialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
document.querySelectorAll('.app-tab').forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));

function installedAsApp() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
function showInstallGuide() {
  beginAppDialog();
  detail.innerHTML = `<div class="detail-body"><span class="eyebrow">SPIDEY NO SEU CELULAR</span><h2>Instalar o Spidey</h2><p>Use o ícone na tela inicial para abrir o app.</p><h3>Android · Chrome</h3><ol class="bonus-list"><li>Abra este site no Chrome, fora do navegador interno do WhatsApp ou ChatGPT.</li><li>Toque no menu de três pontos (⋮).</li><li>Escolha <strong>Instalar e criar atalho</strong> e depois <strong>Instalar</strong>.</li><li>Confirme e abra o Spidey pelo novo ícone.</li></ol><p>Dependendo da versão do navegador, a opção pode se chamar “Instalar app” ou “Adicionar à tela inicial”.</p><h3>iPhone · Safari</h3><p>Abra o site no Safari. Toque em Compartilhar e em Adicionar à Tela de Início.</p><p class="microcopy">Para receber avisos, toque em Ativar alertas e permita as notificações. No iPhone, abra o Spidey pelo ícone instalado. </p></div>`;
  showAppDialog();
}
const installButton = $('#installButton');
installButton.hidden = installedAsApp();
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  state.deferredInstall = event;
  installButton.hidden = installedAsApp();
});
installButton.addEventListener('click', async () => {
  if (!state.deferredInstall) { showInstallGuide(); return; }
  const prompt = state.deferredInstall;
  state.deferredInstall = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    installButton.hidden = choice.outcome === 'accepted' || installedAsApp();
  } catch (_) { showInstallGuide(); }
});
window.addEventListener('appinstalled', () => {
  state.deferredInstall = null;
  installButton.hidden = true;
});

if ('serviceWorker' in navigator) window.addEventListener('load', async () => { try { const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await reg.update(); } catch (error) { console.error(error); } });
// A grade de 42 dias não depende da internet: mostrar imediatamente, inclusive offline.
renderCalendar();
loadContent();

$('#privacyButton')?.addEventListener('click', () => setView('privacyView'));
