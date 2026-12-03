// Eval runner for X30. Cases are written by the TEAM (answers locked before running) in tests/x30_cases.json:
// [{ "id":"S01", "kind":"scam|real|prebunk", "text":"...", "expect_flag": true }]
// expect_flag = true  -> at least one CONTRADICTED/RED_FLAG row expected (scam, prebunk)
// expect_flag = false -> no CONTRADICTED/RED_FLAG row expected (real bank call script)
// Usage: node tests/run_eval.js [ai|rules]   (default ai; ai mode also pre-warms cache/x30.json)
// Respects the hackathon limit: max 1 Bedrock request per second.
const fs = require('fs');
const path = require('path');
for (const l of (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
}
const { redact } = require('../lib/redact');
const fallback = require('../lib/fallback');
const bedrock = require('../lib/bedrock');
const cache = require('../lib/cache');
const { judge } = require('../lib/lookup');
const { reset, db } = require('../lib/db');
const { guardAI } = require('../server'); // server.js does not listen when required

const mode = process.argv[2] || 'ai';
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'x30_cases.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  reset(); // no active bank call, nothing bound beyond seed data
  const results = [];
  const lat = [];
  let schemaFirstTry = 0;
  let aiCalls = 0;
  for (const c of cases) {
    const red = redact(c.text);
    let ex;
    let source = 'rules';
    if (mode === 'ai') {
      const t = Date.now();
      try {
        const r = await bedrock.extract(red.text);
        ex = guardAI(r.result, red.text); source = 'ai'; aiCalls++; // same pipeline as the app
        if (r.attempts === 1) schemaFirstTry++;
        lat.push(r.ms);
        cache.set('x30', red.text, r.result);
      } catch (e) {
        ex = fallback.extract(red.text); source = `rules(ai error: ${e.message.slice(0, 60)})`;
      }
      const wait = 1100 - (Date.now() - t);
      if (wait > 0) await sleep(wait);
    } else {
      ex = fallback.extract(red.text);
    }
    // Real bank calls go out through CTI, so a live CTI call exists for "real" cases.
    reset();
    if (c.kind === 'real') {
      db.active_calls.push({ call_id: 'EVAL', customer_id: 'C001', staff_id: 'S017', purpose: 'eval', spoken_code: '00', started_at: new Date().toISOString(), ended_at: null, channel: 'CTI' });
    }
    const rows = judge('C001', ex);
    const flagged = rows.some((r) => r.verdict === 'CONTRADICTED' || r.verdict === 'RED_FLAG');
    results.push({ id: c.id, kind: c.kind, expect: c.expect_flag, flagged, pass: flagged === c.expect_flag, source, types: rows.map((r) => r.type).join(',') });
    process.stdout.write(flagged === c.expect_flag ? '.' : 'x');
  }
  const by = (k) => results.filter((r) => r.kind === k);
  const pct = (arr, q) => (arr.length ? arr.slice().sort((a, b) => a - b)[Math.min(arr.length - 1, Math.floor(q * arr.length))] : null);
  const scam = by('scam'), real = by('real'), pre = by('prebunk');
  const lines = [
    `# X30 eval — mode: ${mode} — ${new Date().toISOString()}`,
    '',
    `Cases written by the team (${cases.length}). Not tested on real 165 data.`,
    '',
    `| metric | result |`, `|---|---|`,
    `| scam scripts flagged | ${scam.filter((r) => r.flagged).length}/${scam.length} |`,
    `| real bank scripts wrongly flagged | ${real.filter((r) => r.flagged).length}/${real.length} |`,
    `| pre-bunk scripts flagged | ${pre.filter((r) => r.flagged).length}/${pre.length} |`,
    ...(mode === 'ai' ? [`| JSON valid on first try | ${schemaFirstTry}/${aiCalls} |`, `| latency p50 / p95 (ms) | ${pct(lat, 0.5)} / ${pct(lat, 0.95)} |`] : []),
    '', '| id | kind | expect | flagged | pass | source | types |', '|---|---|---|---|---|---|---|',
    ...results.map((r) => `| ${r.id} | ${r.kind} | ${r.expect} | ${r.flagged} | ${r.pass ? '✓' : '✗'} | ${r.source} | ${r.types} |`),
  ];
  const out = path.join(__dirname, `eval_result_${mode}.md`);
  fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
  console.log(`\n${lines.slice(4, 12).join('\n')}\nSaved ${out}`);
})();
