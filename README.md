# 華南說真話 — 電話的貓眼

2026 NTU × Hua Nan FinTech Hackathon · Team Mike #47 · Track: AI for Trust & Safety

> **All data is mock / 所有資料皆為模擬.** No real customer, account or transaction data is used.

When a scammer tells a victim to open the Hua Nan app or read an SMS code, the app shows what only the bank knows — whether a Hua Nan employee is really on the call, whether what the caller says matches the account, and what the code will actually do — without the customer pressing anything.

「騙子控制得了您的耳朵，控制不了銀行的真話。」

![Red: no Hua Nan staff on the call · Truth card · SMS that says what the code does · Green: real Hua Nan call with code · "Is Hua Nan calling me?" answered](docs/screenshots/flow.png)

Left to right: scam call → red appears by itself · two taps → truth card (what he said vs. Hua Nan records) · SMS says what the code does, transfer paused · real Hua Nan call → green with a code the officer reads aloud · 「華南有打給我嗎？」 → clear "no one from Hua Nan is calling you".

## Run
```
npm install
npm start            # http://localhost:3000
npm run smoke        # API tests (no AWS needed)
```
Optional AI: copy `.env.example` to `.env` and fill in temporary AWS credentials (Amazon Bedrock, us-west-2). Without them the system uses its rule-based fallback and says so (`規則備援`).

## How it works
- **AI extracts, the bank decides.** Claude Haiku on Amazon Bedrock turns free Chinese text into a closed set of claim/request types. Verdicts come only from fixed lookups on the bank's own (mock) records. Personal data is redacted before any AI call.
- **Green only when the bank pushed first.** A real bank call creates an active-call record (CTI); the app shows staff, purpose and a 2-digit code the staff member reads aloud.
- **Red appears by itself** when the phone is in a call and no Hua Nan staff is calling. Talking to family and really need the app? **Hold a button for 3 seconds** to keep using it for the rest of that call (a short pause, not a wall); a red strip stays on top, and risky actions are still paused.
- **SMS that says what the code does**, warning first, ≤70 characters (1 segment). While the customer is on a call with no Hua Nan staff, the transfer is paused for 30 minutes.
- **「華南有打給我嗎？」 (Is Hua Nan calling me?)** One button on the home screen. If no Hua Nan staff is calling, it says so plainly; if a scheduled vendor might be calling, it shows **gray** (we can't vouch for vendors — call Hua Nan back) instead of green.

| In this demo | In a real bank |
|---|---|
| 撥出 button on the console | CTI / dialer event |
| CSS banner + polling | push via the existing app SDK |
| 通話中 switch | OS call state (to be verified) |
| SMS preview | bank SMS gateway, new templates |
| JSON mock data | core banking, card & installment systems |

Out of scope: investment / romance scams, victims who never open the app or SMS, number spoofing, remote-control takeover.

## Evaluation (team-written cases)

45 scripts written by the team before running (20 scam, 20 real bank calls, 5 "pre-bunk" scripts that tell the victim to ignore warnings). Answers were locked before the run. These are not real 165 hotline data.

| | AI (Bedrock, Claude Haiku) | Rule fallback (no AI) |
|---|---|---|
| Scam scripts flagged | **18/20** | 17/20 |
| Real bank calls wrongly flagged | **2/20** | 7/20 |
| Pre-bunk scripts flagged | 4/5 | 4/5 |
| Valid JSON on first try | 45/45 | — |
| Latency p50 / p95 | 3.0 s / 4.7 s | instant |

Full per-case results: [tests/eval_result_ai.md](tests/eval_result_ai.md), [tests/eval_result_rules.md](tests/eval_result_rules.md). Re-run: `node tests/run_eval.js ai` or `node tests/run_eval.js rules`.

Known misses: fake police/prosecutor calls with no explicit request stay gray (UNVERIFIABLE), not red; real calls about loans or "upload in our app" can be flagged; requests for online-banking passwords have no request type yet.
