# Design — UI screens

## Files
```
public/
  app.html      phone (right)      — plain HTML + <script src="app.js">
  app.js
  staff.html    console (left)     — plain HTML + <script src="staff.js">
  staff.js
  shared.css    colours, fonts, 真話卡 table
  (no fonts/ folder — use system font stack "Microsoft JhengHei", "PingFang TC", sans-serif)
  index.html    two iframes side by side: staff.html | app.html  (the demo page)
```
Server already serves `public/` statically: `npm start` → http://localhost:3000/index.html

## API contract (backend is done — use exactly this)
| Call | Response (key fields) |
|---|---|
| `GET /api/app/state?customer_id=C001` | `{screen:"NONE"|"RED"|"GREEN"|"GRAY", in_call, call_id?, staff?:{display,badge,dept}, purpose?, code?, push?:{sent_at,simulated}, hold?}` |
| `POST /api/device/call-state {customer_id,in_call}` | device state |
| `GET /api/x30/buttons` | `{who:[{id,label,said}], wants:[{id,label,said}]}` |
| `POST /api/x30 {customer_id, buttons:[id]}` or `{customer_id, text, live:true}` | `{rows:[{kind,type,said,bank,verdict,label}], badge, source, ms, ai_error?}` |
| `POST /api/calls/start {customer_id,staff_id,purpose}` | `{call_id, spoken_code, ...}` |
| `POST /api/calls/:id/end` | call |
| `POST /api/otp/request {customer_id,action_code,params}` | `{otp_id, sms_text, chars, segments, app_text, held, hold, action_label}` |
| `POST /api/reset` · `GET /api/health` | ok / status |

## Visual rules
- Colours: red `#C62828`, green `#2E7D32`, gray `#616161`, text on white ≥ 4.5:1 contrast. Big type (body ≥ 20px in the phone).
- The red screen's first line is the system fact (「華南系統中，目前沒有專員在和您通話。」), not 這是詐騙.
- Tone: calm and respectful to elderly users — the persona is 陳阿嬤 (72). Never make her look stupid.
- Simulation labels (模擬推播 / 模擬簡訊 / 模擬資料) always visible.
- No real Hua Nan logo or trademarked assets.

## State machine (app.js)
```
poll state every 1000ms
NONE  -> home
RED   -> red interstitial (auto)          ; buttons -> 真話卡
GREEN -> push banner (1.5s) -> green screen
GRAY  -> gray screen
hold present -> hold screen overrides RED
```
