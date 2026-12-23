# 交通報時 APP（TransitETA）— Remote 雲端交接文件

> 本文件供 Remote / Cloud 開發環境及後續 AI Agent 快速接手 `tim01008/TransitETA` 專案之用。
>
> - **線上正式網址（GitHub Pages）**：https://tim01008.github.io/TransitETA/
> - **GitHub 倉庫**：https://github.com/tim01008/TransitETA （Branch：`main`，Root 目錄直接發佈）
> - **Google Drive 備份**：`TransitETA` 資料夾（帳號 `tim0100123@gmail.com`）

---

## 1. App 目標功能與使用技術

### 核心定位
專為**屯門碼頭／海翠花園**居民打造嘅**個人專屬香港公共交通即時到站 PWA**，主打**白底簡潔、高密度一頁多睇、零廣告、零後端伺服器**，電腦同手機瀏覽器都開到，並可「加入主畫面」當原生 App 使用。

### 三大分頁（底部導覽列次序：`屋企（海翠）` | `附近定位` | `菁田`）
1. **屋企（海翠）**：固定顯示屋企（屯門碼頭／海翠花園及湖景邨湖畔樓）19 組常用路線即時到站分鐘，支援交通類型篩選列、「自訂路線」開關、交通類型 `▲▼` 自訂排序、每 30 秒自動刷新。
2. **附近定位**：透過瀏覽器 GPS（或「模擬」屯門碼頭按鈕）掃描 1km 內附近車站，**預設優先顯示「向屯門碼頭／屯門南方向」**，同路線來回合併為單一行並提供行內 **`⇄ 轉方向`** 細掣即時原位切換；同樣支援交通類型篩選、自訂隱藏路線及與「屋企」同步嘅類型排序。
3. **菁田**：專為由屯門出發去**菁田邨**而設，同頁對比 **屯門市中心 `K54`** vs **港鐵兆康站（北）`K54A`／`K54`**，頂部自動計埋約 10 分鐘輕鐵車程給出智能轉車建議，下方同時顯示由菁田邨離開返兆康／市中心嘅 `K54` / `K54A` 班次。

### 使用技術與官方免費 API
- **純前端靜態 PWA**：原生 HTML5 + CSS3 + ES Modules JavaScript（零框架、零打包步驟、零後端）。
- **本機狀態儲存**：`localStorage`（記低自訂路線開關同類型排序）＋ `sessionStorage`（快取九巴全港車站清單加速 GPS 計算）。
- **離線與更新機制**：Service Worker（[sw.js](sw.js)），採用 **Network-First（優先聯網，離線 fallback cache）**。
- **直駁 5 個香港政府官方開放數據 API（全部已實測支援 `Access-Control-Allow-Origin: *`）**：
  - **九巴 KMB / 龍運 LWB**：`https://data.etabus.gov.hk/v1/transport/kmb/...`
  - **城巴 Citybus**：`https://rt.data.gov.hk/v2/transport/citybus/...`
  - **港鐵輕鐵 LRT**：`https://rt.data.gov.hk/v1/transport/mtr/lrt/getSchedule?station_id={id}`
  - **港鐵巴士 MTR Bus**：`POST https://rt.data.gov.hk/v1/transport/mtr/bus/getSchedule`
  - **綠色專線小巴 GMB**：`https://data.etagmb.gov.hk/eta/route-stop/{routeId}/{routeSeq}/{stopSeq}`
  - **富裕小輪渡輪**：內置屯門 ⇄ 東涌／沙螺灣／大澳平日及假日參考船期計算。

---

## 2. 目前已完成與未完成／後續進度

### ✅ 已完成
- [x] **「屋企（海翠）」完整 19 組路線**（全部採用官方實測驗證嘅站點 ID）：
  - 九巴：`59X`、`59M`、`59A`、`259B`、`N260`、`259D/X`（湖景邨湖畔樓上車）
  - 城巴／龍運：`B3/NB3`、`A33`、`E33/P`、`962/X`（湖景邨湖畔樓上車）
  - 輕鐵：`507`、`610`、`614/P`、`615/P`（雙色圓圈＋每班車 P 車小標籤）
  - 港鐵巴士：`506`、`K52`
  - 專線小巴：`44`、`44B1/N`
  - 渡輪：富裕小輪（屯門 ⇄ 東涌／沙螺灣／大澳）
