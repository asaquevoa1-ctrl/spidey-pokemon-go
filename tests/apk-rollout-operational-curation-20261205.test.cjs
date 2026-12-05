'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const pendingPath = 'queue/pending/2026-12-05/apk-pokemon-go-a1cf7bde5de8.json';
const pending = JSON.parse(fs.readFileSync(pendingPath, 'utf8'));
const curated = JSON.parse(fs.readFileSync(pending.curated_path, 'utf8'));
const events = JSON.parse(fs.readFileSync('spidey-app/data/events.json', 'utf8')).events;
const weekly = JSON.parse(fs.readFileSync('spidey-app/data/weekly.json', 'utf8'));

test('December 4 APK rollout is completed as operational audit only', () => {
  assert.equal(pending._source_id, 'pokeminers-1578522036626788426');
  assert.equal(pending.status, 'curated_operational_no_public_story');
  assert.equal(pending.etapa_editorial, 'completed');
  assert.equal(pending.editorial_detail_pending, false);
  assert.equal(pending.version_confirmed, false);
  assert.equal(pending.gameplay_change_confirmed, false);
  assert.equal(pending.arte_obrigatoria, false);
  assert.equal(curated.status, 'no_public_story');
  assert.equal(curated.art_required_for_publication, false);
  assert.equal(curated.verification_sources[0].observed_update_date_pt_br, '2026-11-18');
  assert.equal(curated.verification_sources[1].latest_version_observed, '0.439.0');
});

test('operational APK signal does not create public content or dated surfaces', () => {
  assert.ok(!JSON.stringify(events).includes(pending._source_id));
  assert.ok(!JSON.stringify(weekly).includes(pending._source_id));
  assert.equal(pending.public_story_created, false);
  assert.equal(pending.calendar_event_created, false);
  assert.equal(pending.notification_created, false);
  assert.deepEqual(curated.related_event_ids, []);
  assert.deepEqual(curated.coordenadas, []);
});
