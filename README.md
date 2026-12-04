# 華南說真話 — 電話的貓眼

2026 NTU × Hua Nan FinTech Hackathon · Team Mike #47 · Track: AI for Trust & Safety

> **All data is mock / 所有資料皆為模擬.** No real customer, account or transaction data is used.

▶ **Demo video (1.5 min):** https://youtu.be/Zmr90zHELP0

**中文摘要**
- 詐騙集團冒充銀行打來，叫被害人「打開華南 App」或「唸簡訊驗證碼」。
- 我們不聽通話內容，只用華南自己的紀錄回答：現在真的有華南專員在和您通話嗎？他說的事和您的帳戶相符嗎？這組驗證碼真正會做什麼？
- 真的華南來電會先跳通知和確認碼（綠色）；沒有就直接顯示紅色，並暫停高風險交易 30 分鐘。

When a scammer pretends to be Hua Nan and tells the victim to open the Hua Nan app or read out an SMS code, the app answers with what only the bank knows. Is a Hua Nan officer really on this call? Does what the caller says match the account? What will this code actually do?

「騙子控制得了您的耳朵，控制不了銀行的真話。」 Scammers control your ears, not the bank's truth.

![Red: no Hua Nan staff on the call · Truth card · SMS that says what the code does · Green: real Hua Nan call with code · "Someone says they’re Hua Nan?" answered](docs/screenshots/flow.png)

Left to right: scam call → red appears by itself · two taps → truth card (what he said vs. Hua Nan records) · SMS says what the code does, transfer paused · real Hua Nan call → green with a code the officer reads aloud · 「有人自稱華南打給您？」 → clear "no one from Hua Nan is calling you".

## How it works
- **We never listen to the call.** The app only knows two facts: the phone is in a call, and whether Hua Nan's own call system started a call to this customer.
- **Red appears by itself** when the phone is in a call and no Hua Nan staff is calling. Talking to family and really need the app? **Hold a button for 3 seconds** to keep using it for the rest of that call (a short pause, not a wall); a red strip stays on top, and risky actions are still paused.
- **Green only when the bank called first.** A real bank call creates an active-call record (CTI); the app shows the officer, the purpose and a 2-digit code the officer reads aloud. A scammer outside the bank cannot make the app turn green.
- **Truth card: AI reads, the bank decides.** The customer taps two buttons (no AI) or pastes what the caller said. Personal data (names, phone, ID and account numbers, OTP codes) is removed first. Claude Haiku on Amazon Bedrock maps the text to a fixed list of claim/request types; verdicts (不符 mismatch / 危險要求 dangerous request / 無法確認 can't verify / 相符 matches) come only from fixed lookups on the bank's own (mock) records. If AI is unavailable, rule-based matching takes over and says so (`規則備援`).
- **SMS that says what the code does**, warning first, ≤70 characters (1 segment). While the customer is on a call with no Hua Nan staff, the risky action is paused for 30 minutes.
- **「有人自稱華南打給您？」 (Someone says they’re Hua Nan?)** One button on the home screen, for calls the app cannot see (landline, LINE, another phone). If no Hua Nan staff is calling, it says so plainly; if a scheduled vendor might be calling, it shows **gray** (we can't vouch for vendors — call Hua Nan back). It never shows green.

| In this demo | In a real bank |
|---|---|
| 撥出 button on the console | CTI / dialer event |
| phone home screen with the 華南 icon | the real phone OS |
| CSS banner + polling | push via the existing app SDK |
| 通話中 switch | OS call state (phone calls: iOS CallKit / Android phone state; LINE and VoIP calls still to be verified) |
| SMS preview | bank SMS gateway, new templates |
| JSON mock data | core banking, card & installment systems |

To go live, Hua Nan connects three systems it already has: the call center (CTI), core banking and the SMS gateway.

Out of scope: investment / romance scams, chat-only scams (the customer can still paste a chat message into the truth card), victims who never open the app or SMS, remote-control takeover.

## Evaluation (team-written cases)

45 scripts written by the team before running: 20 scam calls, 20 real bank calls, and 5 "pre-bunk" scripts (the scammer tells the victim in advance that a red warning is a system error and should be ignored). Answers were locked before the run. These are not real 165 hotline data.

| | AI (Bedrock, Claude Haiku) | Rule fallback (no AI) |
|---|---|---|
| Scam scripts flagged | **18/20** | 17/20 |
| Real bank calls wrongly flagged (lower is better) | **2/20** | 7/20 |
| Pre-bunk scripts flagged | 4/5 | 4/5 |
| Latency p50 / p95 | 3.0 s / 4.7 s | instant |

AI's main gain is fewer false alarms on real calls. A false alarm costs the customer a red screen they can pass with a 3-second hold, or one call back to Hua Nan; the red screen itself never depends on AI.

Known misses: scam requests we have no type for yet ("add my LINE", "give your online-banking password", "click this link") show 無法確認 instead of a red flag on the card (the red screen still appears); real calls from other banks about loans can be flagged, because Hua Nan can only check its own records.

Full per-case results: [tests/eval_result_ai.md](tests/eval_result_ai.md), [tests/eval_result_rules.md](tests/eval_result_rules.md). The AI returned valid structured output on the first try for 45/45 cases. Re-run: `node tests/run_eval.js ai` or `node tests/run_eval.js rules`.

## Run
```
npm install
npm start            # http://localhost:3000  (staff console + phone side by side)
npm run smoke        # API tests (no AWS needed)
```
Optional AI: copy `.env.example` to `.env` and fill in temporary AWS credentials (Amazon Bedrock, us-west-2). Without them the system uses its rule-based fallback. Helper scripts for the hackathon AWS account are in `dev/`.

Built by Team Mike with AI coding assistants: Kiro for the screens, Claude for backend code and tests. The idea, scam scenarios and test cases are the team's.
