/* Phone app state machine — 華南說真話 demo (simulated data only).
 * poll /api/app/state every 1 s; render by screen name.
 * Later tasks: register RED / GREEN renderers in SCREENS (and extend GRAY). */
(function () {
  'use strict';

  var CUSTOMER_ID = 'C001';
  var POLL_MS = 1000;

  var root = document.getElementById('screen');
  var server = { screen: 'NONE', in_call: false }; // last server state
  var override = null;      // local screen forced by 「華南有打給我嗎？」 (only 'GRAY' or 'RED'; never GREEN)
  var dialMsg = '';         // simulated dial notice
  var lastKey = '';         // avoid re-rendering identical state (keeps focus/clicks stable)
  var toggleBusy = false;

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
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

    return el('div', { class: 'home' }, [
      el('div', { class: 'topbar' }, [
        '華南行動銀行',
        el('small', { text: '帳戶總覽' })
      ]),
      el('div', { class: 'content' }, [
        el('div', { class: 'card' }, [
          el('div', { class: 'label', text: '活期存款餘額' }),
          el('div', { class: 'amount', text: 'NT$ 128,560' })
        ]),
        el('div', { class: 'grid' }, [
          el('div', { class: 'tile', text: '轉帳' }),
          el('div', { class: 'tile', text: '帳戶明細' }),
          el('div', { class: 'tile', text: '信用卡' }),
          el('div', { class: 'tile', text: '繳費' })
        ]),
        el('button', { class: 'btn btn-primary', id: 'btn-did-call', type: 'button', text: '華南有打給我嗎？', onclick: askDidCall }),
        el('label', { class: 'sim-toggle', style: 'margin-top:16px' }, [
          el('span', { text: '通話中（模擬）' }),
          toggle
        ]),
        el('div', { class: 'footer-rule', style: 'margin-top:8px', text: '華南打給您，App 一定先跳通知。沒跳，就掛斷回撥。' })
      ])
    ]);
  }

  function grayScreen() {
    return el('div', { class: 'full bg-gray' }, [
      el('h1', { text: '● 無法確認這通電話' }),
      el('p', { text: '華南無法確認其他機關或其他銀行的案件。' }),
      el('p', { text: '但不管是誰，都不會在電話中要您轉帳或唸驗證碼。' }),
      server.screen === 'RED' && cardAllUnverifiable() ? truthCard() : null,
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: '掛斷，用 App 回撥華南',
        onclick: function () { simDial('撥打華南客服（模擬）'); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: '打 165',
        onclick: function () { simDial('撥打 165（模擬）'); } }),
      server.screen === 'NONE'
        ? el('button', { class: 'btn btn-outline-white', type: 'button', text: '回首頁', onclick: goHome })
        : null,
      server.screen === 'RED' && cardAllUnverifiable()
        ? el('button', { class: 'btn btn-outline-white', type: 'button', text: '重新選擇',
            onclick: function () { sheet = null; picked = { who: null, wants: null }; card = null; cardSeq++; lastKey = ''; render(); } })
        : null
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
    api('GET', '/api/x30/buttons').then(function (b) { buttonsData = b; lastKey = ''; render(); })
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
    api('POST', '/api/x30', { customer_id: CUSTOMER_ID, buttons: ids })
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
    if (!text) { freeHint = '請先貼上或輸入對方說的話。'; lastKey = ''; render(); return; }
    if (cardLoading) return;
    freeHint = '';
    sheet = null;
    var seq = ++cardSeq;
    card = null;
    cardLoading = true;
    api('POST', '/api/x30', { customer_id: CUSTOMER_ID, text: text, live: true })
      .then(function (r) { if (seq !== cardSeq) return; card = r && r.rows ? r : { error: true }; })
      .catch(function () { if (seq === cardSeq) card = { error: true }; })
      .then(function () { if (seq !== cardSeq) return; cardLoading = false; window.PhoneApp.lastX30 = card; lastKey = ''; render(); });
    lastKey = '';
    render();
  }

  function freeTextBox() {
    var ta = el('textarea', { id: 'free-text', rows: '3', placeholder: '例如：對方說我的帳戶有問題，要我配合操作…' });
    ta.value = freeText;
    ta.addEventListener('input', function () { freeText = ta.value; });
    var btn = el('button', { class: 'btn btn-white', id: 'btn-ask-text', type: 'button',
      text: cardLoading ? '查詢中…' : '查真話', onclick: askText });
    if (cardLoading) btn.disabled = true;
    return el('div', { class: 'free-box' }, [
      el('label', { for: 'free-text', text: '貼上對方說的話或收到的訊息' }),
      ta,
      freeHint ? el('div', { class: 'free-hint', text: freeHint }) : null,
      btn
    ]);
  }

  function sheetView() {
    var items = (buttonsData && buttonsData[sheet]) || [];
    var title = sheet === 'who' ? '他說他是…' : '他要我…';
    var list = items.length
      ? items.map(function (b) {
          return el('button', { class: 'btn btn-white sheet-opt', type: 'button', text: b.label,
            onclick: function () { pick(sheet, b.id); } });
        })
      : [el('p', { text: '載入中…' })];
    return el('div', { class: 'sheet-wrap' }, [
      el('div', { class: 'sheet-backdrop', onclick: function () { openSheet(null); } }),
      el('div', { class: 'sheet' }, [
        el('h2', { text: title })
      ].concat(list, [
        el('button', { class: 'btn btn-light', type: 'button', text: '取消', onclick: function () { openSheet(null); } })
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
      el('span', { class: 'spinner' }), el('span', { text: '查詢中，請稍候幾秒…' })
    ]);
    if (!card) return null;
    if (card.error) return el('div', { class: 'truth-card' }, [el('p', { text: '暫時無法查詢。請直接掛斷，打給華南確認。' })]);
    var rows = (card.rows || []).map(function (r) {
      return el('tr', { class: String(r.verdict || '') }, [
        el('td', { text: r.said || '' }),
        el('td', { text: r.bank || '—' }),
        el('td', {}, [el('span', { class: 'stamp', text: r.label || '' })])
      ]);
    });
    return el('div', { class: 'truth-card' }, [
      el('table', { class: 'truth-table' }, [
        el('thead', {}, [el('tr', {}, [
          el('th', { text: '他說' }), el('th', { text: '華南看到' }), el('th', { text: '結果' })
        ])]),
        el('tbody', {}, rows)
      ]),
      card.badge ? el('div', { class: 'badge-row' }, [el('span', { class: 'badge', text: card.badge })]) : null
    ]);
  }

  function callButtons() {
    return [
      el('button', { class: 'btn btn-white', id: 'btn-callback', type: 'button', text: '掛斷，打給華南確認',
        onclick: function () { simDial('撥打華南客服（模擬）'); } }),
      el('button', { class: 'btn btn-outline-white', id: 'btn-165', type: 'button', text: '打 165 反詐騙',
        onclick: function () { simDial('撥打 165（模擬）'); } })
    ];
  }

  function redScreen() {
    loadButtons();
    var whoL = labelOf('who'), wantsL = labelOf('wants');
    var showCard = cardLoading || !!card;
    return el('div', { class: 'full bg-red' }, [
      el('h1', { text: '✖ 華南系統中，目前沒有專員在和您通話。' }),
      el('p', { text: '不管對方說他是銀行、警察還是檢察官，都不會叫您操作 ATM、App，或跟您要簡訊號碼。' }),
      el('p', { text: '有人先告訴您「App 會顯示紅色是正常的」＝ 詐騙。' }),
      el('p', { text: '這不是您的錯，騙子很專業。' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      showCard ? null : callButtons(),
      el('p', { class: 'ask', text: '他說了什麼？' }),

      el('div', { class: 'ask-row' }, [
        el('button', { class: 'btn btn-outline-white', id: 'btn-who', type: 'button',
          text: whoL ? '他說他是：' + whoL : '他說他是…', onclick: function () { openSheet('who'); } }),
        el('button', { class: 'btn btn-outline-white', id: 'btn-wants', type: 'button',
          text: wantsL ? '他要我：' + wantsL : '他要我…', onclick: function () { openSheet('wants'); } })
      ]),
      freeTextBox(),
      showCard ? truthCard() : null,
      showCard ? callButtons() : null,
      el('div', { class: 'spacer' }),
      sheet ? sheetView() : null
    ]);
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
          el('span', { class: 'sim-tag', text: '模擬推播' }),
          el('div', { class: 'push-title', text: '華南行動銀行' }),
          el('div', { text: '✔ 華南銀行正在和您通話' })
        ])
      ]);
    }
    return el('div', { class: 'full bg-green', id: 'green-screen' }, [
      el('h1', { text: '✔ 華南銀行正在和您通話' }),
      el('p', { text: '專員：' + (st.display || '') + '（' + (st.badge || '') + '・' + (st.dept || '') + '）' }),
      el('p', { text: '來電事由：' + (s.purpose || '') }),
      el('div', { class: 'code-label', text: '確認碼' }),
      el('div', { class: 'big-code', id: 'green-code', text: String(s.code == null ? '' : s.code) }),
      el('p', { text: '請「他唸給您聽」。您不用唸任何號碼給任何人。' }),
      el('p', { text: '他唸不出來？直接掛斷。' }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', id: 'btn-green-hangup', type: 'button', text: '掛斷，改打華南客服',
        onclick: function () { simDial('撥打華南客服（模擬）'); } })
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
      el('span', { class: 'sim-tag', text: '模擬簡訊' }),
      el('div', { class: 'sms-from', text: '簡訊' }),
      el('div', { class: 'sms-text', text: sms.sms_text }),
      sms.app_text ? el('div', { class: 'sms-app', text: sms.app_text }) : null,
      el('button', { class: 'btn btn-light', type: 'button', text: '關閉',
        onclick: function () { smsShown = false; lastKey = ''; render(); } })
    ]);
  }

  function holdScreen(s) {
    var h = s.hold || {};
    var label = (sms && sms.action_label) || ACTION_LABEL[h.action_code] || '這項操作';
    return el('div', { class: 'full bg-red', id: 'hold-screen' }, [
      el('h1', { text: '這筆「' + label + '」已暫停 30 分鐘。' }),
      el('p', { text: '因為您正在通話中，而華南沒有人在跟您通話。' }),
      el('p', { text: '如果是您本人要操作，請掛斷後打給華南解除。' }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: '掛斷，打給華南確認',
        onclick: function () { simDial('撥打華南客服（模擬）'); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: '打 165 反詐騙',
        onclick: function () { simDial('撥打 165（模擬）'); } })
    ]);
  }

  // State machine registry: screen name -> renderer.
  var SCREENS = {
    NONE: homeScreen,
    GRAY: grayScreen,
    RED: redScreen,
    GREEN: greenScreen,
    HOLD: holdScreen
  };

  // ---------- actions ----------
  function askDidCall() {
    fetchState().then(function (s) {
      server = s;
      trackGreen();
      // Never GREEN: RED if the server says RED, otherwise GRAY.
      override = s.screen === 'RED' ? null : 'GRAY';
      dialMsg = '';
      lastKey = '';
      render();
    }).catch(function () {
      override = 'GRAY'; // backend down -> fail-safe GRAY
      lastKey = '';
      render();
    });
  }

  function goHome() { sheet = null; picked = { who: null, wants: null }; card = null; cardLoading = false; cardSeq++; override = null; dialMsg = ''; lastKey = ''; render(); }

  // ---------- render / poll ----------
  function currentScreen() {
    // Local GRAY override only applies while the server has nothing to show.
    if (server.screen === 'RED' && server.hold) return 'HOLD'; // hold overrides RED
    if (override && server.screen === 'NONE') return override;
    if (server.screen === 'RED' && !cardLoading && cardAllUnverifiable()) return 'GRAY';
    return server.screen || 'NONE';
  }

  function render() {
    var name = currentScreen();
    var key = JSON.stringify([name, server, dialMsg, sheet, picked, !!buttonsData, card, cardLoading, greenBannerDone, freeHint, sms, smsShown]);
    if (key === lastKey) return;
    lastKey = key;
    var make = SCREENS[name] || SCREENS.NONE;
    root.textContent = '';
    root.appendChild(make(server));
    var banner = smsBanner();
    if (banner) root.appendChild(banner);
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


