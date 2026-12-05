# 手機影片直接上傳：本機 TEST 交接（2026年12月4日）

## 版本與範圍

整合分支 `codex/local-demo-media-20261204`，保留 PR225 `f570980b876449a4bedec252889da9722dd976d1`、PR226 `85f30b40233542f6657db32a30aeecc7b3f393d0`。基底主分支 `codex/initial-site` 為 `bc4e6b985e71579ed31c3da0ee243383fe8aa1e1`。程式與測試一起交付，沒有合併主分支或部署 Cloudflare。

這是 **既有 TEST 報名／既有歌曲位置的實際上傳閉環**，不是只選本機檔案的假上傳，也不是官網開放驗收。原報名、歌曲、影片連結與歷史成績保留。正式網址仍統一使用 https://goldenhimalpalace.com/，後台 https://goldenhimalpalace.com/backoffice；本機測試網址不可當成另一個對外入口。

## 已實作

- 同一個 D1 增加本機專用媒體 intents／chunk receipts／attachments／append-only audit，附件外鍵指向原有 `e2e_demo_2027_videos` 的 `(application_id,position)`。不複製報名、帳號或歌曲資料，不把影片二進位存進 D1。
- 每支影片 1 MiB 分段寫入私有 R2，記錄 SHA-256；重送相同片段冪等，片段衝突拒絕。重新登入讀狀態後可續傳；瀏覽器只保存不可猜測 intent ID 與檔案指紋，重新整理後必須重選同一檔案。
- 實際進度、暫停、有限次重試、斷線保留片段、取消清理、遺失收據後過期回收。舊操作不能清除新 lease 已驗證的媒體；取消後才寫完的檔案會被清理。刪除失敗時保留容量計費狀態。
- 串流組合完整檔案，從私有 R2 實際讀回交給獨立本機 inspector，檢查位元組、MP4/MOV 容器、60–90 秒、H.264 8-bit yuv420p／AAC、完整 FFmpeg 解碼。上限 100,000,000 bytes 是本機 TEST 政策，未自行改訂公開比賽規章。`scanPassed` **不是防毒或正式惡意檔案沙箱驗證**。
- 提交附件時 D1 batch 再檢查本人、報名狀態、主辦核准、保護狀態、歌曲版本、報名版本、期限與 lease，與操作紀錄一起提交。最多只能綁定已存在的1至5支作品，第6支拒絕。
- 主辦以逐首頁面開啟私人播放器，支援 HTTP 206 Range、`no-store`、`nosniff`、同源資源政策。選手只能看本人，評審仍服從現行 `final_only` 與核准政策，不放開海選線上評分，不暴露 R2 object key 或公開桶網址。
- 修正舊版 `replaceFiveDemos`：保留未變動的歌曲列，避免修改藝名等一般資料時 DELETE cascade 靜默清掉媒體。歌曲／網址確實變動則更新版本，不把舊檔誤配到新作品。
- 帳號暫存／有效媒體保留上限 600 MB（五支各100 MB，加100 MB替換緩衝）；新附件成功提交後才清除不再引用的舊上傳實體，保留 intent／稽核與原外部連結。已被替換的上傳實體不提供永久版本保存。

所有新 routes 必須同時符合 loopback host、`LOCAL_DEMO_MEDIA_ENABLED=true`、獨立私有 `DEMO_MEDIA` bucket 與 `DEMO_MEDIA_INSPECTOR`。官網主機即使誤設 flag 也不啟用。正式 `wrangler.jsonc`、provision migration 清單、收件／金流／權限設定均未變更，1023 只在測試 fixture 明確套用。

## 實測結果

|驗證|結果|
|---|---|
|Node 全套，設定真實 FFmpeg／ffprobe|375項：374通過、0失敗、1項原有 Windows/POSIX fixture 略過|
|整站 Playwright Edge，2 workers|251／251通過，含15項新上傳介面測試|
|最後 UI 專項重跑|15／15通過|
|真實 workerd／D1／R2 API|13組通過：備份還原、五支實際檔案、精確讀回、授權、衝突、核准、續傳、異常檔案、舊表儲存相容|
|cleanup 額外回歸|4項通過：遺失收據、刪除失敗容量保護、取消後晚寫入、舊 lease 不刪新檔|
|Chrome 實際 UI 上傳|MP4 10,063,027 bytes 與 MOV 10,063,078 bytes，均75秒；故障重試、暫停、刷新、同檔續傳及私有 SHA-256 讀回一致|
|主辦播放|1280px與390px，所選歌曲只有1個播放器，真實播放時間前進並收到206，原外部連結保留，無橫向溢出|
|既有流程回歸|20人主辦／評審隔離、60個並行虛構會員報名、五支補件、個資Excel及預設final_only與舊成績保留均通過|
|建置／隱私掃描|build成功，正式provision skipped；來源與dist隱私掃描0發現|

