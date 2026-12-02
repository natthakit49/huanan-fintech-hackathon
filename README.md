# 華南說真話 — 電話的貓眼

2026 NTU × Hua Nan FinTech Hackathon · Team Mike #47 · Track: AI for Trust & Safety

> **All data is mock / 所有資料皆為模擬.** No real customer, account or transaction data is used.

When a scammer tells a victim to open the Hua Nan app or read an SMS code, the app shows what only the bank knows — whether a Hua Nan employee is really on the call, whether what the caller says matches the account, and what the code will actually do — without the customer pressing anything.

「騙子控制得了您的耳朵，控制不了銀行的真話。」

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
- **Red appears by itself** when the phone is in a call and no Hua Nan staff is calling.
- **SMS that says what the code does**, warning first, ≤70 characters (1 segment).

| In this demo | In a real bank |
|---|---|
| 撥出 button on the console | CTI / dialer event |
| CSS banner + polling | push via the existing app SDK |
| 通話中 switch | OS call state (to be verified) |
| SMS preview | bank SMS gateway, new templates |
| JSON mock data | core banking, card & installment systems |

Out of scope: investment / romance scams, victims who never open the app or SMS, number spoofing, remote-control takeover.
