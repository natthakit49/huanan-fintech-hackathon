/* Phone app state machine — 華南說真話 demo (simulated data only).
 * poll /api/app/state every 1 s; render by screen name.
 * Later tasks: register RED / GREEN renderers in SCREENS (and extend GRAY). */
(function () {
  'use strict';

  var CUSTOMER_ID = 'C001';
  var POLL_MS = 1000;

  var root = document.getElementById('screen');
  var server = { screen: 'NONE', in_call: false }; // last server state
  var override = null;      // local screen forced by 「有人自稱華南打給您？」 (only 'GRAY' or 'RED'; never GREEN)
  var dialMsg = '';         // simulated dial notice
  var lastKey = '';         // avoid re-rendering identical state (keeps focus/clicks stable)
  var toggleBusy = false;
  var skipRed = false;      // customer held "this call isn't about the bank" for 3 s; cleared when the call ends
  var HOLD_TO_SKIP_MS = 3000;
  var holdTimer = null;     // module-level so a re-render always cancels an unfinished hold

  // ---------- language: zh (default, team design doc) / en (for international judges) ----------
  var LANG_KEY = 'huanan_lang';
  var lang = 'zh';
  try { lang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh'; } catch (e) {}
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  var EN = {
    '華南行動銀行': 'Hua Nan Mobile Banking', '帳戶總覽': 'Accounts', '活期存款餘額': 'Savings balance',
    '轉帳': 'Transfer', '帳戶明細': 'Statements', '信用卡': 'Credit cards', '繳費': 'Pay bills',
    '有人自稱華南打給您？': 'Someone says they’re Hua Nan?', '市話、LINE 或其他手機來電，點這裡確認': 'A call on a landline, LINE or another phone? Tap to check',
    '✖ 華南目前沒有人打給您。': '✖ Nobody from Hua Nan is calling you right now.',
    '華南的紀錄中，現在沒有任何專員在和您聯絡。': 'Hua Nan’s records show no officer contacting you right now.',
    '如果有人在電話中自稱華南，那不是華南。請直接掛斷。': 'If someone on the phone says they are Hua Nan, they are not. Hang up.',
    '真的華南打來時，App 會先跳出通知和確認碼。': 'When Hua Nan really calls, the app shows a notification and a code first.', '通話中（模擬）': 'On a call (simulated)',
    '華南打給您，App 一定先通知。沒通知，就掛斷回撥。': 'When Hua Nan calls you, this app always notifies you first. No notification? Hang up and call back.',
    '● 無法確認這通電話': '● We can\u2019t verify this call',
    '華南無法確認其他機關或其他銀行的案件。': 'Hua Nan can\u2019t verify cases of other agencies or banks.',
    '但不管是誰，都不會在電話中要您轉帳或唸驗證碼。': 'But whoever it is, nobody will ask you to transfer money or read out a code on the phone.',
    '撥打華南客服（模擬）': 'Calling Hua Nan customer service (simulated)', '打 165': 'Call 165',
    '撥打 165（模擬）': 'Calling 165 (simulated)', '回首頁': 'Back to home', '重新選擇': 'Choose again',
    '請先貼上或輸入對方說的話。': 'Paste or type what the caller said first.',
    '例如：對方說我的帳戶有問題，要我配合操作…': 'e.g. He says my account has a problem and I must do as he says…',
    '查詢中…': 'Checking…', '查真話': 'Check the truth',
    '貼上對方說的話或收到的訊息': 'Paste what the caller said, or a message you got',
    '他說他是…': 'He says he is…', '他要我…': 'He wants me to…', '載入中…': 'Loading…', '取消': 'Cancel',
    '查詢中，請稍候幾秒…': 'Checking, this takes a few seconds…',
    '暫時無法查詢。請直接掛斷，打給華南確認。': 'Can\u2019t check right now. Hang up and call Hua Nan to confirm.',
    '他說': 'He says', '華南看到': 'Hua Nan sees', '結果': 'Result',
    '這通電話和銀行無關？按住 3 秒繼續使用 App': 'Call not about the bank? Hold 3 s to keep using the app',
    '繼續按住…': 'Keep holding…',
    '通話中・華南目前沒有專員在和您通話': 'On a call · No Hua Nan officer is on it', '查看': 'View',
    '掛斷，打給華南確認': 'Hang up and call Hua Nan', '打 165 反詐騙': 'Call 165 anti-fraud line',
    '✖ 華南系統中，目前沒有專員在和您通話。': '✖ No Hua Nan officer is on a call with you right now.',
    '不管對方說他是銀行、警察還是檢察官，都不會叫您操作 ATM、App，或跟您要簡訊驗證碼。': 'Whether he says he is the bank, the police or a prosecutor, none of them will ask you to use an ATM or an app, or ask for your SMS code.',
    '如果有人事先告訴您「App 變紅色是正常的」，那就是詐騙。': 'If someone told you \u201cthe app turning red is normal\u201d, that is a scam.',
    '這不是您的錯，詐騙集團很專業。': 'This is not your fault. Scammers are professionals.',
    '他說了什麼？': 'What did he say?', '他說他是：': 'He says he is: ', '他要我：': 'He wants me to: ',
    '模擬推播': 'Simulated push', '✔ 華南銀行正在和您通話': '✔ Hua Nan Bank is on the line with you',
    '來電人員：': 'Caller: ', '（': ' (', '・': ' · ', '）': ')', '來電事由：': 'Reason for the call: ',
    '確認碼': 'Confirmation code',
    '確認碼要由對方唸給您聽。您不用唸任何號碼給任何人。': 'He reads the code to you. You never read any number to anyone.',
    '他唸不出來？直接掛斷。': 'He can\u2019t say it? Hang up.',
    '還是不放心？掛斷，自己撥華南官方客服': 'Still unsure? Hang up and dial Hua Nan’s official number yourself', '先掛斷這通，再撥卡片背面的官方客服電話（模擬）': 'Hang up this call first, then dial the official number on the back of your card (simulated)',
    '模擬簡訊': 'Simulated SMS', '簡訊': 'SMS', '關閉': 'Close', '這項操作': 'this action',
    '這筆「': 'This \u201c', '」已暫停 30 分鐘。': '\u201d is on hold for 30 minutes.',
    '因為您正在通話中，而華南沒有人在跟您通話。': 'Because you are on a call, and nobody from Hua Nan is calling you.',
    '如果是您本人要操作，請掛斷後打給華南解除。': 'If this really is you, hang up and call Hua Nan to release it.',
    '模擬資料': 'Simulated data',
    '早安': 'Good morning', '午安': 'Good afternoon', '晚安': 'Good evening', '，陳阿嬤': ', Mrs. Chen',
    '和華南的紀錄相符。': "Matches Hua Nan's records.",
    '這筆交易已暫停 30 分鐘，您不用做任何事。': "This transaction is on hold for 30 minutes. You don't need to do anything.",
    '存款總額': 'Total deposits', '臺幣活期': 'NTD savings', '查看詳情': 'Details'
  };
  function t(zh) { return lang === 'en' && EN[zh] != null ? EN[zh] : zh; }
  function en(obj, key) { return lang === 'en' && obj && obj[key + '_en'] ? obj[key + '_en'] : (obj ? obj[key] : ''); }
  var lastQuery = null; // {buttons:[...]} or {text}, re-run in the new language on switch
  function setLang(next) {
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
    buttonsData = null;
    if (lastQuery && card && !cardLoading) rerunQuery();
    lastKey = ''; render();
  }
  window.addEventListener('storage', function (e) {
    if (e.key === LANG_KEY) setLang(e.newValue === 'en' ? 'en' : 'zh');
  });

  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'onclick' && tag === 'button') {
        // Every tap re-renders the whole screen, which used to cut the press animation off.
        // Show the press for a beat, then run the handler (feels like a real button, not a jump cut).
        var fn = attrs[k];
        n.addEventListener('click', function (e) {
          if (n.disabled || n.classList.contains('is-pressed')) return;
          n.classList.add('is-pressed');
          setTimeout(function () { try { fn.call(n, e); } finally { n.classList.remove('is-pressed'); } }, REDUCED ? 0 : 110); // un-press in case nothing re-renders
        });
      }
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) return add(c); // allow nested arrays (e.g. callButtons())
        n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    })(children || []);
    return n;
  }

  function api(method, url, body) {
    return fetch(url, {
      method: method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.json(); });
  }

  function fetchState() {
    return api('GET', '/api/app/state?customer_id=' + CUSTOMER_ID);
  }

  function simDial(text) { dialMsg = text; lastKey = ''; render(); }

  // ---------- screens ----------
  function homeScreen() {
    var toggle = el('input', { type: 'checkbox', id: 'in-call-toggle' });
    toggle.checked = !!server.in_call;
    toggle.addEventListener('change', function () {
      toggleBusy = true;
      var want = toggle.checked;
      api('POST', '/api/device/call-state', { customer_id: CUSTOMER_ID, in_call: want })
        .catch(function () {})
        .then(function () { toggleBusy = false; return poll(); });
    });

    var hr = new Date().getHours();
    var hello = hr < 12 ? t('早安') : hr < 18 ? t('午安') : t('晚安');
    function icon(path) { var sp = el('span', { class: 'qa-icon', 'aria-hidden': 'true' }); sp.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>'; return sp; }
    var QA = [
      ['轉帳', '<path d="M7 7h11l-3-3M17 17H6l3 3"/>'],
      ['帳戶明細', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'],
      ['信用卡', '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>'],
      ['繳費', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>']
    ];
    var bell = el('span', { class: 'bell', 'aria-hidden': 'true' }); bell.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';

    // After "hold to continue": a calm reminder strip stays on top for the rest of this call.
    var strip = (skipRed && server.screen === 'RED')
      ? el('button', { class: 'call-strip', id: 'call-strip', type: 'button',
          onclick: function () { skipRed = false; lastKey = ''; render(); } }, [
          el('span', { text: t('通話中・華南目前沒有專員在和您通話') }),
          el('span', { class: 'call-strip-more', text: t('查看') })
        ])
      : null;

    return el('div', { class: 'home' }, [
      strip,
      el('div', { class: 'hello-row' }, [
        el('div', { class: 'hello', text: hello + t('，陳阿嬤') }),
        bell
      ]),
      el('div', { class: 'content' }, [
        el('div', { class: 'card qa-card' }, QA.map(function (q) {
          return el('div', { class: 'qa' }, [icon(q[1]), el('span', { text: t(q[0]) })]);
        })),
        el('div', { class: 'card balance-card' }, [
          el('div', { class: 'bal-row' }, [
            el('span', { class: 'label', text: t('存款總額') }),
            el('span', { class: 'amount', text: '$128,560' })
          ]),
          el('div', { class: 'bal-sub' }, [
            el('span', { text: t('臺幣活期') }),
            el('span', { class: 'link-more', text: t('查看詳情') })
          ])
        ]),
        el('button', { class: 'btn btn-primary', id: 'btn-did-call', type: 'button', text: t('有人自稱華南打給您？'), onclick: askDidCall }),
        el('div', { style: 'text-align:center;font-size:16px;color:var(--muted);margin-top:8px', text: t('市話、LINE 或其他手機來電，點這裡確認') }),
        // the simulated "in a call" switch now lives on the staff console (not on the customer's screen)
        el('div', { class: 'footer-rule', style: 'margin-top:16px', text: t('華南打給您，App 一定先通知。沒通知，就掛斷回撥。') })
      ])
    ]);
  }

  function grayScreen() {
    return el('div', { class: 'full bg-gray' }, [
      el('h1', { text: t('● 無法確認這通電話') }),
      el('p', { text: t('華南無法確認其他機關或其他銀行的案件。') }),
      el('p', { text: t('但不管是誰，都不會在電話中要您轉帳或唸驗證碼。') }),
      server.screen === 'RED' && cardAllUnverifiable() ? truthCard() : null,
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: t('掛斷，打給華南確認'),
        onclick: function () { simDial(t('撥打華南客服（模擬）')); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: t('打 165 反詐騙'),
        onclick: function () { simDial(t('撥打 165（模擬）')); } }),
      server.screen === 'NONE'
        ? el('button', { class: 'btn btn-outline-white', type: 'button', text: t('回首頁'), onclick: goHome })
        : null,
      server.screen === 'RED' && cardAllUnverifiable()
        ? el('button', { class: 'btn btn-outline-white', type: 'button', text: t('重新選擇'),
            onclick: function () { sheet = null; picked = { who: null, wants: null }; card = null; cardSeq++; lastKey = ''; render(); } })
        : null
    ]);
  }

  // ---------- 「有人自稱華南打給您？」 answered "no" (not on a call, nobody at Hua Nan is calling) ----------
  function noCallScreen() {
    return el('div', { class: 'full bg-red' }, [
      el('h1', { text: t('✖ 華南目前沒有人打給您。') }),
      el('p', { text: t('華南的紀錄中，現在沒有任何專員在和您聯絡。') }),
      el('p', { text: t('如果有人在電話中自稱華南，那不是華南。請直接掛斷。') }),
      el('p', { text: t('真的華南打來時，App 會先跳出通知和確認碼。') }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: t('掛斷，打給華南確認'),
        onclick: function () { simDial(t('撥打華南客服（模擬）')); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: t('打 165 反詐騙'),
        onclick: function () { simDial(t('撥打 165（模擬）')); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: t('回首頁'), onclick: goHome })
    ]);
  }

  // ---------- RED interstitial (copy: screen-copy.md / design doc §5) ----------
  var buttonsData = null;   // GET /api/x30/buttons
  var sheet = null;         // null | 'who' | 'wants'
  var picked = { who: null, wants: null }; // chosen button ids
  var card = null;          // last POST /api/x30 response
  var cardLoading = false;
  var cardSeq = 0;

  function loadButtons() {
    if (buttonsData) return;
    api('GET', '/api/x30/buttons?lang=' + lang).then(function (b) { buttonsData = b; lastKey = ''; render(); })
      .catch(function () {});
  }

  function openSheet(which) { sheet = which; lastKey = ''; render(); }

  function pick(which, id) {
    picked[which] = id;
    sheet = null;
    lastKey = '';
    var ids = [picked.who, picked.wants].filter(Boolean);
    var seq = ++cardSeq;
    card = null;
    if (!ids.length) { render(); return; }
    cardLoading = true;
    (lastQuery = { buttons: ids }, api('POST', '/api/x30', { customer_id: CUSTOMER_ID, buttons: ids, lang: lang }))
      .then(function (r) { if (seq !== cardSeq) return; card = r && r.rows ? r : { error: true }; })
      .catch(function () { if (seq === cardSeq) card = { error: true }; })
      .then(function () { if (seq !== cardSeq) return; cardLoading = false; window.PhoneApp.lastX30 = card; lastKey = ''; render(); });
    render();
  }

  // ---------- free-text X30 (live:true) ----------
  var freeText = '';
  var freeHint = '';

  function askText() {
    var text = freeText.trim();
    if (!text) { freeHint = t('請先貼上或輸入對方說的話。'); lastKey = ''; render(); return; }
    if (cardLoading) return;
    freeHint = '';
    sheet = null;
    var seq = ++cardSeq;
    card = null;
    cardLoading = true;
    (lastQuery = { text: text }, api('POST', '/api/x30', { customer_id: CUSTOMER_ID, text: text, live: true, lang: lang }))
      .then(function (r) { if (seq !== cardSeq) return; card = r && r.rows ? r : { error: true }; })
      .catch(function () { if (seq === cardSeq) card = { error: true }; })
      .then(function () { if (seq !== cardSeq) return; cardLoading = false; window.PhoneApp.lastX30 = card; lastKey = ''; render(); });
    lastKey = '';
    render();
  }

  function freeTextBox() {
    var ta = el('textarea', { id: 'free-text', rows: '3', placeholder: t('例如：對方說我的帳戶有問題，要我配合操作…') });
    ta.value = freeText;
    ta.addEventListener('input', function () { freeText = ta.value; });
    var btn = el('button', { class: 'btn btn-white', id: 'btn-ask-text', type: 'button',
      text: cardLoading ? t('查詢中…') : t('查真話'), onclick: askText });
    if (cardLoading) btn.disabled = true;
    return el('div', { class: 'free-box' }, [
      el('label', { for: 'free-text', text: t('貼上對方說的話或收到的訊息') }),
      ta,
      freeHint ? el('div', { class: 'free-hint', text: freeHint }) : null,
      btn
    ]);
  }

  function sheetView() {
    var items = (buttonsData && buttonsData[sheet]) || [];
    var title = sheet === 'who' ? t('他說他是…') : t('他要我…');
    var list = items.length
      ? items.map(function (b) {
          return el('button', { class: 'btn btn-white sheet-opt', type: 'button', text: b.label,
            onclick: function () { pick(sheet, b.id); } });
        })
      : [el('p', { text: t('載入中…') })];
    return el('div', { class: 'sheet-wrap' }, [
      el('div', { class: 'sheet-backdrop', onclick: function () { openSheet(null); } }),
      el('div', { class: 'sheet' }, [
        el('h2', { text: title })
      ].concat(list, [
        el('button', { class: 'btn btn-light', type: 'button', text: t('取消'), onclick: function () { openSheet(null); } })
      ]))
    ]);
  }

  function labelOf(which) {
    var id = picked[which];
    var it = buttonsData && buttonsData[which] && buttonsData[which].filter(function (b) { return b.id === id; })[0];
    return it ? it.label : null;
  }

  function truthCard() {
    if (cardLoading) return el('div', { class: 'truth-card loading', role: 'status' }, [
      el('span', { class: 'spinner' }), el('span', { text: t('查詢中，請稍候幾秒…') })
    ]);
    if (!card) return null;
    if (card.error) return el('div', { class: 'truth-card' }, [el('p', { text: t('暫時無法查詢。請直接掛斷，打給華南確認。') })]);
    var rows = (card.rows || []).map(function (r, i) {
      return el('tr', { class: String(r.verdict || '') }, [
        el('td', { text: r.said || '' }),
        el('td', { text: r.bank || '—' }),
        el('td', {}, [el('span', { class: 'stamp', text: r.label || '', style: 'animation-delay:' + (220 + i * 160) + 'ms' })])
      ]);
    });
    var bad = (card.rows || []).filter(function (r) { return r.verdict === 'CONTRADICTED' || r.verdict === 'RED_FLAG'; }).length;
    var allOk = card.rows && card.rows.length && card.rows.every(function (r) { return r.verdict === 'CONFIRMED'; });
    var summary = bad
      ? el('div', { class: 'truth-summary bad', text: lang === 'en' ? bad + ' of ' + card.rows.length + " don't match Hua Nan's records or are dangerous. Hang up." : '有 ' + bad + ' 項和華南紀錄不符或很危險，請掛斷。' })
      : allOk ? el('div', { class: 'truth-summary ok', text: t('和華南的紀錄相符。') }) : null;
    var fresh = card !== lastCardShown; // animate only the first time this result is shown
    lastCardShown = card;
    return el('div', { class: fresh ? 'truth-card enter' : 'truth-card' }, [
      summary,
      el('table', { class: 'truth-table' }, [
        el('thead', {}, [el('tr', {}, [
          el('th', { text: t('他說') }), el('th', { text: t('華南看到') }), el('th', { text: t('結果') })
        ])]),
        el('tbody', {}, rows)
      ]),
      card.badge ? el('div', { class: 'badge-row' }, [el('span', { class: 'badge', text: card.badge })]) : null
    ]);
  }

  function rerunQuery() {
    var q = lastQuery, seq = ++cardSeq;
    cardLoading = true;
    api('POST', '/api/x30', q.buttons ? { customer_id: CUSTOMER_ID, buttons: q.buttons, lang: lang } : { customer_id: CUSTOMER_ID, text: q.text, live: true, lang: lang })
      .then(function (r) { if (seq === cardSeq) card = r && r.rows ? r : { error: true }; })
      .catch(function () { if (seq === cardSeq) card = { error: true }; })
      .then(function () { if (seq !== cardSeq) return; cardLoading = false; lastKey = ''; render(); });
  }

  function callButtons() {
    return [
      el('button', { class: 'btn btn-white', id: 'btn-callback', type: 'button', text: t('掛斷，打給華南確認'),
        onclick: function () { simDial(t('撥打華南客服（模擬）')); } }),
      el('button', { class: 'btn btn-outline-white', id: 'btn-165', type: 'button', text: t('打 165 反詐騙'),
        onclick: function () { simDial(t('撥打 165（模擬）')); } })
    ];
  }

  function redScreen() {
    loadButtons();
    var whoL = labelOf('who'), wantsL = labelOf('wants');
    var showCard = cardLoading || !!card;
    return el('div', { class: 'full bg-red' }, [
      el('h1', { text: t('✖ 華南系統中，目前沒有專員在和您通話。') }),
      el('p', { text: t('不管對方說他是銀行、警察還是檢察官，都不會叫您操作 ATM、App，或跟您要簡訊驗證碼。') }),
      el('p', { text: t('如果有人事先告訴您「App 變紅色是正常的」，那就是詐騙。') }),
      el('p', { text: t('這不是您的錯，詐騙集團很專業。') }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      showCard ? null : callButtons(),
      el('p', { class: 'ask', text: t('他說了什麼？') }),

      el('div', { class: 'ask-row' }, [
        el('button', { class: 'btn btn-outline-white', id: 'btn-who', type: 'button',
          text: whoL ? t('他說他是：') + whoL : t('他說他是…'), onclick: function () { openSheet('who'); } }),
        el('button', { class: 'btn btn-outline-white', id: 'btn-wants', type: 'button',
          text: wantsL ? t('他要我：') + wantsL : t('他要我…'), onclick: function () { openSheet('wants'); } })
      ]),
      freeTextBox(),
      showCard ? truthCard() : null,
      showCard ? callButtons() : null,
      el('div', { class: 'spacer' }),
      holdToContinue(),
      sheet ? sheetView() : null
    ]);
  }

  // Talking to family and really need the app? Hold 3 s: a short pause, not a wall.
  // A scammer rushing the victim has to wait too; a quick tap does nothing.
  function holdToContinue() {
    var b = el('button', { class: 'btn-hold', id: 'btn-hold-skip', type: 'button' }, [
      el('span', { class: 'btn-hold-fill', 'aria-hidden': 'true' }),
      el('span', { class: 'btn-hold-text', text: t('這通電話和銀行無關？按住 3 秒繼續使用 App') })
    ]);
    function start(e) {
      if (holdTimer) return;
      if (e && e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      if (e) e.preventDefault();
      b.classList.add('holding');
      b.querySelector('.btn-hold-text').textContent = t('繼續按住…');
      holdTimer = setTimeout(function () { holdTimer = null; skipRed = true; lastKey = ''; render(); }, HOLD_TO_SKIP_MS);
    }
    function stop() {
      if (!holdTimer) return;
      clearTimeout(holdTimer); holdTimer = null;
      b.classList.remove('holding');
      b.querySelector('.btn-hold-text').textContent = t('這通電話和銀行無關？按住 3 秒繼續使用 App');
    }
    b.addEventListener('pointerdown', start);
    b.addEventListener('keydown', start);
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(function (ev) { b.addEventListener(ev, stop); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // long-press menu on phones
    return b;
  }

  // ---------- GREEN: simulated push banner (1.5 s) -> green screen ----------
  var BANNER_MS = 1500;
  var greenId = null;       // identity of the current green episode
  var greenBannerDone = false;
  var greenTimer = null;

  function greenKey(s) {
    return String(s.call_id || '') + '|' + String((s.push && s.push.sent_at) || '');
  }

  // Called on every state change: start/stop the banner timer.
  function trackGreen() {
    if (server.screen !== 'GREEN') {
      greenId = null; greenBannerDone = false;
      if (greenTimer) { clearTimeout(greenTimer); greenTimer = null; }
      return;
    }
    var id = greenKey(server);
    if (id !== greenId) {
      greenId = id; greenBannerDone = false;
      if (greenTimer) clearTimeout(greenTimer);
      greenTimer = setTimeout(function () {
        greenTimer = null; greenBannerDone = true; lastKey = ''; render();
      }, BANNER_MS);
    }
  }

  function greenScreen(s) {
    var st = s.staff || {};
    if (!greenBannerDone) {
      return el('div', { class: 'push-stage' }, [
        el('div', { class: 'push-banner', id: 'push-banner' }, [
          el('span', { class: 'sim-tag', text: t('模擬推播') }),
          el('div', { class: 'push-title', text: t('華南行動銀行') }),
          el('div', { text: t('✔ 華南銀行正在和您通話') })
        ])
      ]);
    }
    return el('div', { class: 'full bg-green', id: 'green-screen' }, [
      el('h1', { text: t('✔ 華南銀行正在和您通話') }),
      el('p', { text: t('來電人員：') + (en(st, 'display') || '') + t('（') + (st.badge || '') + t('・') + (en(st, 'dept') || '') + t('）') }),
      el('p', { text: t('來電事由：') + (en(s, 'purpose') || '') }),
      el('div', { class: 'code-label', text: t('確認碼') }),
      el('div', { class: 'big-code', id: 'green-code', text: String(s.code == null ? '' : s.code) }),
      el('p', { text: t('確認碼要由對方唸給您聽。您不用唸任何號碼給任何人。') }),
      el('p', { text: t('他唸不出來？直接掛斷。') }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-outline-white', id: 'btn-green-hangup', type: 'button', text: t('還是不放心？掛斷，自己撥華南官方客服'),
        onclick: function () { simDial(t('先掛斷這通，再撥卡片背面的官方客服電話（模擬）')); } })
    ]);
  }

  // GRAY also shows when 真話卡 has only UNVERIFIABLE rows (R1.7).
  function cardAllUnverifiable() {
    if (!card || !card.rows || !card.rows.length) return false;
    return card.rows.every(function (r) { return r.verdict === 'UNVERIFIABLE'; });
  }

  // ---------- 模擬簡訊 (R5): staff console publishes the otp response via localStorage ----------
  var SMS_KEY = 'huanan_sms';
  var ACTION_LABEL = { // fallback only; sms.action_label from the otp response wins
    CARD_BIND_WALLET: '綁定新手機', TRANSFER_OVER_LIMIT: '大額轉帳', ADD_PAYEE: '新增約定帳戶',
    NEW_DEVICE_LOGIN: '新裝置登入', CHANGE_PHONE: '變更手機號碼'
  };
  var lastEpoch = null;
  var sms = null;           // {sms_text, chars, segments, app_text, held, action_label, action_code}
  var smsShown = false;
  var smsFresh = false;

  function loadSms(raw) {
    try { sms = raw ? JSON.parse(raw) : null; } catch (e) { sms = null; }
    if (sms && !sms.sms_text) sms = null;
    smsShown = !!sms;
    smsFresh = smsShown; // play the entrance once, not on every re-render
    lastKey = '';
    render();
  }
  window.addEventListener('storage', function (e) {
    if (e.key === SMS_KEY) loadSms(e.newValue);
  });
  try { loadSms(localStorage.getItem(SMS_KEY)); } catch (e) {}

  function smsBanner() {
    if (!sms || !smsShown) return null;
    var cls = smsFresh ? 'sms-banner enter' : 'sms-banner';
    smsFresh = false;
    return el('div', { class: cls, id: 'sms-banner', role: 'alert' }, [
      el('span', { class: 'sim-tag', text: t('模擬簡訊') }),
      el('div', { class: 'sms-from', text: '68008 · ' + t('簡訊') }), // Hua Nan's real SMS short code since Aug 2025
      el('div', { class: 'sms-text', text: sms.sms_text }),
      sms.app_text ? el('div', { class: 'sms-app', text: en(sms, 'app_text') }) : null,
      server.hold ? el('div', { class: 'sms-hold', text: t('這筆交易已暫停 30 分鐘，您不用做任何事。') }) : null,
      el('button', { class: 'sms-close', type: 'button', text: t('關閉'),
        onclick: function () { smsShown = false; lastKey = ''; render(); } })
    ]);
  }

  function holdScreen(s) {
    var h = s.hold || {};
    var label = (sms && en(sms, 'action_label')) || (lang === 'en' ? '' : ACTION_LABEL[h.action_code]) || t('這項操作');
    return el('div', { class: 'full bg-red', id: 'hold-screen' }, [
      el('h1', { text: t('這筆「') + label + t('」已暫停 30 分鐘。') }),
      el('p', { text: t('因為您正在通話中，而華南沒有人在跟您通話。') }),
      el('p', { text: t('如果是您本人要操作，請掛斷後打給華南解除。') }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: t('掛斷，打給華南確認'),
        onclick: function () { simDial(t('撥打華南客服（模擬）')); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: t('打 165 反詐騙'),
        onclick: function () { simDial(t('撥打 165（模擬）')); } })
    ]);
  }

  // State machine registry: screen name -> renderer.
  var SCREENS = {
    NONE: homeScreen,
    GRAY: grayScreen,
    RED: redScreen,
    GREEN: greenScreen,
    HOLD: holdScreen,
    NOCALL: noCallScreen
  };

  // ---------- actions ----------
  function askDidCall() {
    fetchState().then(function (s) {
      server = s;
      trackGreen();
      // Never GREEN: RED if the server says RED, otherwise GRAY.
      // Hua Nan's own call log is the source of truth: no CTI call and no vendor call -> a clear "no".
      override = s.screen === 'RED' ? null : (s.vendor_call ? 'GRAY' : 'NOCALL');
      dialMsg = '';
      lastKey = '';
      render();
    }).catch(function () {
      override = 'GRAY'; // backend down -> fail-safe GRAY
      lastKey = '';
      render();
    });
  }

  function goHome() { skipRed = false; sheet = null; picked = { who: null, wants: null }; card = null; cardLoading = false; cardSeq++; override = null; dialMsg = ''; lastKey = ''; render(); }

  // ---------- render / poll ----------
  function currentScreen() {
    // Local GRAY override only applies while the server has nothing to show.
    if (server.screen === 'RED' && server.hold) return 'HOLD'; // hold overrides RED (even after hold-to-continue)
    if (skipRed && server.screen === 'RED') return 'NONE';    // customer chose to keep using the app during this call
    if (override && server.screen === 'NONE') return override;
    if (server.screen === 'RED' && !cardLoading && cardAllUnverifiable()) return 'GRAY';
    return server.screen || 'NONE';
  }

  // Replace the leading text glyphs ✖ ✔ ● (from the screen copy) with one line-icon set.
  var STATUS_ICONS = {
    '✖': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    '✔': '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/>',
    '●': '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>'
  };
  function decorateStatusIcons(scope) {
    scope.querySelectorAll('h1, .push-banner > div:last-child').forEach(function (n) {
      var txt = n.textContent, ch = txt.charAt(0);
      if (!STATUS_ICONS[ch]) return;
      n.textContent = txt.slice(1).replace(/^\s+/, '');
      var ic = document.createElement('span');
      ic.className = 'status-icon';
      ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + STATUS_ICONS[ch] + '</svg>';
      n.insertBefore(ic, n.firstChild);
    });
  }

  var lastScreenName = null, lastCardShown = null;
  function render() {
    var name = currentScreen();
    var key = JSON.stringify([lang, name, skipRed, server, dialMsg, sheet, picked, !!buttonsData, card, cardLoading, greenBannerDone, freeHint, sms, smsShown]);
    if (key === lastKey) return;
    lastKey = key;
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } // screen is being rebuilt: an unfinished hold does not count
    var make = SCREENS[name] || SCREENS.NONE;
    root.textContent = '';
    var screenEl = make(server);
    if (name !== lastScreenName) screenEl.classList.add('screen-enter'); // soft cross-fade when the screen changes
    lastScreenName = name;
    root.appendChild(screenEl);
    var banner = smsBanner();
    if (banner) root.appendChild(banner);
    decorateStatusIcons(root);
    var tag = document.querySelector('.sim-tag-corner');
    if (tag) tag.textContent = t('模擬資料');
    root.appendChild(el('button', { class: 'lang-toggle', type: 'button', 'aria-label': 'Language',
      text: lang === 'en' ? '中文' : 'EN', onclick: function () { setLang(lang === 'en' ? 'zh' : 'en'); } }));
  }

  function poll() {
    if (toggleBusy) return Promise.resolve();
    return fetchState().then(function (s) {
      // 重設 Demo on the console bumps epoch: drop every bit of local demo state, incl. the SMS in localStorage.
      if (lastEpoch !== null && s.epoch !== lastEpoch) {
        try { localStorage.removeItem(SMS_KEY); } catch (e) {}
        sms = null; smsShown = false; greenBannerDone = false;
        goHome();
      }
      lastEpoch = s.epoch;
      if (s.screen !== 'NONE') override = null;
      if (!s.in_call || s.screen !== 'RED') skipRed = false; // call ended or a real Hua Nan call: the choice expires
      server = s;
      trackGreen();
      render();
    }).catch(function () {
      // backend unreachable: keep last view; fail-safe GRAY if we were on home
      if (server.screen === 'NONE') { override = 'GRAY'; }
      render();
    });
  }

  window.PhoneApp = { SCREENS: SCREENS, el: el, api: api, getState: function () { return server; } };

  render();
  poll();
  setInterval(poll, POLL_MS);
})();


