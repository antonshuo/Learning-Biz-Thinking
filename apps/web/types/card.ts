export type CardType = 'company' | 'question' | 'answer' | 'note'

export interface BaseCard {
  id: string
  boardId: string
  cardType: CardType
  title: string
  content: any
  positionX: number
  positionY: number
  width: number
  height: number
  createdAt: Date
  updatedAt: Date
}

export interface CompanyCard extends BaseCard {
  cardType: 'company'
  content: {
    companyId: string
    companyName: string
    industry?: string
    website?: string
  }
}

export interface QuestionCard extends BaseCard {
  cardType: 'question'
  content: {
    questionText: string
    category: 'what' | 'why' | 'how' | 'who'
    status: 'pending' | 'researching' | 'completed'
  }
}

export interface AnswerCard extends BaseCard {
  cardType: 'answer'
  content: {
    questionId: string
    answer: string
    bullets: string[]
    sources: Array<{
      title: string
      url: string
      credibilityScore: number
    }>
    confidence: number
    gaps?: string[]
  }
}

export interface NoteCard extends BaseCard {
  cardType: 'note'
  content: {
    text: string
    color?: string
  }
}

export type Card = CompanyCard | QuestionCard | AnswerCard | NoteCard