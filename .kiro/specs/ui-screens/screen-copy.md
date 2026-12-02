# Screen copy (exact text from the team design doc §5 — use verbatim; Taiwanese friend reviews before Fri 10:00)

## GREEN (push + screen)
```
✔ 華南銀行正在和您通話
專員：{staff.display}（{staff.badge}・{staff.dept}）
來電事由：{purpose}
確認碼：{code}
請「他唸給您聽」。您不用唸任何號碼給任何人。
他唸不出來？直接掛斷。
[ 掛斷，改打華南客服 ]
```

## RED (interstitial when opening the app during a call)
```
✖ 華南系統中，目前沒有專員在和您通話。
不管對方說他是銀行、警察還是檢察官，
都不會叫您操作 ATM、App，或跟您要簡訊號碼。
有人先告訴您「App 會顯示紅色是正常的」＝ 詐騙。
這不是您的錯，騙子很專業。
[ 掛斷，打給華南確認 ]  [ 打 165 反詐騙 ]
他說了什麼？ [他說他是…] [他要我…]
```
Do NOT put 這是詐騙 on the first line (it might be a real call the system cannot see).

## GRAY
```
● 無法確認這通電話
華南無法確認其他機關或其他銀行的案件。
但不管是誰，都不會在電話中要您轉帳或唸驗證碼。
[ 掛斷，用 App 回撥華南 ]  [ 打 165 ]
```

## HOLD (P1)
```
這筆「{action_label}」已暫停 30 分鐘。
因為您正在通話中，而華南沒有人在跟您通話。
如果是您本人要操作，請掛斷後打給華南解除。
```

## Rule shown in the app footer / onboarding
「華南打給您，App 一定先跳通知。沒跳，就掛斷回撥。」

## 真話卡 header
「他說 / 華南看到 / 結果」 · footer badge from API (`AI 擷取 · 2.6s` / `AI · 快取` / `規則備援` / `按鈕`)

## Labels
模擬資料 · 模擬推播 · 模擬簡訊 · 機器翻譯 (only on translated text, P2)

## Call-back buttons
「掛斷，打給華南」 dials the official number embedded in the app (demo: show a dialog 「撥打華南客服（模擬）」), never a number the caller gave. 「打 165」 shows 「撥打 165（模擬）」.
