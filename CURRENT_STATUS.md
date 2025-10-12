# 系統當前狀態與限制

## ✅ 已修復的問題

### Moonshot AI Bug
- ✅ **問題**：系統會錯誤地使用 Moonshot AI 的資料
- ✅ **解決**：強制要求 `companyId`，並實施 domain 驗證機制
- ✅ **驗證**：測試腳本通過，domain 驗證正常運作

### AI 調研功能
- ✅ **Gemini API 已串接**：日誌顯示 `[llm] provider=gemini model=gemini-2.5-flash-lite`
- ✅ **資料庫中的公司可正常調研**：例如 Heptabase、Airbnb 等
- ✅ **來源驗證正常**：官網 + Wikipedia，confidence 0.55-0.85

## ⚠️ 當前限制

### 無法調研不在資料庫的公司

**現象：**
1. 用戶搜尋不在列表的公司（如 Google）
2. 建立白板成功
3. 點擊問題後，系統返回 400 錯誤
4. 顯示錯誤提示：「此公司尚未加入資料庫」

**原因：**
為了防止 Moonshot AI Bug，我們強制要求 `companyId`。如果公司不在資料庫，就無法取得 `companyId`，因此無法進行調研。

**這是設計決策：**
- **安全性優先**：防止抓取錯誤公司的資料
- **資料品質優先**：確保所有調研都基於已驗證的公司記錄

## 🎯 當前工作流程

### 正確的使用方式

1. **搜尋公司**
   - 在搜尋框輸入公司名稱
   - 從搜尋結果中**選擇已存在的公司**

2. **建立白板**
   - 點擊公司卡片上的「建立白板」
   - 系統會自動帶入 `companyId` 和 `companyName`

3. **進行調研**
   - 在白板中點擊 5W1H 問題
   - 系統會：
     - 從資料庫取得公司資訊（name, website）
     - 抓取官網和 Wikipedia 資料
     - 透過 domain 驗證過濾來源
     - 使用 Gemini 生成深度分析

### 不支援的場景

❌ **直接搜尋不在資料庫的公司**
- 例如：搜尋「未知新創 XYZ」
- 系統會顯示「找不到相關公司」
- 無法建立調研白板

❌ **從 URL 手動輸入 companyName**
- 例如：`/boards/new?company=Google`
- 白板會建立，但調研會失敗（返回 400）

## 📊 系統狀態總結

| 功能 | 狀態 | 說明 |
|------|------|------|
| Gemini API | ✅ 正常 | 成功串接，模型：gemini-2.5-flash-lite |
| Domain 驗證 | ✅ 正常 | 成功過濾不相關來源 |
| 資料庫公司調研 | ✅ 正常 | Heptabase, Airbnb 等測試通過 |
| 新公司調研 | ❌ 不支援 | 需要先加入資料庫 |
| Wikipedia 抓取 | ✅ 正常 | 有名稱驗證機制 |
| 官網抓取 | ✅ 正常 | 有 domain 匹配驗證 |

## 🔧 日誌範例

### 成功的調研（Heptabase）
```
[Research] Company info: {
  name: 'Heptabase',
  website: 'https://heptabase.com'
}
[Research] Collected 1 raw sources
[Research] After dedup & domain guard: 1 unique sources
[llm] provider=gemini model=gemini-2.5-flash-lite
[Research] Generated answer with confidence 0.85
POST /api/research/ask 200 in 3496ms ✅
```

### 失敗的調研（無 companyId）
```
[research] Request params: {
  companyId: null,
  companyName: null
}
[API] Research rejected: companyId is required
POST /api/research/ask 400 in 17ms ❌
```

## 💡 未來改進方向

### 選項 1：自動建立公司記錄（推薦）
1. 用戶搜尋不在資料庫的公司
2. 系統使用 Google CSE 搜尋基本資訊
3. 自動建立公司記錄，取得 `companyId`
4. 繼續正常調研流程

### 選項 2：手動新增公司
1. 管理員界面新增公司
2. 填寫基本資訊（name, website, description）
3. 儲存後即可進行調研

### 選項 3：放寬限制（不推薦）
- 允許無 `companyId` 的調研
- 但會增加抓取錯誤資料的風險
- 違背原始修復的目的

## 📝 相關文件

- **修復文件**：[MOONSHOT_FIX.md](MOONSHOT_FIX.md)
- **測試腳本**：[test-moonshot-fix.sh](test-moonshot-fix.sh)
- **改進記錄**：[FIXES_AND_IMPROVEMENTS.md](FIXES_AND_IMPROVEMENTS.md)

---

**最後更新**：2025-10-12
**狀態**：生產可用（Production Ready）
**限制**：僅支援資料庫中的公司
