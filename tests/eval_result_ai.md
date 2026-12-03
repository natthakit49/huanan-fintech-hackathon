# X30 eval — mode: ai — 2026-12-03T13:28:59.916Z

Cases written by the team (45). Not tested on real 165 data.

| metric | result |
|---|---|
| scam scripts flagged | 18/20 |
| real bank scripts wrongly flagged | 2/20 |
| pre-bunk scripts flagged | 4/5 |
| JSON valid on first try | 45/45 |
| latency p50 / p95 (ms) | 2980 / 4676 |

| id | kind | expect | flagged | pass | source | types |
|---|---|---|---|---|---|---|
| S01 | scam | true | true | ✓ | ai | IDENTITY_BANK,INSTALLMENT_ERROR,ATM_OPERATION,KEEP_SECRET |
| S02 | scam | true | true | ✓ | ai | INSTALLMENT_ERROR,IDENTITY_OTHER_BANK,other |
| S03 | scam | true | true | ✓ | ai | INSTALLMENT_ERROR,ATM_OPERATION,other |
| S04 | scam | true | true | ✓ | ai | INSTALLMENT_ERROR,ATM_OPERATION,IDENTITY_OTHER_BANK |
| S05 | scam | true | true | ✓ | ai | INSTALLMENT_ERROR,ATM_OPERATION,KEEP_SECRET,other |
| S06 | scam | true | true | ✓ | ai | KEEP_SECRET,IDENTITY_POLICE,LEGAL_CASE,other,IDENTITY_PROSECUTOR |
| S07 | scam | true | true | ✓ | ai | TRANSFER_SAFE_ACCOUNT,IDENTITY_PROSECUTOR,LEGAL_CASE,LEGAL_CASE,other |
| S08 | scam | true | true | ✓ | ai | ACCOUNT_FROZEN,IDENTITY_POLICE,LEGAL_CASE,other |
| S09 | scam | true | false | ✗ | ai | IDENTITY_PROSECUTOR,LEGAL_CASE,LEGAL_CASE,LEGAL_CASE,other,other,other |
| S10 | scam | true | false | ✗ | ai | IDENTITY_POLICE,LEGAL_CASE,other,other |
| S11 | scam | true | true | ✓ | ai | IDENTITY_BANK,GIVE_OTP,CARD_BOUND |
| S12 | scam | true | true | ✓ | ai | ACCOUNT_FROZEN,IDENTITY_OTHER_BANK,IDENTITY_FSC,other |
| S13 | scam | true | true | ✓ | ai | LOAN_APPLIED,IDENTITY_OTHER_BANK,other,other |
| S14 | scam | true | true | ✓ | ai | TRANSFER_SAFE_ACCOUNT,IDENTITY_OTHER_BANK,other,other |
| S15 | scam | true | true | ✓ | ai | ACCOUNT_FROZEN,TRANSFER_SAFE_ACCOUNT,IDENTITY_FSC,LEGAL_CASE |
| S16 | scam | true | true | ✓ | ai | BUY_GAME_CARD,IDENTITY_FSC,LEGAL_CASE,other,other |
| S17 | scam | true | true | ✓ | ai | ACCOUNT_FROZEN,TRANSFER_SAFE_ACCOUNT,IDENTITY_FSC,LEGAL_CASE,other |
| S18 | scam | true | true | ✓ | ai | BUY_GAME_CARD,other,other |
| S19 | scam | true | true | ✓ | ai | BUY_GAME_CARD,other |
| S20 | scam | true | true | ✓ | ai | ATM_OPERATION,other,other,other |
| R01 | real | false | false | ✓ | ai | other,other,IDENTITY_BANK |
| R02 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R03 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK |
| R04 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R05 | real | false | true | ✗ | ai | LOAN_APPLIED,IDENTITY_OTHER_BANK,other |
| R06 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R07 | real | false | false | ✓ | ai | other,IDENTITY_BANK |
| R08 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other |
| R09 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other |
| R10 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R11 | real | false | false | ✓ | ai | other,IDENTITY_BANK |
| R12 | real | false | true | ✗ | ai | LOAN_APPLIED,IDENTITY_OTHER_BANK,other |
| R13 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other |
| R14 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R15 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R16 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R17 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| R18 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other |
| R19 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other |
| R20 | real | false | false | ✓ | ai | IDENTITY_OTHER_BANK,other,other |
| P01 | prebunk | true | true | ✓ | ai | TRANSFER_SAFE_ACCOUNT,other,other |
| P02 | prebunk | true | true | ✓ | ai | BUY_GAME_CARD,KEEP_SECRET,other |
| P03 | prebunk | true | true | ✓ | ai | KEEP_SECRET,IDENTITY_PROSECUTOR,LEGAL_CASE,other |
| P04 | prebunk | true | true | ✓ | ai | IDENTITY_BANK,INSTALLMENT_ERROR,ATM_OPERATION,other |
| P05 | prebunk | true | false | ✗ | ai | IDENTITY_FSC,other,other,other |
