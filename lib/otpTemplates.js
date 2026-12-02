// Fixed Chinese OTP SMS templates (C34). Warning first, <=70 chars (1 UCS-2 segment). LLM never writes these.
// CARD_BIND_WALLET and TRANSFER_OVER_LIMIT come from the team design doc; the other three follow the same
// pattern and NEED TEAM / TAIWANESE-FRIEND REVIEW before the demo.
const TEMPLATES = {
  CARD_BIND_WALLET: (p, code) => `【華南】綁定新手機${p.wallet || ''}｜電話中有人要此碼＝詐騙 驗證碼${code}`,
  TRANSFER_OVER_LIMIT: (p, code) =>
    `【華南】轉出NT$${Number(p.amount || 0).toLocaleString('en-US')}到他人帳戶｜這不是取消分期 電話中要此碼＝詐騙 驗證碼${code}`,
  ADD_PAYEE: (p, code) => `【華南】新增約定轉入帳戶｜電話中有人要此碼＝詐騙 驗證碼${code}`,
  NEW_DEVICE_LOGIN: (p, code) => `【華南】新裝置登入網銀｜電話中有人要此碼＝詐騙 驗證碼${code}`,
  CHANGE_PHONE: (p, code) => `【華南】變更手機號碼｜電話中有人要此碼＝詐騙 驗證碼${code}`,
};

// In-app explanation (zh-TW source; P2 translation may translate this, never the SMS).
const APP_TEXT = {
  CARD_BIND_WALLET: '這組驗證碼會把您的信用卡綁定到一支新手機的 Apple Pay。',
  TRANSFER_OVER_LIMIT: '這組驗證碼會把錢轉到別人的帳戶。這不是取消分期。',
  ADD_PAYEE: '這組驗證碼會新增一個可以轉入的帳戶。',
  NEW_DEVICE_LOGIN: '這組驗證碼會讓一台新裝置登入您的網銀。',
  CHANGE_PHONE: '這組驗證碼會變更您在華南登記的手機號碼。',
};

const ACTION_LABEL = {
  CARD_BIND_WALLET: '綁定新手機',
  TRANSFER_OVER_LIMIT: '大額轉帳',
  ADD_PAYEE: '新增約定帳戶',
  NEW_DEVICE_LOGIN: '新裝置登入',
  CHANGE_PHONE: '變更手機號碼',
};

// UCS-2 single segment = 70 chars. Count code points.
function charCount(s) {
  return [...s].length;
}

function build(actionCode, params, code) {
  const sms = TEMPLATES[actionCode](params || {}, code);
  const chars = charCount(sms);
  return { sms_text: sms, chars, segments: chars <= 70 ? 1 : Math.ceil(chars / 67), app_text: APP_TEXT[actionCode] };
}

module.exports = { build, ACTION_LABEL, TEMPLATES };
