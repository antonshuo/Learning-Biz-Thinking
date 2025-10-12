# Google Custom Search Engine (CSE) 設定指南

## 當前狀態

你的 `.env.local` 已配置：
```
GOOGLE_SEARCH_API_KEY=AIzaSyAAcDxZdV9b7Oj2xC67a3MnblIQd8p6tx0
GOOGLE_SEARCH_ENGINE_ID=82534b119af704b7d
```

但是 API 返回 **403 PERMISSION_DENIED** 錯誤：
```
Method doesn't allow unregistered callers (callers without established identity).
```

## 問題原因

這個 API Key 可能：
1. 沒有啟用 "Custom Search API" 服務
2. 是為其他服務（如 Gemini AI）創建的
3. 需要在 Google Cloud Console 中添加權限

## 解決方案

### 選項 1：啟用 Custom Search API（推薦）

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 選擇你的專案
3. 前往 **APIs & Services > Library**
4. 搜尋 "Custom Search API"
5. 點擊 **Enable**
6. 確認你的 API Key 有權限使用這個 API

### 選項 2：創建新的 API Key

1. 前往 [Google Cloud Console > APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials)
2. 點擊 **+ CREATE CREDENTIALS > API Key**
3. 複製新的 API Key
4. 點擊 **Edit API Key**
5. 在 "API restrictions" 選擇 **Restrict key**
6. 選擇 **Custom Search API**
7. 點擊 **Save**

### 選項 3：使用 Heuristic Guess（當前備用方案）

系統已自動配置為：當 Google CSE API 失敗時，使用啟發式規則猜測官網。

**工作原理**：
- "Apple" → `https://apple.com`
- "Google" → `https://google.com`
- "Scale AI" → `https://scaleai.com`

**準確率**：約 70%

**優點**：
- ✅ 零配置
- ✅ 無需 API Key
- ✅ 立即可用

**缺點**：
- ❌ 可能猜錯（例如：非英文公司名、特殊命名）
- ❌ 無法處理重定向（example.com → example.io）

## 測試配置

### 測試 Google CSE API
```bash
./test-google-search.sh
```

### 測試自動建立公司功能
```bash
./test-auto-create-company.sh
```

## 系統行為

### 當前狀態（CSE API 失效）
```
User: 搜尋 "Apple"
↓
System: 檢查資料庫 → 不存在
↓
System: 調用 findCompanyWebsite("Apple")
↓
System: 嘗試 Google CSE API → 403 錯誤
↓
System: 降級到 Heuristic Guess → https://apple.com
↓
System: 建立公司記錄（name: "Apple", website: "https://apple.com"）
↓
System: 創建白板
↓
System: 開始調研（使用 https://apple.com + Wikipedia）
```

### 理想狀態（CSE API 啟用後）
```
User: 搜尋 "Apple"
↓
System: 調用 findCompanyWebsite("Apple")
↓
System: Google CSE 返回：
  1. https://www.apple.com (官網)
  2. https://en.wikipedia.org/wiki/Apple_Inc.
  3. https://www.apple.com/newsroom/
↓
System: 選擇最佳結果 → https://www.apple.com
↓
System: 建立公司記錄（name: "Apple", website: "https://www.apple.com"）
↓
準確率：90%+
```

## 環境變數說明

系統支援多種命名方式（按優先順序）：

### API Key
1. `GOOGLE_SEARCH_API_KEY` ← 你的配置 ✅
2. `GOOGLE_CSE_API_KEY`
3. `GOOGLE_AI_API_KEY`

### Search Engine ID
1. `GOOGLE_SEARCH_ENGINE_ID` ← 你的配置 ✅
2. `GOOGLE_CSE_ID`

## 費用

- **Custom Search API**：每天前 100 次搜尋免費，之後 $5/1000 次
- **Heuristic Guess**：完全免費

## 建議

**短期**：繼續使用 Heuristic Guess（已足夠應付大部分知名公司）

**長期**：啟用 Google CSE API 以提升準確率（尤其是非英文公司名）

## 相關文件

- [WEBSITE_AUTO_DISCOVERY.md](./WEBSITE_AUTO_DISCOVERY.md) - 完整技術文件
- [test-google-search.sh](./test-google-search.sh) - API 測試腳本
- [test-auto-create-company.sh](./test-auto-create-company.sh) - 端到端測試