本機 migration 前先匯出所有應用表、schema 和虛構資料，於獨立 SQLite 還原、檢查外鍵與逐表筆數，再執行1023；migration後逐列比較原表資料未變。原本20筆報名、54首歌曲及舊90分測試紀錄仍保留。這不是正式 D1 或真實 R2 的備份證明。

失敗與修正歷程保留：依賴路徑修正；default-off先紅再綠；Range測試誤用response headers已修；非法檔案錯誤碼修正；串流卡住／檢測503／舊lease刪檔／DELETE cascade／替換額度／過期收據／晚寫入清理均有回歸。整站14 workers首次250通過、1項既有45頁尺寸迴圈30秒逾時；同檔6項重跑全過，改2 workers整站251全過。實際瀏覽器harness曾在後台初始化完成前點選名冊而逾時，改等待真實名冊資料與導航事件後重新驗證通過；失敗也會覆寫報告狀態，不沿用舊PASS。

## 重現指令

以 Node24／pnpm 安裝專案依賴。另在專案外準備 `wrangler@4.156.0`（含 Miniflare／esbuild），以及可信任本機 FFmpeg／ffprobe。測試工具不會下載／開通雲端服務。

```powershell
# 自行填寫本機工具的絕對路徑；不放入任何真實帳號、Cookie 或雲端金鑰。
$env:FFMPEG_PATH = 'C:/local-tools/ffmpeg.exe'
$env:FFPROBE_PATH = 'C:/local-tools/ffprobe.exe'
$env:GHV_FFMPEG = $env:FFMPEG_PATH
$env:GHV_FFPROBE = $env:FFPROBE_PATH
node scripts/generate-local-media.mjs ../ghv-media-tools/fixtures
$env:GHV_MEDIA_MP4 = (Resolve-Path ../ghv-media-tools/fixtures/valid-75.mp4).Path
$env:GHV_MEDIA_MOV = (Resolve-Path ../ghv-media-tools/fixtures/valid-75.mov).Path
pnpm test
pnpm build
pnpm exec playwright test --workers=2
node scripts/demo-media-isolated-test.mjs C:/local-runtime-dependencies C:/local-evidence/api
node scripts/demo-media-browser-test.mjs C:/local-runtime-dependencies C:/local-evidence/browser
pnpm privacy:source
pnpm privacy:dist
```

實際工具來源 FFmpeg 官方下載頁所列 gyan.dev Windows release essentials，ZIP SHA-256 `B9BBBB3ACECE000CBEEC994F856649354E52C773807841E78908374B24D658FD`；可使用其他可信平台版本，無需綁卡。輸出路徑應在專案外；備份只含假帳號／虛構資料，不複製正式站。

## GPT 接續驗收與未完成

1. **無外部連結、從零開始報名並直接傳檔尚未接上**。目前必須已有 TEST 報名與歌曲位置。下一階段需設計草稿→影片驗證→正式提交的一致性，不可用假 YouTube 網址充數，不可另建重複報名表。
2. **官網仍未開放直接上傳**；沒有 R2 真實雲端桶、雲端 inspector、正式 migration 或部署證據。沒有改正式 Email／報名開關。雲端容量、費用與開通必須另外決定。
3. 手機上傳／後台窄版是桌機 Chrome 的390px viewport實測；真實 iOS／Android、尼泊爾行動網路、HEVC／ProRes轉檔、斷電後持久化／惡意檔案沙箱與完整雲端備份還原仍待驗收。所有欄位及驗證現階段僅本機 TEST。
4. 既有Excel仍輸出原作品資訊與原外部連結；私有媒體須以登入後的授權播放器查看，沒有建立公開分享網址。
5. 正式53項驗收母檔不因本機通過而自動勾選；本次增加可重現的上傳與授權證據，正式金流、投票、真人資格文件及早期線上評分維持原有關閉／前線管理政策。

交付以新的 draft 整合 PR 為準，PR225／PR226 不覆寫；兩份既有 Google Drive 母檔續寫版本、成功／失敗紀錄、證據ZIP與剩餘缺口，供另一台電腦／GPT接續。
