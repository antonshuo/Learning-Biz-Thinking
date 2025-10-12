# 修復：防止使用錯誤公司資料（Moonshot AI Bug）

## 問題描述

當用戶搜尋不在資料庫中的公司時，系統會使用 Moonshot AI 的資料作為 fallback，而不是用戶設定的公司資料。

## 根本原因

1. **[lib/research/index.ts:26](apps/web/lib/research/index.ts#L26)** - 當沒有 `companyId` 時，允許使用 `companyName` 建立 fallback 物件
2. **Wikipedia fetcher** 會用這個名稱進行搜尋，可能抓到同名但不同的公司
3. **沒有 domain 驗證機制**，無法確認來源是否屬於正確公司

## 修復方案

### 1. 強制要求 companyId（最小改動）

**檔案：`apps/web/lib/research/index.ts`**

```diff
  // 1. 從資料庫取公司資料（強制要求 companyId）
+ if (!companyId) {
+   throw new Error('companyId is required for research. Cannot proceed without database record.')
+ }
+
- const companyInfo = companyId
-   ? await getCompanyFromDB(companyId)
-   : { id: '', name: companyName }
+ const companyInfo = await getCompanyFromDB(companyId)
```

### 2. API 端點防護

**檔案：`apps/web/app/api/research/ask/route.ts`**

```diff
async function handleGroundedResearch(body: any) {
  const { questionText, category, companyId, companyName: providedCompanyName } = body

+ // 強制要求 companyId - 禁止使用 fallback
+ if (!companyId) {
+   console.error('[API] Research rejected: companyId is required')
+   return NextResponse.json(
+     {
+       error: 'companyId is required',
+       details: 'Cannot perform research without a valid company ID from database. Please create the company first.',
+     },
+     { status: 400 }
+   )
+ }
```

### 3. Domain 驗證機制（根治）

**檔案：`apps/web/lib/research/source-processor.ts`**

新增 `isSourceRelevantToCompany()` 函數：

- **官網來源**：嚴格 domain 匹配
- **Wikipedia**：標題/內容必須包含公司名稱
- **其他來源**：基本名稱檢查

```typescript
function isSourceRelevantToCompany(source: ResearchSource, companyInfo: CompanyBasicInfo): boolean {
  const companyName = companyInfo.name.toLowerCase()
  const sourceDomain = extractDomain(source.url)

  // 1. 官網來源：嚴格 domain 匹配
  if (source.sourceType === 'official' && companyInfo.website) {
    const expectedDomain = extractDomain(companyInfo.website)
    const isMatch = sourceDomain === expectedDomain || sourceDomain.endsWith(`.${expectedDomain}`)

    if (!isMatch) {
      console.log(`[domain-guard] Rejected official source: ${sourceDomain} != ${expectedDomain}`)
    }

    return isMatch
  }

  // 2. Wikipedia：檢查標題是否包含公司名稱
  if (source.sourceType === 'wikipedia') {
    const titleLower = source.title.toLowerCase()
    const contentLower = source.content.toLowerCase()
    const isMatch = titleLower.includes(companyName) || contentLower.includes(companyName)

    if (!isMatch) {
      console.log(`[domain-guard] Rejected Wikipedia: title="${source.title}" does not match "${companyInfo.name}"`)
    }

    return isMatch
  }

  // 3. 其他來源：基本名稱檢查
  const titleLower = source.title.toLowerCase()
  const contentLower = source.content.slice(0, 500).toLowerCase()

  return titleLower.includes(companyName) || contentLower.includes(companyName)
}
```

## 修改檔案清單

1. ✅ `apps/web/lib/research/index.ts` - 強制要求 companyId
2. ✅ `apps/web/app/api/research/ask/route.ts` - API 端點防護
3. ✅ `apps/web/lib/research/source-processor.ts` - Domain 驗證機制

## 驗收測試

### 測試 1：沒有 companyId 的請求應被拒絕

```bash
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{
    "questionText": "這家公司的核心產品是什麼？",
    "category": "what",
    "companyName": "TestCompany"
  }'

# 預期結果：400 Bad Request
# {"error":"companyId is required","details":"Cannot perform research without a valid company ID from database. Please create the company first."}
```

### 測試 2：有效的 companyId 請求應成功

```bash
# 假設 Airbnb 的 companyId 是 "abc-123"
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{
    "questionText": "Airbnb 的核心產品是什麼？",
    "category": "what",
    "companyId": "abc-123",
    "companyName": "Airbnb"
  }'

# 預期結果：200 OK
# 回傳的 sources 應該只包含 Airbnb 相關的來源，不會有 Moonshot AI
```

### 測試 3：檢查伺服器日誌

當 domain 不匹配時，應該看到：

```
[domain-guard] Rejected Wikipedia: title="Moonshot AI" does not match "YourCompany"
[Research] After dedup & domain guard: X unique sources
```

## 未來改進（可選）

如果需要支援「公司不在 DB」的場景，可以建立 `/api/admin/ingest/company` 端點：

1. 接收公司名稱
2. 使用 Google CSE 搜尋基本資料
3. 建立新的 company 記錄
4. 返回 `company_id`
5. 前端再用這個 ID 建立白板

## 影響範圍

- ✅ 不影響白板 UI 和卡片結構
- ✅ 不影響現有有 `companyId` 的請求
- ✅ 只會拒絕缺少 `companyId` 的新請求（符合預期行為）

## Server Log 範例

成功的請求：
```
[API] Starting grounded research for: Airbnb
[API] Company ID: abc-123
[Research] Company info: { id: 'abc-123', name: 'Airbnb', website: 'https://airbnb.com' }
[Research] Collected 2 raw sources
[Research] After dedup & domain guard: 2 unique sources
[llm] provider=gemini model=gemini-2.5-flash-lite
[Research] Generated answer with confidence 0.75
```

被拒絕的請求：
```
[API] Research rejected: companyId is required
```

Domain 驗證拒絕：
```
[domain-guard] Rejected Wikipedia: title="Moonshot AI" does not match "Airbnb"
```
