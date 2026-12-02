---
inclusion: always
---
# Rules (hackathon + AWS account terms — never break these)

## Data
- **Mock data only.** Never use, import or paste real personal data, real customer/transaction/financial data, payment data, health data, or anything that looks like a real person's ID/phone/account. Label every screen 模擬資料 / 模擬簡訊 / 模擬推播.
- README must say: "All data is mock / 所有資料皆為模擬".

## Secrets
- Never hard-code AWS keys, session tokens, the Kiro code or any access code. Read them from env / `.env`.
- `.env` is gitignored — never commit it, never print keys in logs, never paste them into prompts.
- The repo will be made **public** for judging: before every push, check that no key or `.env` is staged.

## AWS usage
- Bedrock: stay **below 1 request per second**; enable/use only the models the project needs.
- No public S3 buckets, no EC2 security groups open to the world, no public RDS/EMR. Launch only what is needed.
- The AWS environment is deleted on **Fri 4 Dec 21:00** — keep everything in GitHub, not only in AWS.

## Product honesty
- Every number on the slide/pitch must come from an actual run (`tests/run_eval.js` → `eval_result.md`). Targets in the design doc are not results.
- Show fallbacks honestly (badge 規則備援 when Bedrock is not used). Never claim the system says a call is "safe"; GREEN unlocks nothing.
- Do not claim facts about Hua Nan's real systems, regulations (金管會, 銀行法, 個資法) or 165 statistics unless verified; mark them as to-check.

## Working style
- Build P0 end-to-end first; cut anything not P0 that is unfinished at Thu 23:00. Code freeze Fri 10:00 (only demo-breaking fixes after).
- Prefer small, runnable steps; keep `server.js` runnable after every change.
- All user-facing strings in 繁體中文; have a Taiwanese friend review them before Fri 10:00.
