'use client'

import { useState } from 'react'

interface QuestionPanelProps {
  boardId: string
  companyId: string | null
  companyName?: string | null
  onAddCard: (card: any) => void
}

const QUESTION_CATEGORIES = [
  {
    id: 'what',
    label: 'What - 產品與服務',
    questions: [
      '這家公司的核心產品或服務是什麼？',
      '目標客戶群體是誰？',
      '產品的主要功能和特色有哪些？',
      '商業模式是什麼？',
    ],
  },
  {
    id: 'why',
    label: 'Why - 市場機會',
    questions: [
      '為什麼現在是做這件事的好時機？',
      '市場規模和成長潛力如何？',
      '解決了什麼重要問題？',
      '相較競爭對手有什麼優勢？',
    ],
  },
  {
    id: 'how',
    label: 'How - 成長策略',
    questions: [
      '如何獲取客戶？',
      '成長策略是什麼？',
      '如何建立競爭護城河？',
      '未來的擴張計畫？',
    ],
  },
  {
    id: 'who',
    label: 'Who - 團隊背景',
    questions: [
      '創辦人團隊的背景如何？',
      '團隊有什麼獨特優勢？',
      '主要投資人是誰？',
      '顧問和董事會成員有誰？',
    ],
  },
]

export function QuestionPanel({ boardId, companyId, companyName, onAddCard }: QuestionPanelProps) {
  const [isResearching, setIsResearching] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const handleAskQuestion = async (questionText: string, category: string) => {
    setIsResearching(true)
    setSelectedCategory(category)

    try {
      // 1. Add question card first
      const questionCard = {
        cardType: 'question',
        title: questionText,
        content: {
          questionText,
          category,
          status: 'researching',
        },
        positionX: 400,
        positionY: 200,
        width: 350,
        height: 150,
      }
      onAddCard(questionCard)

      // 2. Call research API
      const response = await fetch('/api/research/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText,
          category,
          boardId,
          companyId,
          companyName,
        }),
      })

      const result = await response.json()

      // 檢查是否有錯誤
      if (!response.ok || result.error) {
        const errorMessage = result.details || result.error || '調研失敗'
        console.error('Research API error:', errorMessage)

        // 如果是 companyId required 錯誤，顯示特殊提示
        if (errorMessage.includes('companyId is required')) {
          alert('⚠️ 無法進行調研\n\n此公司尚未加入資料庫。\n請先從搜尋列表中選擇已存在的公司，\n或聯繫管理員新增此公司。')
        } else {
          alert(`調研失敗：${errorMessage}`)
        }
        return
      }

      // 3. Add answer card
      const answerCard = {
        cardType: 'answer',
        title: questionText,
        content: {
          questionId: 'mock-question-id',
          answer: result.answer,
          bullets: result.bullets,
          sources: result.sources,
          confidence: result.confidence,
          gaps: result.gaps,
        },
        positionX: 800,
        positionY: 200,
        width: 400,
        height: 500,
      }
      onAddCard(answerCard)
    } catch (error) {
      console.error('Research failed:', error)
      alert('調研失敗，請重試')
    } finally {
      setIsResearching(false)
      setSelectedCategory(null)
    }
  }

  return (
    <div className="p-4 space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">5W1H 分析框架</h2>
        {companyName && (
          <div className="mb-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-medium text-blue-900">📊 {companyName}</p>
          </div>
        )}
        <p className="text-sm text-gray-600">
          選擇問題開始 AI 調研
        </p>
      </div>

      {QUESTION_CATEGORIES.map((category) => (
        <div key={category.id} className="space-y-2">
          <h3 className="font-medium text-sm text-gray-700">{category.label}</h3>
          <div className="space-y-2">
            {category.questions.map((question, index) => (
              <button
                key={index}
                onClick={() => handleAskQuestion(question, category.id)}
                disabled={isResearching}
                className="w-full text-left p-3 text-sm bg-white rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResearching && selectedCategory === category.id ? (
                  <span className="text-blue-600">🔍 調研中...</span>
                ) : (
                  question
                )}
              </button>
            ))}
          </div>
        </div>
      ))}

      {isResearching && (
        <div className="fixed bottom-4 left-4 right-4 bg-blue-50 border border-blue-200 rounded-lg p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
            <div>
              <div className="font-medium text-blue-900">AI 調研進行中</div>
              <div className="text-sm text-blue-700">正在收集和分析資料...</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}