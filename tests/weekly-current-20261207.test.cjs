'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const weekly = JSON.parse(fs.readFileSync('spidey-app/data/weekly.json', 'utf8'));
const current = JSON.parse(fs.readFileSync('weekly/current.json', 'utf8'));
const archive = JSON.parse(fs.readFileSync('weekly/archive/2026-12-07.json', 'utf8'));

const itemIds = payload => new Set([
  ...payload.days.flatMap(day => day.items),
  ...Object.values(payload.sections).flat(),
].map(item => item.id));

test('current weekly package covers 7–13 December and all published copies match', () => {
  assert.equal(weekly.week_start, '2026-12-07');
  assert.equal(weekly.week_end, '2026-12-13');
  assert.deepEqual(weekly, current);
  assert.deepEqual(weekly, archive);
  assert.deepEqual(weekly.days.map(day => day.date), [
    '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10',
    '2026-12-11', '2026-12-12', '2026-12-13',
  ]);
});

test('current weekly package keeps confirmed highlights without reviving ended windows', () => {
  const ids = itemIds(weekly);
  assert.equal(ids.has('2026-12-12-community-day-extended-bonuses'), false,
    'the extended Community Day window leaves current surfaces after 21:00 in São Paulo');
  assert.equal(ids.has('2026-12-13-community-day-sunday'), false,
    'the main Sunday window leaves current surfaces after 17:00 in São Paulo');
  assert.equal(ids.has('2026-11-30-clefable-global-rewards'), false,
    'the earned Clefable bonuses leave current surfaces after 17:00 in São Paulo');

  assert.equal(ids.has('2026-12-12-community-day-save-date'), false,
    'the completed save-date placeholder stays superseded by the confirmed event windows');

  for (const id of [
    '2026-11-30-max-monday-duraludon',
    '2026-12-01-spotlight-pikachu-cap',
    '2026-12-02-raid-hour-regidrago',
    '2026-12-07-max-monday-deino',
    '2026-12-09-raid-hour-champions',
    '2026-12-10-spotlight-starly',
  ]) assert.equal(ids.has(id), false, id);
});
