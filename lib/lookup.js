// Verdicts come ONLY from fixed lookups on Hua Nan's own (mock) data. The AI never decides.
// Every bank-side sentence exists in zh (default, from the team design doc) and en (for international judges).
const { db, staff, account, activeCall } = require('./db');

const VERDICT = { CONFIRMED: 'CONFIRMED', CONTRADICTED: 'CONTRADICTED', RED_FLAG: 'RED_FLAG', UNVERIFIABLE: 'UNVERIFIABLE' };
const LABEL = {
  zh: { CONFIRMED: '相符', CONTRADICTED: '不符', RED_FLAG: '危險要求', UNVERIFIABLE: '無法確認' },
  en: { CONFIRMED: 'Matches', CONTRADICTED: 'Mismatch', RED_FLAG: 'Dangerous', UNVERIFIABLE: "Can't verify" },
};

const T = {
  zh: {
    bankOnCall: (s) => `華南專員 ${s.display || ''}（${s.badge || ''}）正在和您通話，App 已先跳通知。`,
    noBankCall: '目前沒有華南專員在和您通話，App 也沒有跳通知。',
    hasInstallments: (n) => `您的帳戶有 ${n} 筆分期，請以 App 內資料為準。`,
    noInstallments: '您的帳戶沒有任何待取消的分期。',
    hasLoan: '華南有一筆以您名義的貸款申請，請掛斷後用 App 回撥確認。',
    noLoan: '華南沒有收到以您名義的貸款申請。',
    bindings: (list) => `您的卡片目前綁定：${list || '無'}。不是您的裝置？請掛斷，用 App 回撥華南。`,
    binding: (x) => `${x.wallet}（${x.device}）`,
    listSep: '、',
    accountOk: '華南帳戶目前可正常使用。',
    accountCheck: '請掛斷後用 App 回撥華南確認帳戶狀態。',
    outside: '華南無法確認其他機關或其他銀行的案件；檢警不會要您轉帳或唸驗證碼。',
    unknownClaim: '無法確認這句話。請掛斷，用 App 回撥華南。',
    unknownRequest: '無法確認。不管是誰，都不會在電話中要您轉帳或唸驗證碼。',
    saidClaim: (q) => `他說：${q}`,
    saidRequest: (q) => `他要您：${q}`,
  },
  en: {
    bankOnCall: (s) => `Hua Nan officer ${s.display_en || s.display || ''} (${s.badge || ''}) is on the line with you. The app notified you first.`,
    noBankCall: 'No Hua Nan officer is on a call with you right now, and the app sent no notification.',
    hasInstallments: (n) => `Your account has ${n} installment plan(s). Trust what the app shows.`,
    noInstallments: 'Your account has no installment plan waiting to be cancelled.',
    hasLoan: 'Hua Nan has a loan application in your name. Hang up and call back from the app.',
    noLoan: 'Hua Nan has received no loan application in your name.',
    bindings: (list) => `Your card is currently linked to: ${list || 'nothing'}. Not your device? Hang up and call Hua Nan from the app.`,
    binding: (x) => `${x.wallet} (${x.device_en || x.device})`,
    listSep: ', ',
    accountOk: 'Your Hua Nan account works normally.',
    accountCheck: 'Hang up and call Hua Nan from the app to check your account.',
    outside: "Hua Nan can't verify cases of other agencies or banks. Police and prosecutors never ask you to transfer money or read out a code.",
    unknownClaim: "Can't verify this. Hang up and call Hua Nan back from the app.",
    unknownRequest: "Can't verify. Whoever it is, nobody asks you to transfer money or read out a code on the phone.",
    saidClaim: (q) => `He says: ${q}`,
    saidRequest: (q) => `He asks: ${q}`,
  },
};

const INVARIANTS_EN = {
  ATM_OPERATION: 'ATMs have no "cancel installment" function.',
  GIVE_OTP: 'Hua Nan never asks for your verification code on the phone.',
  TRANSFER_SAFE_ACCOUNT: 'Police and prosecutors never ask you to move money to a "supervised account".',
  KEEP_SECRET: 'Hua Nan never asks you to keep a secret.',
  INSTALL_APP: 'Hua Nan never asks you to install another app.',
  BUY_GAME_CARD: 'No agency accepts game points as payment.',
};

const pickLang = (lang) => (lang === 'en' ? 'en' : 'zh');

function row(said, bank, verdict, lang) {
  return { said, bank, verdict, label: LABEL[lang][verdict] };
}

function claimRow(customerId, c, said, lang) {
  const t = T[lang];
  const acc = account(customerId) || {};
  switch (c.type) {
    case 'IDENTITY_BANK': {
      const call = activeCall(customerId, 'CTI');
      if (call) return row(said, t.bankOnCall(staff(call.staff_id) || {}), VERDICT.CONFIRMED, lang);
      return row(said, t.noBankCall, VERDICT.CONTRADICTED, lang);
    }
    case 'INSTALLMENT_ERROR':
      return (acc.installments || []).length
        ? row(said, t.hasInstallments(acc.installments.length), VERDICT.UNVERIFIABLE, lang)
        : row(said, t.noInstallments, VERDICT.CONTRADICTED, lang);
    case 'LOAN_APPLIED':
      return (acc.loan_applications || []).length
        ? row(said, t.hasLoan, VERDICT.UNVERIFIABLE, lang)
        : row(said, t.noLoan, VERDICT.CONTRADICTED, lang);
    case 'CARD_BOUND':
      // The bank can show what is bound, but cannot know the caller's story is false -> UNVERIFIABLE
      return row(said, t.bindings((acc.card_bindings || []).map(t.binding).join(t.listSep)), VERDICT.UNVERIFIABLE, lang);
    case 'ACCOUNT_FROZEN':
      return acc.account_status === 'NORMAL'
        ? row(said, t.accountOk, VERDICT.CONTRADICTED, lang)
        : row(said, t.accountCheck, VERDICT.UNVERIFIABLE, lang);
    case 'IDENTITY_POLICE':
    case 'IDENTITY_PROSECUTOR':
    case 'IDENTITY_FSC':
    case 'IDENTITY_OTHER_BANK':
    case 'LEGAL_CASE':
      return row(said, t.outside, VERDICT.UNVERIFIABLE, lang);
    default:
      return row(said, t.unknownClaim, VERDICT.UNVERIFIABLE, lang);
  }
}

function requestRow(r, said, lang) {
  const text = lang === 'en' ? INVARIANTS_EN[r.type] : db.invariants[r.type];
  return text ? row(said, text, VERDICT.RED_FLAG, lang) : row(said, T[lang].unknownRequest, VERDICT.UNVERIFIABLE, lang);
}

function judge(customerId, extracted, saidOverride, langIn) {
  const lang = pickLang(langIn);
  const t = T[lang];
  const rows = [];
  for (const c of extracted.claims || []) {
    rows.push({ kind: 'claim', type: c.type, ...claimRow(customerId, c, saidOverride?.(c) || t.saidClaim(c.quote), lang) });
  }
  for (const r of extracted.requests || []) {
    rows.push({ kind: 'request', type: r.type, ...requestRow(r, saidOverride?.(r) || t.saidRequest(r.quote), lang) });
  }
  const order = { CONTRADICTED: 0, RED_FLAG: 1, UNVERIFIABLE: 2, CONFIRMED: 3 };
  rows.sort((a, b) => order[a.verdict] - order[b.verdict]);
  return rows;
}

module.exports = { judge, VERDICT, pickLang };
