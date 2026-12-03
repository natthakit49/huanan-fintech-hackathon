// Strip personal data BEFORE any text is sent to Bedrock. Returns the redacted text and what was removed (counts only).
const { db } = require('./db');

const RULES = [
  { tag: '[電話]', re: /09\d{2}-?\d{3}-?\d{3}/g },
  { tag: '[身分證]', re: /[A-Z][12]\d{8}/g },
  { tag: '[帳號]', re: /\d[\d -]{8,22}\d/g }, // 10-16 digit account/card numbers, with optional dashes or spaces
  // OTP / verification codes: the design doc promises the LLM never sees them
  { tag: '[驗證碼]', re: /(驗證碼|認證碼|簡訊碼|密碼|OTP|code)\s*[:：]?\s*\d{4,8}/gi },
  { tag: '[驗證碼]', re: /(?<![\d,.$])\d{6}(?![\d,])/g }, // any other bare 6-digit number
];

function redact(text) {
  let out = String(text || '');
  const removed = {};
  for (const { tag, re } of RULES) {
    out = out.replace(re, (m) => {
      const digits = m.replace(/\D/g, '');
      if (tag === '[帳號]' && (digits.length < 10 || digits.length > 16)) return m;
      removed[tag] = (removed[tag] || 0) + 1;
      return tag;
    });
  }
  for (const c of db.customers) {
    if (c.name && out.includes(c.name)) {
      removed['[姓名]'] = (removed['[姓名]'] || 0) + 1;
      out = out.split(c.name).join('[姓名]');
    }
  }
  return { text: out, removed };
}

module.exports = { redact };
