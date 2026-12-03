(function () {
  var CUSTOMER = "C001";
  var callId = null;
  var $ = function (id) { return document.getElementById(id); };

  // zh (default) / en — shares the setting with the phone via localStorage
  var LANG_KEY = "huanan_lang";
  var lang = "zh";
  try { lang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "zh"; } catch (e) {}
  var EN = {
    "模擬資料": "Simulated data", "華南客服 Console（模擬）": "Hua Nan call center console (simulated)",
    "客戶：陳阿嬤（C001）　專員：林專員（#A12）　事由：信用卡到期換卡": "Customer: Mrs. Chen (C001) · Officer: Lin (#A12) · Reason: replacing an expiring credit card",
    "撥出": "Call out", "掛斷": "Hang up", "通話中（模擬）": "On the call (simulated)",
    "請對客戶唸出此通話確認碼（模擬）": "Read this code to the customer (simulated)",
    "詐騙簡訊情境（模擬）": "Scam SMS scenarios (simulated)",
    "觸發簡訊：轉帳 NT$29,985": "Send SMS: transfer NT$29,985", "觸發簡訊：綁定 Apple Pay": "Send SMS: link Apple Pay",
    "重設 Demo": "Reset demo", "狀態讀取失敗": "Could not read status", "已重設（模擬）": "Reset (simulated)",
    "撥出失敗：": "Call failed: ", "掛斷失敗：": "Hang-up failed: ", "重設失敗：": "Reset failed: ", "觸發簡訊失敗：": "SMS failed: ",
    "AI 連線正常": "AI connected", "AI 離線 · 使用規則備援": "AI offline · using rule fallback",
    "客戶手機：通話中（模擬）": "Customer's phone: on a call (simulated)",
    " 字 / ": " chars / ", " 則簡訊": " SMS segment(s)", "（已暫停：通話中且無華南來電）": " (on hold: on a call and no Hua Nan call)"
  };
  function t(zh) { return lang === "en" && EN[zh] != null ? EN[zh] : zh; }
  var STATIC = { "t-sim": "模擬資料", "t-title": "華南客服 Console（模擬）", "t-call": "客戶：陳阿嬤（C001）　專員：林專員（#A12）　事由：信用卡到期換卡",
    "btn-call": "撥出", "btn-end": "掛斷", "code-label": "請對客戶唸出此通話確認碼（模擬）", "t-sms": "詐騙簡訊情境（模擬）",
    "t-incall": "客戶手機：通話中（模擬）",
    "btn-sms-transfer": "觸發簡訊：轉帳 NT$29,985", "btn-sms-wallet": "觸發簡訊：綁定 Apple Pay", "btn-reset": "重設 Demo" };
  function applyLang() {
    Object.keys(STATIC).forEach(function (id) { if ($(id)) $(id).textContent = t(STATIC[id]); });
    $("btn-lang").textContent = lang === "en" ? "中文" : "EN";
    document.documentElement.lang = lang === "en" ? "en" : "zh-Hant";
    if ($("call-info").textContent) $("call-info").textContent = t("通話中（模擬）");
  }
  function setLang(next) { lang = next; try { localStorage.setItem(LANG_KEY, lang); } catch (e) {} applyLang(); }
  window.addEventListener("storage", function (e) { if (e.key === LANG_KEY) { lang = e.newValue === "en" ? "en" : "zh"; applyLang(); } });

  function api(method, url, body) {
    return fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || ("HTTP " + r.status));
        return j;
      });
    });
  }

  function msg(t) { $("msg").textContent = t || ""; }

  function showCall(active, code) {
    $("btn-call").disabled = active;
    $("btn-end").disabled = !active;
    $("code-box").style.display = active && code ? "block" : "none";
    $("code").textContent = code || "";
    $("call-info").textContent = active ? t("通話中（模擬）") : "";
  }

  // Quiet status dot for the audience; full details stay in the tooltip for the team.
  function loadHealth() {
    api("GET", "/api/health").then(function (h) {
      var ai = h.bedrock_configured && h.demo_mode !== "offline";
      $("health").className = ai ? "ok" : "warn";
      $("health").textContent = ai ? t("AI 連線正常") : t("AI 離線 · 使用規則備援");
      $("health").title = "demo_mode: " + h.demo_mode + " | bedrock_configured: " + h.bedrock_configured + " | model: " + (h.model || "-");
    }).catch(function () { $("health").className = "warn"; $("health").textContent = t("狀態讀取失敗"); });
  }

  // Customer phone "in a call" switch (simulated OS call state) lives on the console, not on 陳阿嬤's screen.
  var callToggle = $("in-call");
  callToggle.onchange = function () {
    api("POST", "/api/device/call-state", { customer_id: CUSTOMER, in_call: callToggle.checked })
      .catch(function (e) { msg(e.message); });
  };
  function syncCallState() {
    api("GET", "/api/app/state?customer_id=" + CUSTOMER).then(function (s) {
      if (document.activeElement !== callToggle) callToggle.checked = !!s.in_call;
    }).catch(function () {});
  }
  setInterval(syncCallState, 1000);

  $("btn-call").onclick = function () {
    msg("");
    api("POST", "/api/calls/start", { customer_id: CUSTOMER, staff_id: "S017", purpose: "信用卡到期換卡" })
      .then(function (c) {
        callId = c.call_id;
        showCall(true, c.spoken_code);
      }).catch(function (e) { msg(t("撥出失敗：") + e.message); });
  };

  $("btn-end").onclick = function () {
    if (!callId) return;
    msg("");
    api("POST", "/api/calls/" + encodeURIComponent(callId) + "/end")
      .then(function () { callId = null; showCall(false); })
      .catch(function (e) { msg(t("掛斷失敗：") + e.message); });
  };

  $("btn-reset").onclick = function () {
    msg("");
    api("POST", "/api/reset")
      .then(function () {
        return api("POST", "/api/device/call-state", { customer_id: CUSTOMER, in_call: false });
      })
      .then(function () {
        try { localStorage.removeItem("huanan_sms"); } catch (e) {}
        $("sms-info").textContent = "";
        callId = null; showCall(false); msg(t("已重設（模擬）")); $("msg").className = "c-green"; })
      .catch(function (e) { $("msg").className = "c-red"; msg(t("重設失敗：") + e.message); });
  };

  // ---------- SMS triggers (R6.3) ----------
  // The phone (app.html, same origin iframe) learns about the SMS through localStorage 'storage' events.
  function triggerSms(action_code, params) {
    msg("");
    api("POST", "/api/otp/request", { customer_id: CUSTOMER, action_code: action_code, params: params })
      .then(function (r) {
        r.action_code = action_code;
        try { localStorage.setItem("huanan_sms", JSON.stringify(r)); } catch (e) {}
        $("sms-info").innerHTML = "";
        var c = document.createElement("div");
        c.className = "counter";
        c.textContent = r.chars + t(" 字 / ") + r.segments + t(" 則簡訊") + (r.held ? t("（已暫停：通話中且無華南來電）") : "");
        var body = document.createElement("div"); // not "t": that would shadow t()
        body.textContent = r.sms_text;
        $("sms-info").appendChild(c);
        $("sms-info").appendChild(body);
      })
      .catch(function (e) { $("msg").className = "c-red"; msg(t("觸發簡訊失敗：") + e.message); });
  }

  $("btn-sms-transfer").onclick = function () { triggerSms("TRANSFER_OVER_LIMIT", { amount: 29985 }); };
  $("btn-sms-wallet").onclick = function () { triggerSms("CARD_BIND_WALLET", { wallet: "Apple Pay" }); };

  $("btn-lang").onclick = function () { setLang(lang === "en" ? "zh" : "en"); };
  applyLang();
  showCall(false);
  loadHealth();
  syncCallState();
})();
