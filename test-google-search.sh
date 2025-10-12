#!/bin/bash

# 測試 Google Search API 整合

echo "🔍 Testing Google CSE Integration..."
echo ""

# 讀取環境變數
source apps/web/.env.local

echo "Environment Check:"
echo "  GOOGLE_SEARCH_API_KEY: ${GOOGLE_SEARCH_API_KEY:0:20}..."
echo "  GOOGLE_SEARCH_ENGINE_ID: $GOOGLE_SEARCH_ENGINE_ID"
echo ""

# 測試 API 是否可用
QUERY="Apple official website"
URL="https://www.googleapis.com/customsearch/v1?key=${GOOGLE_SEARCH_API_KEY}&cx=${GOOGLE_SEARCH_ENGINE_ID}&q=${QUERY}&num=3"

echo "Testing Google CSE API..."
echo "Query: $QUERY"
echo ""

RESPONSE=$(curl -s "$URL")

# 檢查是否有錯誤
if echo "$RESPONSE" | grep -q '"error"'; then
  echo "❌ API Error:"
  echo "$RESPONSE" | jq '.error'
  exit 1
fi

# 顯示結果
echo "✅ API Response:"
echo "$RESPONSE" | jq '.items[] | {title: .title, link: .link}'

echo ""
echo "🎉 Google CSE is working!"
