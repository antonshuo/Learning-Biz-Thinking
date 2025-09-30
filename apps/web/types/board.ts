export interface Board {
  id: string
  userId: string | null
  title: string
  description: string | null
  createdAt: Date
  updatedAt: Date
}

export interface BoardWithCards extends Board {
  cards: Card[]
}

import type { Card } from './card'