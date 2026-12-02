const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const localEvents = JSON.parse(fs.readFileSync('spidey-app/data/local-events.json', 'utf8')).events;
const queue = JSON.parse(fs.readFileSync(
  'queue/pending/2026-11-30/celebrate-pikachu-s-indonesia-journey-with-pikachu-wearing-a-batik-shi-49461a0c2a64.json',
  'utf8',
));
const app = fs.readFileSync('spidey-app/app.js', 'utf8');
const dateOnly = fs.readFileSync('spidey-app/date-only.js', 'utf8');
const context = { window: {}, Date, Number, Boolean, Intl };
vm.createContext(context);
vm.runInContext(dateOnly, context);
context.getBrazilRange = event => ({
  start: new Date(event.schedule?.start_brazil || event.schedule?.start_local),
  end: new Date(event.schedule?.end_brazil || event.schedule?.end_local),
});
const visibilitySource = app.slice(
  app.indexOf('function eventVisibleInPublicAgenda'),
  app.indexOf('function isEventActive'),
);
vm.runInContext(visibilitySource, context);

const officialUrl = 'https://pokemongo.com/news/pikachus-indonesia-journey-2026';
const story = events.find(event => event.id === 'official-news-pikachus-indonesia-journey-2026');
const research = events.find(event => event.id === '2026-12-10-pikachu-indonesia-journey-timed-research');
const daily = events.filter(event => /^2026-12-(?:1[0-9]|20)-pikachu-indonesia-journey$/.test(event.id));
const local = localEvents.find(event => event.id === '2026-12-pikachu-indonesia-journey-central-park');

test('one canonical story records the complete official review and the community conflict', () => {
  assert.ok(story);
  assert.equal(events.filter(event => event.id === story.id).length, 1);
  assert.equal(story.source.url, officialUrl);
  assert.equal(story.source.confidence, 'official');
  assert.deepEqual(story.audit.official_languages_checked, ['en', 'id']);
  assert.equal(story.audit.official_pt_br_version_found, false);
  assert.equal(story.audit.editorial_detail_pending, false);
  assert.equal(story.audit.full_article_reviewed, true);
  assert.equal(story.audit.community_conflict_preserved, true);
  assert.equal(story.presentation.requires_art, false);
  assert.equal(story.presentation.no_unverified_poster, true);
  assert.equal(story.related_event_ids.length, 12);
  assert.match(story.notes.join(' '), /Pikachu de camisa batik, Arcanine, Exeggutor e Gyarados/);
  assert.match(story.notes.join(' '), /GO Hub divergiu ao listar Caterpie e Charizard/);
  assert.match(story.notes.join(' '), /Tarefas e quantidades individuais não foram divulgadas/);
});

test('eleven distinct daily gameplay windows remain separate in WIB and Brasília', () => {
  assert.equal(daily.length, 11);
  daily.sort((a, b) => a.schedule.start_local.localeCompare(b.schedule.start_local));
  daily.forEach((event, index) => {
    const day = String(index + 10).padStart(2, '0');
    assert.equal(event.schedule.local_timezone, 'Asia/Jakarta');
    assert.equal(event.schedule.start_local, `2026-12-${day}T10:00:00+07:00`);
    assert.equal(event.schedule.end_local, `2026-12-${day}T20:00:00+07:00`);
    assert.equal(event.schedule.start_brazil, `2026-12-${day}T00:00:00-03:00`);
    assert.equal(event.schedule.end_brazil, `2026-12-${day}T10:00:00-03:00`);
    assert.equal(event.presentation.requires_art, false);
    assert.equal(event.gpx.enabled, false);
    assert.equal(event.notifications.enabled, false);
    if (index > 0) {
      assert.ok(
        Date.parse(daily[index - 1].schedule.end_local) < Date.parse(event.schedule.start_local),
        'daily windows must not be merged across the overnight gap',
      );
    }
  });
});

test('the final daily window disappears exactly at its official end boundary', () => {
  const last = daily.find(event => event.id === '2026-12-20-pikachu-indonesia-journey');
  assert.equal(context.eventVisibleInPublicAgenda(last, new Date('2026-12-20T09:59:59-03:00')), true);
  assert.equal(context.eventVisibleInPublicAgenda(last, new Date('2026-12-20T10:00:00-03:00')), false);
  assert.equal(last.schedule.end_local, '2026-12-20T20:00:00+07:00');
  assert.match(last.notes.join(' '), /exposição física.*não prolonga os bônus/);
});

test('timed research keeps its separate continuous window without invented tasks', () => {
  assert.ok(research);
  assert.equal(research.schedule.start_local, '2026-12-10T10:00:00+07:00');
  assert.equal(research.schedule.end_local, '2027-01-03T23:59:00+07:00');
  assert.equal(research.schedule.start_brazil, '2026-12-10T00:00:00-03:00');
  assert.equal(research.schedule.end_brazil, '2027-01-03T13:59:00-03:00');
  assert.match(research.notes.join(' '), /nenhuma foi adicionada/);
  assert.equal(research.tasks, undefined);
});

test('local surface and collector record are linked without invented map data', () => {
  assert.ok(local);
  assert.equal(local.schedule.recurrence, 'daily');
  assert.equal(local.schedule.start_date, '2026-12-10');
  assert.equal(local.schedule.end_date, '2026-12-20');
  assert.equal(local.locations[0].latitude, undefined);
  assert.equal(local.locations[0].longitude, undefined);
  assert.equal(local.locations[0].exact_pokestop_verified, false);
  assert.equal(local.gpx.enabled, false);
  assert.match(local.bonuses.join(' '), /Arcanine, Exeggutor e Gyarados/);
  assert.equal(queue.status, 'integrado');
  assert.equal(queue.related_event_id, story.id);
  assert.equal(queue.editorial_detail_pending, false);
  assert.equal(queue.publication_visual, 'fallback_autorizado_sem_substituir_arte_aprovada');
});
