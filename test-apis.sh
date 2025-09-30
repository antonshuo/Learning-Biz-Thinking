#!/bin/bash

echo "=== 測試 Companies Search API ==="
curl -s "http://localhost:3000/api/companies/search?q=stripe" | head -20
echo ""
echo ""

echo "=== 測試 Research API (Mock) ==="
curl -s -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  --data-raw '{"questionText":"核心產品是什麼？","category":"what","companyId":"ef5aa5eb-6c96-4612-b440-da59cff7e66d"}' | head -30

echo ""
echo "Done!"