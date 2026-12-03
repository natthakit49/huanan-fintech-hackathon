// 華南說真話 demo server. All data is mock / 所有資料皆為模擬.
const fs = require('fs');
const path = require('path');

// Minimal .env loader (existing env vars win). .env is gitignored.
(function loadEnv() {
  const f = path.join(__dirname, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
})();

const express = require('express');
const store = require('./lib/db');
const { db, now, customer, staff, activeCall, deviceState, activeHold } = store;
const { BUTTONS, ACTION_CODES, buttonsFor } = require('./lib/enums');
const { redact } = require('./lib/redact');
const fallback = require('./lib/fallback');
const bedrock = require('./lib/bedrock');
const cache = require('./lib/cache');
const { judge, pickLang } = require('./lib/lookup');
const PURPOSE_EN = { '信用卡到期換卡': 'Replacing your expiring credit card' };
const otp = require('./lib/otpTemplates');
const risk = require('./lib/risk');

const PORT = Number(process.env.PORT || 3000);
const DEMO_MODE = () => process.env.DEMO_MODE || 'live'; // live | cache | offline
const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const needCustomer = (req, res) => {
  const id = req.body?.customer_id || req.query.customer_id;
  if (!customer(id)) { bad(res, 'unknown customer_id', 404); return null; }
  return id;
};

// ---------- staff console: calls ----------
app.post('/api/calls/start', (req, res) => {
  const cid = needCustomer(req, res); if (!cid) return;
  const s = staff(req.body.staff_id || 'S017');
  if (!s) return bad(res, 'unknown staff_id', 404);
  // end any previous live call for this customer
  for (const c of db.active_calls) if (c.customer_id === cid && !c.ended_at) c.ended_at = now();
  const call = {
    call_id: `K-${String(db.active_calls.length + 1).padStart(4, '0')}`,
    customer_id: cid,
    staff_id: s.staff_id,
    purpose: req.body.purpose || '信用卡到期換卡',
    spoken_code: String(Math.floor(10 + Math.random() * 90)),
    push_sent_at: now(),
    started_at: now(),
    ended_at: null,
    channel: req.body.channel === 'VENDOR_SCHEDULED' ? 'VENDOR_SCHEDULED' : 'CTI',
  };
  db.active_calls.push(call);
  res.json(call);
});

app.post('/api/calls/:id/end', (req, res) => {
  const call = db.active_calls.find((c) => c.call_id === req.params.id);
  if (!call) return bad(res, 'unknown call_id', 404);
  call.ended_at = call.ended_at || now();
  res.json(call);
});

app.get('/api/calls', (req, res) => res.json(db.active_calls));

// ---------- simulated phone call state (通話中 switch) ----------
app.post('/api/device/call-state', (req, res) => {
  const cid = needCustomer(req, res); if (!cid) return;
  const d = deviceState(cid);
  d.in_call = Boolean(req.body.in_call);
  d.updated_at = now();
  res.json(d);
});

// ---------- app polling ----------
// GREEN only when the bank pushed first (live CTI call). RED = in call, no bank call. GRAY = vendor/unverifiable.
app.get('/api/app/state', (req, res) => {
  const cid = needCustomer(req, res); if (!cid) return;
  const d = deviceState(cid);
  const cti = activeCall(cid, 'CTI');
  const vendor = activeCall(cid, 'VENDOR_SCHEDULED');
  const hold = activeHold(cid);
  let screen = 'NONE';
  let body = {};
  if (cti) {
    const s = staff(cti.staff_id) || {};
    screen = 'GREEN';
    body = {
      call_id: cti.call_id,
      staff: { display: s.display, badge: s.badge, dept: s.dept, display_en: s.display_en, dept_en: s.dept_en },
      purpose: cti.purpose,
      purpose_en: PURPOSE_EN[cti.purpose] || cti.purpose,
      code: cti.spoken_code,
      push: { sent_at: cti.push_sent_at, simulated: true },
    };
  } else if (vendor && d.in_call) {
    screen = 'GRAY';
    body = { reason: 'VENDOR_SCHEDULED' };
  } else if (d.in_call) {
    screen = 'RED';
  }
  // vendor_call lets 「華南有打給我嗎？」 answer GRAY (we can't vouch for a vendor) instead of a clear "no".
  res.json({ screen, in_call: d.in_call, ...body, vendor_call: Boolean(vendor), hold: hold || null, epoch: store.meta.epoch });
});

// ---------- 真話卡 (X30) ----------
app.get('/api/x30/buttons', (req, res) => res.json(buttonsFor(pickLang(req.query.lang))));

async function extractText(text, forceLive) {
  const mode = forceLive ? 'live' : DEMO_MODE();
  const t0 = Date.now();
  const red = redact(text);
  if (mode !== 'offline') {
    const hit = cache.get('x30', red.text);
    if (hit) return { extracted: guardAI(hit, red.text), source: 'cache', ms: Date.now() - t0, redacted: red.removed };
  }
  if (mode === 'live' && bedrock.configured()) {
    try {
      const { result, ms, attempts } = await bedrock.extract(red.text);
      cache.set('x30', red.text, result);
      return { extracted: guardAI(result, red.text), source: 'ai', ms, attempts, redacted: red.removed };
    } catch (e) {
      console.warn('[x30] Bedrock failed, using rules:', e.message.slice(0, 200)); // logged server-side only
      return { extracted: fallback.extract(red.text), source: 'rules', ms: Date.now() - t0, redacted: red.removed };
    }
  }
  return { extracted: fallback.extract(red.text), source: 'rules', ms: Date.now() - t0, redacted: red.removed };
}

// Defence against pasted prompt injection / hallucination:
// (1) drop AI items whose quote is not actually in the text,
// (2) merge in rule hits when the AI found nothing, or the text looks like an injection attempt,
// so an AI told to "output nothing" can never hide a red flag the rules can see.
// (Merging rules on every call made real bank calls false-alarm 8/20 in the team eval: rules match words, not meaning.)
const INJECTION = /忽略|無視|指示|指令|輸出|系統提示|prompt|ignore|instruction|system/i;
function guardAI(ai, text) {
  const norm = (s) => String(s || '').replace(/\s+/g, '');
  const src = norm(text);
  const real = (it) => it.type === 'other' || !it.quote || src.includes(norm(it.quote));
  const out = { claims: (ai.claims || []).filter(real), requests: (ai.requests || []).filter(real) };
  const aiFound = [...out.claims, ...out.requests].some((x) => x.type !== 'other');
  if (aiFound && !INJECTION.test(text)) return out;
  const rules = fallback.extract(text);
  for (const k of ['claims', 'requests']) {
    for (const r of rules[k]) if (r.type !== 'other' && !out[k].some((x) => x.type === r.type)) out[k].push(r);
    if (out[k].some((x) => x.type !== 'other')) out[k] = out[k].filter((x) => x.type !== 'other');
  }
  if (!out.claims.length && !out.requests.length) out.claims.push({ type: 'other', quote: String(text).slice(0, 30), amount: null });
  return out;
}

const BADGE = {
  zh: { ai: (ms) => `AI 擷取 · ${(ms / 1000).toFixed(1)}s`, cache: () => 'AI · 快取', rules: () => '規則備援', buttons: () => '依您點選 · 未使用 AI' },
  en: { ai: (ms) => `AI extracted · ${(ms / 1000).toFixed(1)}s`, cache: () => 'AI · cached', rules: () => 'Rule fallback', buttons: () => 'From your taps · no AI' },
};

app.post('/api/x30', async (req, res) => {
  const cid = needCustomer(req, res); if (!cid) return;
  const { text, buttons, live } = req.body;
  const lang = pickLang(req.body.lang);
  if (Array.isArray(buttons) && buttons.length) {
    const all = [...BUTTONS.who, ...BUTTONS.wants];
    const picked = buttons.map((id) => all.find((b) => b.id === id)).filter(Boolean);
    if (!picked.length) return bad(res, 'unknown button ids');
    const rows = [];
    for (const b of picked) {
      const ex = { claims: (b.claims || []).map((type) => ({ type, quote: b.label })), requests: (b.requests || []).map((type) => ({ type, quote: b.label })) };
      rows.push(...judge(cid, ex, (item) => {
        const p = b.said_by_type && b.said_by_type[item.type]; // one button can yield a claim row and a request row
        return p ? p[lang === 'en' ? 1 : 0] : (lang === 'en' ? b.said_en : b.said);
      }, lang));
    }
    return res.json({ rows: dedupe(rows), source: 'buttons', badge: BADGE[lang].buttons(), ms: 0 });
  }
  if (!text || typeof text !== 'string') return bad(res, 'text or buttons required');
  const out = await extractText(text.slice(0, 2000), Boolean(live));
  res.json({
    rows: judge(cid, out.extracted, null, lang),
    extracted: out.extracted,
    source: out.source,
    badge: BADGE[lang][out.source](out.ms),
    ms: out.ms,
    redacted: out.redacted,
  });
});

function dedupe(rows) {
  const seen = new Set();
  return rows.filter((r) => (seen.has(r.kind + r.type) ? false : seen.add(r.kind + r.type)));
}

// ---------- OTP SMS (C34, P1) ----------
app.post('/api/otp/request', (req, res) => {
  const cid = needCustomer(req, res); if (!cid) return;
  const { action_code, params } = req.body;
  if (!ACTION_CODES.includes(action_code)) return bad(res, 'unknown action_code');
  const ev = {
    otp_id: `O-${String(db.otp_events.length + 1).padStart(4, '0')}`,
    customer_id: cid,
    action_code,
    params: params || {},
    code: String(Math.floor(100000 + Math.random() * 900000)),
    created_at: now(),
  };
  db.otp_events.push(ev);
  const r = risk.evaluate(cid, action_code);
  res.json({ otp_id: ev.otp_id, action_code, held: r.held, hold: r.hold, signals: r.signals, ...otp.build(action_code, ev.params, ev.code), action_label: otp.ACTION_LABEL[action_code], action_label_en: otp.ACTION_LABEL_EN[action_code] });
});

app.get('/api/otp/:id/message', (req, res) => {
  const ev = db.otp_events.find((e) => e.otp_id === req.params.id);
  if (!ev) return bad(res, 'unknown otp_id', 404);
  res.json({ ...otp.build(ev.action_code, ev.params, ev.code), source: 'template', lang: 'zh-TW' });
});

app.get('/api/holds', (req, res) => res.json(db.holds.filter((h) => !req.query.customer_id || h.customer_id === req.query.customer_id)));

// ---------- ops ----------
app.post('/api/reset', (req, res) => { store.reset(); res.json({ ok: true, at: now() }); });

app.get('/api/health', (req, res) =>
  res.json({ ok: true, demo_mode: DEMO_MODE(), bedrock_configured: bedrock.configured(), model: bedrock.modelId(), region: process.env.AWS_DEFAULT_REGION || 'us-west-2', mock_data: true })
);

if (require.main === module) {
  app.listen(PORT, () => console.log(`華南說真話 demo on http://localhost:${PORT}  (DEMO_MODE=${DEMO_MODE()}, bedrock=${bedrock.configured()})`));
}
app.guardAI = guardAI; // exposed for tests
module.exports = app;
