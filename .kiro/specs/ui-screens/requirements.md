# Requirements — UI screens (staff console + phone app)

Owner: **Kiro** (driven by a teammate). Backend is DONE and tested (`npm run smoke`, 16/16). Do not change `server.js` or `lib/` — if the API is missing something, write it in `NOTES-for-backend.md` instead.

## R1 Phone app page `public/app.html`
1. Phone frame 390×844 on the right half of a laptop screen; zoom-friendly (readable from 1.5 m at 125%). Traditional Chinese only, system font stack `"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif` (no font download, no CDN).
2. Polls `GET /api/app/state?customer_id=C001` every 1 s.
3. Home screen when `screen=NONE`: Hua Nan-style home (generic bank look — **no real Hua Nan logo**), plus button 「華南有打給我嗎？」 which can only lead to RED or GRAY, never GREEN.
4. A visible toggle 「通話中」 (simulated call state) that calls `POST /api/device/call-state {customer_id, in_call}`. Label it 模擬 (simulated).
5. **RED interstitial** appears automatically when `screen=RED` (no tap needed). Exact copy from design doc §5 (red screen). Buttons: primary 「掛斷，打給華南確認」, secondary 「打 165 反詐騙」, then 「他說了什麼？」 with [他說他是…] [他要我…].
6. **GREEN** when `screen=GREEN`: first show a simulated push banner labelled 模擬推播, then the green screen with `staff.display`, `staff.badge`, `staff.dept`, `purpose`, big `code`, and the text 「請『他唸給您聽』。您不用唸任何號碼給任何人。他唸不出來？直接掛斷。」 Button 「掛斷，改打華南客服」.
7. **GRAY** when `screen=GRAY` (or 真話卡 only has UNVERIFIABLE rows): copy from design doc §5 gray screen.
8. Every screen shows a small 模擬資料 tag.

## R2 2-tap buttons → 真話卡
1. Load options from `GET /api/x30/buttons` → `{who:[{id,label}], wants:[{id,label}]}`.
2. [他說他是…] opens the `who` list, [他要我…] opens the `wants` list. One tap each. User may pick one from each.
3. `POST /api/x30 {customer_id:"C001", buttons:[ids...]}` → render 真話卡.

## R3 真話卡 (Truth Card) component
1. Table with columns 他說 / 華南看到 / 結果 from `rows[]` (`said`, `bank`, `label`, `verdict`).
2. Row colour by `verdict`: CONTRADICTED & RED_FLAG = red, UNVERIFIABLE = gray, CONFIRMED = green.
3. Bottom badge shows `badge` exactly as returned (e.g. `AI 擷取 · 2.6s`, `AI · 快取`, `規則備援`, `按鈕`). Never fake it.
4. Under the card: the same two call-back buttons as the red screen.

## R4 Free-text X30 box (for SMS/LINE text, grandchildren, judges)
1. Textarea 「貼上對方說的話或收到的訊息」 + button 「查真話」 → `POST /api/x30 {customer_id, text, live:true}` → 真話卡. Show a spinner; requests can take ~3 s.
2. If response has `ai_error`, still show the card (it used rules) — badge already says 規則備援.

## R5 Simulated SMS (P1)
1. `POST /api/otp/request {customer_id, action_code, params}` returns `{sms_text, chars, segments, app_text, held, hold, action_label}`.
2. Show the SMS as a notification preview in the phone frame labelled 模擬簡訊.
3. If `held=true`, show the hold screen (design doc §5 「這筆『{action_label}』已暫停 30 分鐘…」).

## R6 Staff console `public/staff.html` (left half of the screen)
1. Title 「華南客服 Console（模擬）」.
2. Button 「撥出」 → `POST /api/calls/start {customer_id:"C001", staff_id:"S017", purpose:"信用卡到期換卡"}`; show returned `spoken_code` big so the presenter can read it aloud. Button 「掛斷」 → `POST /api/calls/{call_id}/end`.
3. Scam-SMS triggers: 「觸發簡訊：轉帳 NT$29,985」 → otp request `TRANSFER_OVER_LIMIT {amount:29985}`; 「觸發簡訊：綁定 Apple Pay」 → `CARD_BIND_WALLET {wallet:"Apple Pay"}`. Show `chars`/`segments` counter.
4. Small status from `GET /api/health` (demo_mode, bedrock_configured, model).
5. 「重設 Demo」 button → `POST /api/reset` and also turns 通話中 off.

## Non-goals
No login, no React, no build step, no external CDNs, no real bank branding, no real data.
