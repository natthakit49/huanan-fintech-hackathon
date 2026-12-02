// Tiny JSON-file cache keyed by sha256 of normalized text.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CACHE_DIR = path.join(__dirname, '..', 'cache');

function normalize(text) {
  return String(text || '')
    .normalize('NFKC') // full-width -> half-width
    .replace(/\s+/g, '');
}
const keyOf = (text) => crypto.createHash('sha256').update(normalize(text)).digest('hex');

function load(name) {
  const f = path.join(CACHE_DIR, `${name}.json`);
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; }
}

function get(name, text) {
  return load(name)[keyOf(text)] || null;
}

function set(name, text, value) {
  const store = load(name);
  store[keyOf(text)] = value;
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(path.join(CACHE_DIR, `${name}.json`), JSON.stringify(store, null, 2), 'utf8');
}

module.exports = { get, set, normalize };
