#!/bin/bash

# 測試自動建立公司功能

echo "======================================"
echo "測試：自動建立公司並進行調研"
echo "======================================"
echo ""

# 測試公司名稱
COMPANY_NAME="Tesla"

echo "Step 1: 建立新公司記錄"
echo "公司名稱: $COMPANY_NAME"
echo ""

CREATE_RESPONSE=$(curl -s -X POST http://localhost:3000/api/companies \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"$COMPANY_NAME\",
    \"website\": \"https://tesla.com\",
    \"description\": \"$COMPANY_NAME - 測試自動建立\"
  }")

echo "API 回應:"
echo "$CREATE_RESPONSE" | jq .
echo ""

# 提取 company ID
COMPANY_ID=$(echo "$CREATE_RESPONSE" | jq -r '.company.id')
IS_NEW=$(echo "$CREATE_RESPONSE" | jq -r '.isNew')

if [ "$COMPANY_ID" = "null" ]; then
  echo "❌ 錯誤：無法建立公司"
  exit 1
fi

echo "✅ 公司 ID: $COMPANY_ID"
echo "✅ 是否新建: $IS_NEW"
echo ""

echo "======================================"
echo "Step 2: 使用新公司 ID 進行調研"
echo "======================================"
echo ""

RESEARCH_RESPONSE=$(curl -s -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d "{
    \"questionText\": \"$COMPANY_NAME 的核心產品是什麼？\",
    \"category\": \"what\",
    \"companyId\": \"$COMPANY_ID\",
    \"companyName\": \"$COMPANY_NAME\"
  }")

echo "調研結果:"
echo "$RESEARCH_RESPONSE" | jq .
echo ""

# 檢查是否成功
if echo "$RESEARCH_RESPONSE" | jq -e '.answer' > /dev/null; then
  echo "✅ 調研成功！"
  echo ""
  echo "答案預覽:"
  echo "$RESEARCH_RESPONSE" | jq -r '.answer' | head -c 200
  echo "..."
  echo ""
  echo "來源數量: $(echo "$RESEARCH_RESEARCH" | jq '.sources | length')"
  echo "信心分數: $(echo "$RESEARCH_RESPONSE" | jq -r '.confidence')"
else
  echo "❌ 調研失敗"
  echo "錯誤: $(echo "$RESEARCH_RESPONSE" | jq -r '.error')"
fi

echo ""
echo "======================================"
echo "測試完成"
echo "======================================"
