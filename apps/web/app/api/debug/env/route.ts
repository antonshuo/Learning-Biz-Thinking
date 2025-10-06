// Debug route - 檢查環境變數是否正確載入
// ⚠️ 本檔案僅用於本機 debug，上線前請移除
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function GET() {
  return NextResponse.json({
    note: '⚠️ Debug route - 移除方式：刪除 app/api/debug 整個目錄',
    env: {
      LLM_PROVIDER: process.env.LLM_PROVIDER,
      USE_MOCK_RESEARCH: process.env.USE_MOCK_RESEARCH,
      GEMINI_MODEL: process.env.GEMINI_MODEL,
      hasGeminiKey: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY),
      geminiKeyPrefix: process.env.GEMINI_API_KEY?.slice(0, 10) || 'not set',
      hasOpenAI: !!process.env.OPENAI_API_KEY,
      hasAnthropic: !!process.env.ANTHROPIC_API_KEY,
      hasGoogleSearchAPI: !!process.env.GOOGLE_SEARCH_API_KEY,
      hasGoogleSearchEngineID: !!process.env.GOOGLE_SEARCH_ENGINE_ID,
    },
  })
}
