#!/bin/bash

# 修復驗證腳本：確保不會使用錯誤公司（Moonshot AI）的資料

echo "======================================"
echo "測試 1: 沒有 companyId 的請求應被拒絕"
echo "======================================"
echo ""

curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{
    "questionText": "這家公司的核心產品是什麼？",
    "category": "what",
    "companyName": "TestCompany"
  }' 2>/dev/null | jq .

echo ""
echo "預期結果: 400 Bad Request"
echo '{"error":"companyId is required","details":"Cannot perform research without a valid company ID from database. Please create the company first."}'
echo ""
echo ""

echo "======================================"
echo "測試 2: 搜尋公司以取得有效 companyId"
echo "======================================"
echo ""

COMPANY_DATA=$(curl -s "http://localhost:3000/api/companies/search?q=Airbnb&limit=1" | jq -r '.data[0]')
COMPANY_ID=$(echo "$COMPANY_DATA" | jq -r '.id')
COMPANY_NAME=$(echo "$COMPANY_DATA" | jq -r '.name')

echo "找到公司: $COMPANY_NAME (ID: $COMPANY_ID)"
echo ""

if [ "$COMPANY_ID" = "null" ] || [ -z "$COMPANY_ID" ]; then
  echo "❌ 錯誤：找不到測試公司。請先執行 seed 腳本或使用其他公司名稱"
  exit 1
fi

echo ""
echo "======================================"
echo "測試 3: 使用有效 companyId 進行研究"
echo "======================================"
echo ""

RESPONSE=$(curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d "{
    \"questionText\": \"${COMPANY_NAME} 的核心產品是什麼？\",
    \"category\": \"what\",
    \"companyId\": \"${COMPANY_ID}\",
    \"companyName\": \"${COMPANY_NAME}\"
  }" 2>/dev/null)

echo "$RESPONSE" | jq .

echo ""
echo "======================================"
echo "驗證結果"
echo "======================================"
echo ""

# 檢查回應中的 sources
SOURCES=$(echo "$RESPONSE" | jq -r '.sources[]?.title // empty')

if echo "$SOURCES" | grep -qi "moonshot"; then
  echo "❌ 測試失敗：回應中包含 Moonshot AI 的資料！"
  echo ""
  echo "來源列表："
  echo "$SOURCES"
  exit 1
else
  echo "✅ 測試通過：沒有找到 Moonshot AI 的資料"
  echo ""
  echo "來源列表："
  echo "$SOURCES"
fi

echo ""
echo "======================================"
echo "Server Log 檢查提示"
echo "======================================"
echo ""
echo "請檢查伺服器日誌，確認看到以下訊息："
echo "1. [API] Company ID: ${COMPANY_ID}"
echo "2. [Research] After dedup & domain guard: X unique sources"
echo "3. 如果有 domain 不匹配，應該看到："
echo "   [domain-guard] Rejected Wikipedia: title=\"Moonshot AI\" does not match \"${COMPANY_NAME}\""
echo ""
