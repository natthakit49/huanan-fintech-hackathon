---
inclusion: always
---
# Product: 華南說真話 (Hua Nan Speaks the Truth) — 電話的貓眼

Team Mike #47, 2026 NTU × Hua Nan FinTech Hackathon. Track: **AI for Trust & Safety**.
Source of truth: the team's design doc `華南說真話_ฉบับสมบูรณ์` (post-debate version). If anything here conflicts with it, the doc wins; ask before deviating.

## One sentence
When a scammer tells the victim to open the Hua Nan app or read an SMS code, the app itself shows what only the bank knows — whether a Hua Nan employee is really on the call, whether what the caller says matches the real account, and what the code will actually do — **without the customer pressing anything**.

## The one rule we teach customers
「華南打給您，App 一定先跳通知。沒跳，就掛斷回撥。」
Every message in the system must agree with it. Secondary rule: no one on a call will ask you to read a code or move money.

## Screens (3 colours, every screen has a "call back the official number" button)
- **GREEN** — only when the bank pushed first: an `active_calls` row with `channel=CTI` exists. Shows staff nickname, badge, call purpose, 2-digit code. **The staff member reads the code; the customer only listens.** GREEN never unlocks anything.
- **RED** — device is in a call (demo: 通話中 switch) and there is no Hua Nan staff call. Interstitial appears automatically on app open. Buttons [他說他是…] [他要我…] → 真話卡. Main button 「掛斷，打給華南」, secondary 「打 165」. First line must NOT say 這是詐騙.
- **GRAY** — unverifiable (government/other bank claims, LLM returns `other`, backend down, VENDOR_SCHEDULED). Always 「無法確認 → 掛斷，用 App 回撥」 (fail-safe).
- The "華南有打給我嗎？" button may answer RED or GRAY only, **never GREEN**.

## 真話卡 (Truth Card) = X30
Table 他說 / 華南看到 / 結果. AI extracts claims & requests; **verdicts come only from fixed lookups** on Hua Nan's own mock data.
Verdicts: CONFIRMED · CONTRADICTED · RED_FLAG · UNVERIFIABLE. Bottom badge must show what really happened: `AI 擷取 · 1.8s` / `AI · 快取` / `規則備援`.

## Priorities (anything not P0 and unfinished at Thu 23:00 is cut)
- **P0:** RED/GREEN/GRAY interstitial + simulated push (模擬推播) + 真話卡 from 2-tap buttons + free-text X30 via Bedrock
- **P1:** C34 SMS OTP templates (≤70 chars, warning first) + 30-min hold when all 3 signals (in call + no bank call + risky action)
- **P2:** native-language translation, Radar card, real phone, TTS

## Out of scope (say it before judges ask)
假投資, 假交友, victims who never open the app or SMS, number spoofing/blocking, remote-control takeover.

## Deliverables (Fri 4 Dec, submit by 17:30)
Demo video ≤3 min (link viewable), public GitHub repo, 1-page landscape PDF slide. All team members at live demo 17:30. UI text in 繁體中文 first.
