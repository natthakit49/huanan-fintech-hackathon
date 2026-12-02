// Verdicts come ONLY from fixed lookups on Hua Nan's own (mock) data. The AI never decides.
const { db, staff, account, activeCall } = require('./db');

const VERDICT = { CONFIRMED: 'CONFIRMED', CONTRADICTED: 'CONTRADICTED', RED_FLAG: 'RED_FLAG', UNVERIFIABLE: 'UNVERIFIABLE' };
const LABEL = { CONFIRMED: '相符', CONTRADICTED: '不符', RED_FLAG: '危險要求', UNVERIFIABLE: '無法確認' };

const OUTSIDE = '華南無法確認其他機關或其他銀行的案件；檢警不會要您轉帳或唸驗證碼。';

function row(said, bank, verdict) {
  return { said, bank, verdict, label: LABEL[verdict] };
}

function claimRow(customerId, c, said) {
  const acc = account(customerId) || {};
  switch (c.type) {
    case 'IDENTITY_BANK': {
      const call = activeCall(customerId, 'CTI');
      if (call) {
        const s = staff(call.staff_id) || {};
        return row(said, `華南專員 ${s.display || ''}（${s.badge || ''}）正在和您通話，App 已先跳通知。`, VERDICT.CONFIRMED);
      }
      return row(said, '目前沒有華南專員在和您通話，App 也沒有跳通知。', VERDICT.CONTRADICTED);
    }
    case 'INSTALLMENT_ERROR':
      return (acc.installments || []).length
        ? row(said, `您的帳戶有 ${acc.installments.length} 筆分期，請以 App 內資料為準。`, VERDICT.UNVERIFIABLE)
        : row(said, '您的帳戶沒有任何待取消的分期。', VERDICT.CONTRADICTED);
    case 'LOAN_APPLIED':
      return (acc.loan_applications || []).length
        ? row(said, '華南有一筆以您名義的貸款申請，請掛斷後用 App 回撥確認。', VERDICT.UNVERIFIABLE)
        : row(said, '華南沒有收到以您名義的貸款申請。', VERDICT.CONTRADICTED);
    case 'CARD_BOUND': {
      const b = acc.card_bindings || [];
      const list = b.map((x) => `${x.wallet}（${x.device}）`).join('、') || '無';
      return row(said, `您的卡片目前綁定：${list}。`, VERDICT.CONTRADICTED);
    }
    case 'ACCOUNT_FROZEN':
      return acc.account_status === 'NORMAL'
        ? row(said, '華南帳戶目前可正常使用。', VERDICT.CONTRADICTED)
        : row(said, '請掛斷後用 App 回撥華南確認帳戶狀態。', VERDICT.UNVERIFIABLE);
    case 'IDENTITY_POLICE':
    case 'IDENTITY_PROSECUTOR':
    case 'IDENTITY_FSC':
    case 'IDENTITY_OTHER_BANK':
    case 'LEGAL_CASE':
      return row(said, OUTSIDE, VERDICT.UNVERIFIABLE);
    default:
      return row(said, '無法確認這句話。請掛斷，用 App 回撥華南。', VERDICT.UNVERIFIABLE);
  }
}

function requestRow(r, said) {
  const text = db.invariants[r.type];
  return text ? row(said, text, VERDICT.RED_FLAG) : row(said, '無法確認。不管是誰，都不會在電話中要您轉帳或唸驗證碼。', VERDICT.UNVERIFIABLE);
}

// items: [{kind:'claim'|'request', type, said}]
function judge(customerId, extracted, saidOverride) {
  const rows = [];
  for (const c of extracted.claims || []) {
    rows.push({ kind: 'claim', type: c.type, ...claimRow(customerId, c, saidOverride?.(c) || `他說：${c.quote}`) });
  }
  for (const r of extracted.requests || []) {
    rows.push({ kind: 'request', type: r.type, ...requestRow(r, saidOverride?.(r) || `他要您：${r.quote}`) });
  }
  const order = { CONTRADICTED: 0, RED_FLAG: 1, UNVERIFIABLE: 2, CONFIRMED: 3 };
  rows.sort((a, b) => order[a.verdict] - order[b.verdict]);
  return rows;
}

module.exports = { judge, VERDICT };
