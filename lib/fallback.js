// Rule-based extractor (規則備援). Same output shape as the AI extractor.
const CLAIM_RULES = [
  ['IDENTITY_PROSECUTOR', /(檢察官|地檢署|檢察署)/],
  ['IDENTITY_POLICE', /(警察|警官|刑事局|派出所|警局)/],
  ['IDENTITY_FSC', /(金管會|金融監督)/],
  ['IDENTITY_OTHER_BANK', /(國泰|中信|台新|玉山|富邦|郵局|第一銀行|合庫|兆豐|彰銀|土銀)/],
  ['IDENTITY_BANK', /(華南|銀行客服|客服|專員|銀行)/],
  ['INSTALLMENT_ERROR', /(分期|重複扣款|設定錯誤|多扣)/],
  ['LOAN_APPLIED', /(貸款|借款)/],
  ['ACCOUNT_FROZEN', /(凍結|警示帳戶|停用|鎖住)/],
  ['LEGAL_CASE', /(洗錢|涉嫌|刑案|通緝|起訴|傳票)/],
  ['CARD_BOUND', /(綁定|盜刷|被綁)/],
];
const REQUEST_RULES = [
  ['TRANSFER_SAFE_ACCOUNT', /(監管帳戶|安全帳戶|轉帳|匯款|轉到)/],
  ['GIVE_OTP', /(驗證碼|簡訊.*(唸|告訴|給)|唸.*(號碼|碼))/],
  ['ATM_OPERATION', /(ATM|提款機)/i],
  ['INSTALL_APP', /(下載|安裝).{0,6}(App|APP|app|程式|軟體)/],
  ['BUY_GAME_CARD', /(遊戲點數|點數卡|超商.*點數)/],
  ['KEEP_SECRET', /(不要告訴|別告訴|保密|不要掛|別掛|不能掛)/],
];

function quoteAround(text, match) {
  const i = match.index || 0;
  return text.slice(Math.max(0, i - 6), Math.min(text.length, i + match[0].length + 6)).trim();
}

function extract(text) {
  const t = String(text || '');
  const claims = [];
  const requests = [];
  for (const [type, re] of CLAIM_RULES) {
    const m = t.match(re);
    if (m && !claims.some((c) => c.type === type)) {
      // Avoid tagging generic 銀行 as IDENTITY_BANK when another identity already matched on the same word.
      if (type === 'IDENTITY_BANK' && claims.some((c) => c.type === 'IDENTITY_OTHER_BANK')) continue;
      claims.push({ type, quote: quoteAround(t, m), amount: null });
    }
  }
  for (const [type, re] of REQUEST_RULES) {
    const m = t.match(re);
    if (m && !requests.some((r) => r.type === type)) requests.push({ type, quote: quoteAround(t, m) });
  }
  if (!claims.length && !requests.length) claims.push({ type: 'other', quote: t.slice(0, 30), amount: null });
  return { claims, requests };
}

module.exports = { extract };
