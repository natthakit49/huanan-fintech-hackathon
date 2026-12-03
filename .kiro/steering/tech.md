---
inclusion: always
---
# Tech

## Stack (keep it this simple)
- Node 20+ (machine has Node 26) + Express, **single `server.js`**. Plain HTML/CSS/JS in `public/` — **no React, no build step**.
- Mock DB: JSON files in `data/` loaded into memory; `POST /api/reset` restores them.
- Polling every 1 s (no websockets). Fonts: use the system font stack `"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif` — the demo laptop is Windows, so 微軟正黑體 is always available offline. **Do not download fonts or anything else from the internet** (no Invoke-RestMethod / curl / CDN).
- Two pages side by side on one laptop: `public/staff.html` (console) and `public/app.html` (phone frame 390×844).

## Planned layout
```
server.js
lib/ db.js lookup.js bedrock.js cache.js fallback.js redact.js otpTemplates.js risk.js
prompts/ x30_system.txt translate_system.txt
data/ customers.json accounts.json staff.json active_calls.json device_state.json otp_events.json holds.json invariants.json
public/ staff.html app.html shared.css fonts/
cache/ x30.json translate.json
tests/ x30_cases.json run_eval.js eval_result.md
demo/ scripts.md
```

## Amazon Bedrock (verified working 2026-12-03)
- Package: `@aws-sdk/client-bedrock-runtime`, `ConverseCommand`. Region **us-west-2** (us-east-1 also allowed; nothing else).
- Model IDs available in this account (cross-region inference profiles):
  - `us.anthropic.claude-haiku-5-5` — fast, use for X30 extraction; verified responding 2026-12-03
  - `us.anthropic.claude-sonnet-5-5` — verified responding via `dev/test_bedrock.py`
- **Do NOT send `temperature`** — newer Claude models return `ValidationException: temperature is deprecated`. Use only `maxTokens` (≈600 for X30).
- Credentials: read from env / `.env` (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, `AWS_DEFAULT_REGION`, `BEDROCK_MODEL_ID`). They are temporary and expire every few hours → on `ExpiredToken`, a human pastes new ones from Workshop Studio and runs `powershell -ExecutionPolicy Bypass -File .\dev\save_aws_env.ps1`.
- `bedrock.js`: timeout 6 s, validate JSON against the enum schema in code, retry once, then fall back to `fallback.js`.
- `DEMO_MODE=live|cache|offline`. Cache key = sha256 of normalized text (strip spaces, full/half-width).

## AI role (hard boundary)
- AI only extracts `claims[]` / `requests[]` into enums with original-text `quote`, and translates in-app explanations (cached, labelled 機器翻譯).
- AI never decides true/false, never writes warnings, never writes or translates the Chinese OTP SMS, never sees account data or OTP digits.
- Run `redact.js` (phone `09\d{2}-?\d{3}-?\d{3}`, ID `[A-Z][12]\d{8}`, 10–16 digit numbers, customer names from DB) **before** every Bedrock call.
- The 2-tap buttons map straight to enums and never call the LLM.

## Enums
claims: IDENTITY_BANK | IDENTITY_POLICE | IDENTITY_PROSECUTOR | IDENTITY_FSC | IDENTITY_OTHER_BANK | INSTALLMENT_ERROR | LOAN_APPLIED | ACCOUNT_FROZEN | LEGAL_CASE | CARD_BOUND | other
requests: TRANSFER_SAFE_ACCOUNT | GIVE_OTP | ATM_OPERATION | INSTALL_APP | BUY_GAME_CARD | KEEP_SECRET | other
action_code (closed set): CARD_BIND_WALLET | NEW_DEVICE_LOGIN | ADD_PAYEE | TRANSFER_OVER_LIMIT | CHANGE_PHONE

## Lookup
IDENTITY_BANK→active_calls · INSTALLMENT_ERROR→installments · LOAN_APPLIED→loan_applications · CARD_BOUND→card_bindings · ACCOUNT_FROZEN→account_status (only say 華南帳戶目前可正常使用; never mention court orders) · government/other-bank/LEGAL_CASE→UNVERIFIABLE · every non-`other` request→RED_FLAG + text from invariants.json.

## Local tools
Windows + PowerShell 5.1 (`&&` not available; use `;`). Git at `C:\Program Files\Git\cmd\git.exe`. Python 3.14 + boto3 available for quick checks (`python dev/test_bedrock.py --list`).
