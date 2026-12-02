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
    (children || []).forEach(function (c) {
      if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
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
        el('small', { text: '陳阿嬤，您好' })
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
        el('label', { class: 'sim-toggle', style: 'margin-top:14px' }, [
          el('span', { text: '通話中（模擬）' }),
          toggle
        ]),
        el('div', { class: 'footer-rule', style: 'margin-top:10px', text: '華南打給您，App 一定先跳通知。沒跳，就掛斷回撥。' })
      ])
    ]);
  }

  function grayScreen() {
    return el('div', { class: 'full bg-gray' }, [
      el('h1', { text: '● 無法確認這通電話' }),
      el('p', { text: '華南無法確認其他機關或其他銀行的案件。' }),
      el('p', { text: '但不管是誰，都不會在電話中要您轉帳或唸驗證碼。' }),
      el('div', { class: 'spacer' }),
      dialMsg ? el('div', { class: 'dial', text: dialMsg }) : null,
      el('button', { class: 'btn btn-white', type: 'button', text: '掛斷，用 App 回撥華南',
        onclick: function () { simDial('撥打華南客服（模擬）'); } }),
      el('button', { class: 'btn btn-outline-white', type: 'button', text: '打 165',
        onclick: function () { simDial('撥打 165（模擬）'); } }),
      server.screen === 'NONE'
        ? el('button', { class: 'btn btn-outline-white', type: 'button', text: '回首頁', onclick: goHome })
        : null
    ]);
  }

  // Placeholders until tasks 3 and 5 replace them.
  function placeholder(name, cls) {
    return el('div', { class: 'full ' + cls }, [
      el('h1', { text: name + '（尚未實作）' })
    ]);
  }

  // State machine registry: screen name -> renderer. Tasks 3/5 overwrite RED/GREEN.
  var SCREENS = {
    NONE: homeScreen,
    GRAY: grayScreen,
    RED: function () { return placeholder('RED', 'bg-red'); },
    GREEN: function () { return placeholder('GREEN', 'bg-green'); }
  };

  // ---------- actions ----------
  function askDidCall() {
    fetchState().then(function (s) {
      server = s;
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

  function goHome() { override = null; dialMsg = ''; lastKey = ''; render(); }

  // ---------- render / poll ----------
  function currentScreen() {
    // Local GRAY override only applies while the server has nothing to show.
    if (override && server.screen === 'NONE') return override;
    return server.screen || 'NONE';
  }

  function render() {
    var name = currentScreen();
    var key = JSON.stringify([name, server, dialMsg]);
    if (key === lastKey) return;
    lastKey = key;
    var make = SCREENS[name] || SCREENS.NONE;
    root.textContent = '';
    root.appendChild(make(server));
  }

  function poll() {
    if (toggleBusy) return Promise.resolve();
    return fetchState().then(function (s) {
      if (s.screen !== 'NONE') override = null;
      server = s;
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
