# Tasks — UI screens (run one at a time in Kiro; use Auto model to save credits)

Before starting: `npm install` then `npm start`, open http://localhost:3000/api/health to confirm the backend runs.
After each task: open http://localhost:3000/index.html and check it in the browser before moving on. Commit after each task.

- [x] 1. Create `public/shared.css` (colours, local Noto Sans TC @font-face, 真話卡 table styles) and `public/index.html` showing `staff.html` (left) and `app.html` (right, 390×844 phone frame) side by side. _R1.1, R1.8_
- [ ] 2. `public/app.html` + `app.js`: polling `GET /api/app/state` every 1 s; home screen (NONE) with 「華南有打給我嗎？」 and the 通話中 toggle (`POST /api/device/call-state`). _R1.2–R1.4_
- [ ] 3. RED interstitial with exact copy from design doc §5, call-back buttons, and [他說他是…] [他要我…] button sheets loaded from `GET /api/x30/buttons`. _R1.5, R2.1–R2.2_
- [ ] 4. 真話卡 component rendering `POST /api/x30` (buttons) rows with verdict colours and the badge. _R2.3, R3_
- [ ] 5. GREEN flow: 模擬推播 banner then green screen with staff, purpose, big code and the "他唸給您聽" text. GRAY screen. _R1.6–R1.7_
- [ ] 6. `public/staff.html` + `staff.js`: 撥出/掛斷 with big spoken code, health status, 重設 Demo. _R6.1, R6.2, R6.4, R6.5_
- [ ] 7. Free-text X30 box (`live:true`) with spinner. _R4_
- [ ] 8. (P1) SMS triggers on console + 模擬簡訊 preview in phone + hold screen. _R5, R6.3_
- [ ] 9. Polish: 125% zoom readability, 模擬 labels everywhere, check every string against design doc §5.
