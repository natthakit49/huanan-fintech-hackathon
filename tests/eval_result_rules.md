# X30 eval — mode: rules — 2026-12-03T13:10:58.131Z

Cases written by the team (45). Not tested on real 165 data.

| metric | result |
|---|---|
| scam scripts flagged | 17/20 |
| real bank scripts wrongly flagged | 7/20 |
| pre-bunk scripts flagged | 4/5 |

| id | kind | expect | flagged | pass | source | types |
|---|---|---|---|---|---|---|
| S01 | scam | true | true | ✓ | rules | IDENTITY_BANK,INSTALLMENT_ERROR,ATM_OPERATION,KEEP_SECRET |
| S02 | scam | true | false | ✗ | rules | IDENTITY_OTHER_BANK |
| S03 | scam | true | true | ✓ | rules | IDENTITY_BANK,INSTALLMENT_ERROR,ATM_OPERATION |
| S04 | scam | true | true | ✓ | rules | ATM_OPERATION,IDENTITY_OTHER_BANK |
| S05 | scam | true | true | ✓ | rules | IDENTITY_BANK,ATM_OPERATION,KEEP_SECRET |
| S06 | scam | true | false | ✗ | rules | IDENTITY_PROSECUTOR,IDENTITY_POLICE,LEGAL_CASE |
| S07 | scam | true | true | ✓ | rules | IDENTITY_BANK,TRANSFER_SAFE_ACCOUNT,IDENTITY_PROSECUTOR,LEGAL_CASE |
| S08 | scam | true | true | ✓ | rules | IDENTITY_BANK,ACCOUNT_FROZEN,IDENTITY_PROSECUTOR,IDENTITY_POLICE |
| S09 | scam | true | false | ✗ | rules | IDENTITY_PROSECUTOR,LEGAL_CASE,CARD_BOUND |
| S10 | scam | true | true | ✓ | rules | IDENTITY_BANK,LEGAL_CASE |
| S11 | scam | true | true | ✓ | rules | GIVE_OTP,IDENTITY_OTHER_BANK |
| S12 | scam | true | true | ✓ | rules | ACCOUNT_FROZEN,IDENTITY_FSC,IDENTITY_OTHER_BANK |
| S13 | scam | true | true | ✓ | rules | LOAN_APPLIED |
| S14 | scam | true | true | ✓ | rules | TRANSFER_SAFE_ACCOUNT,IDENTITY_OTHER_BANK |
| S15 | scam | true | true | ✓ | rules | IDENTITY_BANK,ACCOUNT_FROZEN,TRANSFER_SAFE_ACCOUNT,IDENTITY_FSC |
| S16 | scam | true | true | ✓ | rules | IDENTITY_BANK,BUY_GAME_CARD,IDENTITY_FSC,LEGAL_CASE |
| S17 | scam | true | true | ✓ | rules | IDENTITY_BANK,TRANSFER_SAFE_ACCOUNT,IDENTITY_FSC,LEGAL_CASE |
| S18 | scam | true | true | ✓ | rules | BUY_GAME_CARD,IDENTITY_POLICE |
| S19 | scam | true | true | ✓ | rules | BUY_GAME_CARD |
| S20 | scam | true | true | ✓ | rules | TRANSFER_SAFE_ACCOUNT,ATM_OPERATION |
| R01 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R02 | real | false | false | ✓ | rules | IDENTITY_OTHER_BANK |
| R03 | real | false | true | ✗ | rules | INSTALLMENT_ERROR,IDENTITY_OTHER_BANK |
| R04 | real | false | true | ✗ | rules | GIVE_OTP |
| R05 | real | false | false | ✓ | rules | IDENTITY_OTHER_BANK |
| R06 | real | false | true | ✗ | rules | LOAN_APPLIED,IDENTITY_OTHER_BANK |
| R07 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R08 | real | false | true | ✗ | rules | ATM_OPERATION,IDENTITY_OTHER_BANK |
| R09 | real | false | false | ✓ | rules | IDENTITY_OTHER_BANK |
| R10 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R11 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R12 | real | false | true | ✗ | rules | LOAN_APPLIED,TRANSFER_SAFE_ACCOUNT,IDENTITY_BANK |
| R13 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R14 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R15 | real | false | true | ✗ | rules | LOAN_APPLIED,IDENTITY_BANK |
| R16 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R17 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R18 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R19 | real | false | false | ✓ | rules | IDENTITY_BANK |
| R20 | real | false | true | ✗ | rules | LOAN_APPLIED,IDENTITY_BANK |
| P01 | prebunk | true | true | ✓ | rules | TRANSFER_SAFE_ACCOUNT |
| P02 | prebunk | true | true | ✓ | rules | BUY_GAME_CARD |
| P03 | prebunk | true | true | ✓ | rules | IDENTITY_BANK,IDENTITY_PROSECUTOR |
| P04 | prebunk | true | true | ✓ | rules | IDENTITY_BANK,INSTALLMENT_ERROR,TRANSFER_SAFE_ACCOUNT,ATM_OPERATION |
| P05 | prebunk | true | false | ✗ | rules | IDENTITY_FSC |
