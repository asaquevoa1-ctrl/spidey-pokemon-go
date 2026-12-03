'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const qa=fs.readFileSync('scripts/qa_cosmic_samsung_browser.mjs','utf8');

test('QA Samsung preserva o histórico sem exigir evento encerrado na interface',()=>{
  assert.match(qa,/SPIDEY_WORLD_EVENTS\?\.some\(e=>e\.id==='2026-pokemon-night-out-london'\)/);
  assert.match(qa,/Evento encerrado de Londres reapareceu nas superfícies atuais/);
  assert.match(qa,/assert\.equal\(await londonCards\.count\(\),0/);
  assert.doesNotMatch(qa,/londonCards\.first\(\)\.waitFor\(\{state:'attached'/);
  assert.doesNotMatch(qa,/SpideyWorld\.openLocalEvent\(id\),londonId/);
});
