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
// "said" is what the 真話卡 shows in the 他說 column.
const BUTTONS = {
  who: [
    { id: 'WHO_BANK', label: '銀行', said: '他說他是銀行', claims: ['IDENTITY_BANK'] },
    { id: 'WHO_POLICE', label: '警察', said: '他說他是警察', claims: ['IDENTITY_POLICE'] },
    { id: 'WHO_PROSECUTOR', label: '檢察官', said: '他說他是檢察官', claims: ['IDENTITY_PROSECUTOR'] },
    { id: 'WHO_FSC', label: '金管會', said: '他說他是金管會', claims: ['IDENTITY_FSC'] },
    { id: 'WHO_OTHER_BANK', label: '其他銀行', said: '他說他是其他銀行', claims: ['IDENTITY_OTHER_BANK'] },
  ],
  wants: [
    { id: 'WANT_CANCEL_INSTALLMENT', label: '解除分期', said: '他要我解除分期', claims: ['INSTALLMENT_ERROR'], requests: ['ATM_OPERATION'] },
    { id: 'WANT_OTP', label: '唸簡訊驗證碼', said: '他要我唸簡訊驗證碼', requests: ['GIVE_OTP'] },
    { id: 'WANT_TRANSFER', label: '轉帳到安全帳戶', said: '他要我轉帳到安全帳戶', requests: ['TRANSFER_SAFE_ACCOUNT'] },
    { id: 'WANT_ATM', label: '去 ATM 操作', said: '他要我去 ATM 操作', requests: ['ATM_OPERATION'] },
    { id: 'WANT_INSTALL_APP', label: '下載 App', said: '他要我下載 App', requests: ['INSTALL_APP'] },
    { id: 'WANT_GAME_CARD', label: '買遊戲點數', said: '他要我買遊戲點數', requests: ['BUY_GAME_CARD'] },
    { id: 'WANT_SECRET', label: '不要告訴家人', said: '他要我不要告訴家人', requests: ['KEEP_SECRET'] },
  ],
};

module.exports = { CLAIM_TYPES, REQUEST_TYPES, ACTION_CODES, BUTTONS };
