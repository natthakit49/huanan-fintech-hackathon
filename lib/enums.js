// Closed enums shared by AI extraction, fallback, buttons and lookup.
const CLAIM_TYPES = [
  'IDENTITY_BANK', 'IDENTITY_POLICE', 'IDENTITY_PROSECUTOR', 'IDENTITY_FSC', 'IDENTITY_OTHER_BANK',
  'INSTALLMENT_ERROR', 'LOAN_APPLIED', 'ACCOUNT_FROZEN', 'LEGAL_CASE', 'CARD_BOUND', 'other',
];
const REQUEST_TYPES = [
  'TRANSFER_SAFE_ACCOUNT', 'GIVE_OTP', 'ATM_OPERATION', 'INSTALL_APP', 'BUY_GAME_CARD', 'KEEP_SECRET', 'other',
];
const ACTION_CODES = ['CARD_BIND_WALLET', 'NEW_DEVICE_LOGIN', 'ADD_PAYEE', 'TRANSFER_OVER_LIMIT', 'CHANGE_PHONE'];

// The 2-tap buttons. They map straight to enums and never call the LLM.
// "said" is what the 真話卡 shows in the 他說 column. *_en are for the English UI.
const BUTTONS = {
  who: [
    { id: 'WHO_BANK', label: '銀行', label_en: 'The bank', said: '他說他是銀行', said_en: 'He says he is the bank', claims: ['IDENTITY_BANK'] },
    { id: 'WHO_POLICE', label: '警察', label_en: 'Police', said: '他說他是警察', said_en: 'He says he is the police', claims: ['IDENTITY_POLICE'] },
    { id: 'WHO_PROSECUTOR', label: '檢察官', label_en: 'A prosecutor', said: '他說他是檢察官', said_en: 'He says he is a prosecutor', claims: ['IDENTITY_PROSECUTOR'] },
    { id: 'WHO_FSC', label: '金管會', label_en: 'Financial regulator (FSC)', said: '他說他是金管會', said_en: 'He says he is the FSC', claims: ['IDENTITY_FSC'] },
    { id: 'WHO_OTHER_BANK', label: '其他銀行', label_en: 'Another bank', said: '他說他是其他銀行', said_en: 'He says he is another bank', claims: ['IDENTITY_OTHER_BANK'] },
  ],
  wants: [
    { id: 'WANT_CANCEL_INSTALLMENT', label: '解除分期', label_en: 'Cancel an installment plan', said: '他要我解除分期', said_en: 'He wants me to cancel an installment plan', claims: ['INSTALLMENT_ERROR'], requests: ['ATM_OPERATION'],
      said_by_type: { INSTALLMENT_ERROR: ['他說您被設成分期付款', 'He says you were put on a payment plan'], ATM_OPERATION: ['他要您去 ATM 解除分期', 'He wants you to cancel it at an ATM'] } },
    { id: 'WANT_OTP', label: '唸簡訊驗證碼', label_en: 'Read out my SMS code', said: '他要我唸簡訊驗證碼', said_en: 'He wants me to read out my SMS code', requests: ['GIVE_OTP'] },
    { id: 'WANT_TRANSFER', label: '轉帳到安全帳戶', label_en: 'Move money to a "safe account"', said: '他要我轉帳到安全帳戶', said_en: 'He wants me to move money to a "safe account"', requests: ['TRANSFER_SAFE_ACCOUNT'] },
    { id: 'WANT_ATM', label: '去 ATM 操作', label_en: 'Go to an ATM', said: '他要我去 ATM 操作', said_en: 'He wants me to go to an ATM', requests: ['ATM_OPERATION'] },
    { id: 'WANT_INSTALL_APP', label: '下載 App', label_en: 'Install an app', said: '他要我下載 App', said_en: 'He wants me to install an app', requests: ['INSTALL_APP'] },
    { id: 'WANT_GAME_CARD', label: '買遊戲點數', label_en: 'Buy game points', said: '他要我買遊戲點數', said_en: 'He wants me to buy game points', requests: ['BUY_GAME_CARD'] },
    { id: 'WANT_SECRET', label: '不要告訴家人', label_en: 'Keep it from my family', said: '他要我不要告訴家人', said_en: 'He wants me to keep it from my family', requests: ['KEEP_SECRET'] },
  ],
};

// Buttons as the client sees them, in one language.
function buttonsFor(lang) {
  const en = lang === 'en';
  const map = (b) => ({ id: b.id, label: en ? b.label_en : b.label, said: en ? b.said_en : b.said });
  return { who: BUTTONS.who.map(map), wants: BUTTONS.wants.map(map) };
}

module.exports = { CLAIM_TYPES, REQUEST_TYPES, ACTION_CODES, BUTTONS, buttonsFor };