- [x] **「附近定位」完整 18 組雙向路線**（1km 範圍內自動合併同站車坑及來回方向，全部附 `⇄ 轉方向` 細掣，已補齊屯門碼頭一帶九巴／龍運／城巴／輕鐵／港鐵巴士／小巴／渡輪，以及屯門市中心／兆康／菁田 `K54`、`K54A`）。
- [x] **「菁田」專用對比分頁**（`K54` 屯門市中心 vs `K54A`/`K54` 兆康站北＋自動轉車建議＋菁田邨回程）。
- [x] **自訂顯示路線開關**（「屋企」與「附近定位」各自獨立記憶）＋ **交通類型 `▲▼` 自訂排序**（兩頁同步套用）。
- [x] **白底淺色高密度主題**（每行約 50px 高）、香港官方交通公司代表色、輕鐵每條線官方彩色圓圈／雙色圓圈。
- [x] **GitHub Pages 自動部署上線**（`v14`）及 Google Drive 備份。

### ⬜ 未完成／後續可選擴展
- [ ] **跨裝置同步設定**：目前自訂路線開關與排序只存於個別瀏覽器嘅 `localStorage`，如日後需要跨手機／電腦同步，可透過 Google Apps Script 串接 Google Sheet。
- [ ] **全港範圍 GPS 動態掃描城巴／專線小巴／港鐵巴士**：目前 GPS 動態全港掃描覆蓋九巴／龍運及輕鐵全線；城巴、港鐵巴士、專線小巴喺 `附近定位` 係以 `NEARBY_EXTRA_STOPS`（屯門碼頭＋菁田一帶常用站）為主，如離開屯門區想睇其他區城巴／小巴，需擴充對應全港站點索引。
- [ ] **自訂新增「屋企／常用」路線 UI**：目前增減路線列表需直接改 `data/homeRoutes.js`。

---

## 3. 資料夾結構與主要檔案說明

```text
TransitETA/
├── index.html           # 主頁面結構（Header、3 個 View、底部 3 分頁導覽、自訂路線與排序 Modal）
├── styles.css           # 白底淺色主題、高密度卡片樣式、香港交通公司官方色碼、輕鐵單色／雙色圓圈與小標籤
├── app.js               # 前端狀態管理、localStorage 讀寫與舊 ID 遷移、30 秒自動刷新、GPS 定位、菁田轉車建議邏輯
├── api.js               # 串接 KMB/LWB、Citybus、LRT、MTR Bus、GMB 官方 API、渡輪船期計算、附近 1km 路線合併與方向優先排序
├── manifest.json        # PWA 設定（名稱、主題色 #ffffff、SVG icon、standalone 模式）
├── sw.js                # Service Worker（Network-First 策略；每次發佈改動需遞增 CACHE_NAME）
├── data/
│   ├── homeRoutes.js    # HOME_ROUTES（屋企 19 組）、CHINGTIN_ROUTES（菁田 5 站）、CATEGORIES、HOME_COORDS
│   └── lrtStations.js   # 香港輕鐵 68 個主要車站 ID 與 GPS 座標表（供附近定位計算距離）
├── serve.ps1            # Windows 本機零依賴 PowerShell 靜態伺服器（預設 Port 8765）
├── Start-Preview.bat    # Windows 一鍵啟動本機預覽批次檔
└── HANDOFF.md           # 本交接文件
```

### 關鍵 `localStorage` Keys（`app.js`）
- `tm_pier_visible_routes_v1`：屋企頁啟用中嘅路線 ID 清單（含舊版拆分 ID 自動遷移至 `-pair` ID 邏輯）
- `tm_nearby_hidden_routes_v1`：附近定位頁用戶手動隱藏嘅路線 ID 清單
- `tm_category_order_v1`：交通類型自訂排序陣列（預設 `['kmb', 'ctb_lwb', 'lrt', 'mtrbus', 'gmb', 'ferry']`）

---

## 4. 啟動、建置與測試指令

### 建置（Build）
- **無需建置**：純靜態 ES Modules，直接由任何靜態 HTTP 伺服器提供服務即可。
- **重要發佈步驟**：每次修改程式碼前／後，**必須遞增 `sw.js` 第 1 行嘅 `CACHE_NAME`**（現為 `'transit-eta-v14'` → 下次改為 `'transit-eta-v15'`），確保手機 PWA 立即更新而唔會食舊緩存。

