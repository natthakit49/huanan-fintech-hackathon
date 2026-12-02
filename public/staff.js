(function () {
  var CUSTOMER = "C001";
  var callId = null;
  var $ = function (id) { return document.getElementById(id); };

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
    $("call-info").textContent = active ? "通話中（模擬）" : "";
  }

  function loadHealth() {
    api("GET", "/api/health").then(function (h) {
      $("health").textContent = "demo_mode: " + h.demo_mode +
        " ｜ bedrock_configured: " + h.bedrock_configured +
        " ｜ model: " + (h.model || "-");
    }).catch(function () { $("health").textContent = "狀態讀取失敗"; });
  }

  $("btn-call").onclick = function () {
    msg("");
    api("POST", "/api/calls/start", { customer_id: CUSTOMER, staff_id: "S017", purpose: "信用卡到期換卡" })
      .then(function (c) {
        callId = c.call_id;
        showCall(true, c.spoken_code);
      }).catch(function (e) { msg("撥出失敗：" + e.message); });
  };

  $("btn-end").onclick = function () {
    if (!callId) return;
    msg("");
    api("POST", "/api/calls/" + encodeURIComponent(callId) + "/end")
      .then(function () { callId = null; showCall(false); })
      .catch(function (e) { msg("掛斷失敗：" + e.message); });
  };

  $("btn-reset").onclick = function () {
    msg("");
    api("POST", "/api/reset")
      .then(function () {
        return api("POST", "/api/device/call-state", { customer_id: CUSTOMER, in_call: false });
      })
      .then(function () { callId = null; showCall(false); msg("已重設（模擬）"); $("msg").className = "c-green"; })
      .catch(function (e) { $("msg").className = "c-red"; msg("重設失敗：" + e.message); });
  };

  showCall(false);
  loadHealth();
})();
