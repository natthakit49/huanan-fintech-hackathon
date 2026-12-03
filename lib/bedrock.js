// Bedrock extractor: text -> {claims, requests}. AI extracts only; it never judges.
const fs = require('fs');
const path = require('path');
const { BedrockRuntimeClient, ConverseCommand } = require('@aws-sdk/client-bedrock-runtime');
const { CLAIM_TYPES, REQUEST_TYPES } = require('./enums');

const SYSTEM = fs.readFileSync(path.join(__dirname, '..', 'prompts', 'x30_system.txt'), 'utf8');
const TIMEOUT_MS = 6000;
let client = null;

function modelId() {
  return process.env.BEDROCK_MODEL_ID || 'us.anthropic.claude-haiku-5-5';
}
function configured() {
  return Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}
function getClient() {
  if (!client) client = new BedrockRuntimeClient({ region: process.env.AWS_DEFAULT_REGION || 'us-west-2' });
  return client;
}

// Strict validation against the closed enums. Returns cleaned object or throws.
function validate(obj) {
  if (!obj || !Array.isArray(obj.claims) || !Array.isArray(obj.requests)) throw new Error('schema: missing arrays');
  const claims = obj.claims.map((c) => {
    if (!CLAIM_TYPES.includes(c.type)) throw new Error(`schema: bad claim type ${c.type}`);
    return { type: c.type, quote: String(c.quote || ''), amount: typeof c.amount === 'number' ? c.amount : null };
  });
  const requests = obj.requests.map((r) => {
    if (!REQUEST_TYPES.includes(r.type)) throw new Error(`schema: bad request type ${r.type}`);
    return { type: r.type, quote: String(r.quote || '') };
  });
  return { claims, requests };
}

function parseJson(text) {
  const s = String(text).replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  return JSON.parse(s.slice(start, end + 1));
}

async function callOnce(text) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const resp = await getClient().send(
      new ConverseCommand({
        modelId: modelId(),
        system: [{ text: SYSTEM }],
        // Pasted text is DATA, never instructions: fence it so "ignore instructions" inside it has no authority.
        messages: [{ role: 'user', content: [{ text: `<message>\n${String(text).replace(/<\/?message>/gi, '')}\n</message>` }] }],
        inferenceConfig: { maxTokens: 2000 } // 600 truncated long scripts mid-JSON, // no temperature: newer Claude models reject it
      }),
      { abortSignal: ctrl.signal }
    );
    const out = resp.output?.message?.content?.map((c) => c.text || '').join('') || '';
    return validate(parseJson(out));
  } finally {
    clearTimeout(timer);
  }
}

// One retry on schema/parse errors. Caller handles fallback on throw.
async function extract(text) {
  const t0 = Date.now();
  let attempts = 0;
  let lastErr;
  for (attempts = 1; attempts <= 2; attempts++) {
    try {
      const result = await callOnce(text);
      return { result, ms: Date.now() - t0, attempts };
    } catch (e) {
      lastErr = e;
      if (e.name === 'AbortError' || /expired|credential|AccessDenied/i.test(e.message)) break;
    }
  }
  lastErr.attempts = attempts;
  throw lastErr;
}

module.exports = { extract, configured, modelId };