### 本機／雲端預覽啟動
```bash
# Linux / macOS / Remote Cloud Sandbox（最常用）
python3 -m http.server 8765

# 或使用 Node.js
npx serve -l 8765 .
```
```powershell
# Windows 本機（無需安裝 Python/Node）
powershell -NoProfile -ExecutionPolicy Bypass -File ".\serve.ps1" -Port 8765
```
啟動後打開 `http://localhost:8765/` 預覽。

### 測試重點清單
1. **屋企（海翠）**：確認 19 組路線載入即時到站時間、無 Console Error；測試 `自訂路線` 開關與 `▲▼` 類型排序。
2. **附近定位**：點擊 `模擬`（模擬屯門碼頭座標），確認出現 18 組附近路線、預設向屯門碼頭／屯門南方向、每條路線均有 `⇄ 轉方向` 細掣並可原位切換。
3. **菁田**：確認頂部智能轉車建議條正常顯示、`去菁田邨`（3 行）與 `離開菁田邨`（2 行）即時班次載入正常。

### 發佈到線上（GitHub Pages）
```bash
git add -A
git commit -m "描述改動內容"
git push origin main
```
Push 後約 **1 分鐘**，GitHub Pages（https://tim01008.github.io/TransitETA/）會自動生效。

---

## 5. 之前定好嘅規則、設計決定與已知問題

### 語言與風格規則
- **溝通與介面語言**：預設使用**繁體中文（香港／廣東話自然風格）**；站名與路線名跟香港官方習慣。
- **極簡高密度白底設計**：白底淺灰背景（`#f4f6f9` 配純白卡片 `#ffffff`），每行高度壓縮至約 `50px` 以方便一頁睇多條線，避免多餘裝飾。

### 路線顏色與標誌規範
- **九巴 KMB**：官方紅 `#d9232e` 白字
- **龍運 LWB**：官方橙 `#f37021` 白字
- **城巴 CTB**：官方黃 `#ffde00` 配城巴藍邊框 `#004ea2` 及藍字
- **港鐵巴士 MTR Bus**：官方深藍 `#003c71` 白字
- **綠色專線小巴 GMB**：官方綠 `#007a3d` 白字配黃底邊
- **富裕小輪 Ferry**：海洋藍 `#0077b6` 白字
- **輕鐵 LRT**：**白底圓圈＋官方路線色外框**（`505` 紅、`507` 綠、`610` 深啡、`614` 淺藍、`614P` 粉紅、`615` 黃、`615P` 深青藍等）；合併路線（`614/P`、`615/P`）採用 `conic-gradient` **雙色圓圈**。

### 路線合併與站點決定
- **同站日／夜或全日／繁時／P 車合併規則**：
  - 已合併：`614/P`、`615/P`、`B3/NB3`、`962/X`、`E33/P`、`259D/X`、`44B1/N`（小巴 `44` 往上是獨立線，**不可**同 `44B1/N` 合併）。
  - 合併行嘅每班到站時間前面**必須保留小標籤**（`renderTrainPill`），讓用戶一眼分清係咪 P 車／通宵車／繁時線。
- **剔除單程線**：`962A` 因官方確認只有單程早繁無回程，已按用戶要求由清單移除。
- **屋企特定上車點**：`259D/X`（KMB `216AEF6F6541ECF1`，`dir: 'O'`）及 `962/X`（CTB `002011`，`dir: 'O'`）已固定為 **湖景邨湖畔樓**。
- **附近定位預設方向**：以 `directionPriority()` 優先顯示「向屯門碼頭／屯門南方向」（唔限終點站必須係屯門碼頭，經過或返屯門南／龍門居／悅湖／美樂／三聖／屯門市中心都優先排前）。
- **底部導覽次序**：固定為 **`屋企（海翠）` | `附近定位` | `菁田`**（`菁田` 放最右邊）。

### 已知問題與注意事項
1. **Service Worker 緩存**：若忘記更新 `sw.js` 嘅 `CACHE_NAME`，瀏覽器可能會在首次重新整理時短暫顯示舊檔；改動發佈時務必升級版本號。
2. **渡輪時間表**：富裕小輪無官方即時 GPS 到站 API，目前為固定參考船期，實際開船時間以碼頭公告為準。
3. **非服務時間顯示**：通宵線（`N260`）或早繁線（`259B`）於非服務時段會顯示官方 API 回傳嘅「暫無班次資料」，屬正常現象。
4. **GPS 權限限制**：真實 GPS 定位只會喺 `https://`（例如 GitHub Pages）或 `http://localhost` 下運作；開發測試時請使用「模擬」按鈕。
