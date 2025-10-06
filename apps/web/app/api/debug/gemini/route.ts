// Debug route - 測試 Gemini API 是否可用
// ⚠️ 本檔案僅用於本機 debug，上線前請移除
import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'GEMINI_API_KEY 或 GOOGLE_AI_API_KEY 未設定',
          solution: '請在 .env.local 中設定有效的 Gemini API key',
        },
        { status: 400 }
      )
    }

    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite'
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: modelName })

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: '回覆 OK 兩個字' }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 10,
      },
    })

    const response = result.response
    const text = response.text()

    return NextResponse.json({
      success: true,
      model: modelName,
      response: text,
      keyPrefix: apiKey.slice(0, 10),
      note: '⚠️ Debug route - 移除方式：刪除 app/api/debug 整個目錄',
    })
  } catch (error: any) {
    console.error('[debug/gemini] error:', error)
    return NextResponse.json(
      {
        error: error?.message || 'Unknown error',
        statusCode: error?.status || error?.statusCode || 'unknown',
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
        suggestion: 'API key 可能已過期或無效，請重新生成',
      },
      { status: 500 }
    )
  }
}
