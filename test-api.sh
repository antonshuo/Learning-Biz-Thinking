#!/bin/bash

echo "Testing Startup Research Platform API"
echo "======================================"
echo ""

BASE_URL="http://localhost:8000"

# Test health endpoint
echo "1. Testing health endpoint..."
curl -s "$BASE_URL/health" | jq '.'
echo ""

# Test API root
echo "2. Testing API root..."
curl -s "$BASE_URL/api" | jq '.'
echo ""

# Test categories
echo "3. Testing question categories..."
curl -s "$BASE_URL/api/questions/categories" | jq '.'
echo ""

# Test question templates
echo "4. Testing question templates..."
curl -s "$BASE_URL/api/questions/templates" | jq '.'
echo ""

echo "✅ API tests completed!"