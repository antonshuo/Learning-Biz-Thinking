'use client'

import { memo, useState, useRef, useEffect } from 'react'
import { Handle, Position, NodeProps } from 'reactflow'
import { cn } from '@/lib/utils'

interface CardData {
  cardType: 'question' | 'answer' | 'note'
  title: string
  content: { text?: string; bullets?: string[]; answer?: string }
  citations?: Array<{ title: string; url: string }>
  onUpdateCard?: (id: string, updates: any) => void
  onDeleteCard?: (id: string) => void
}

export const CardNode = memo(({ id, data, selected }: NodeProps<CardData>) => {
  const isQuestion = data.cardType === 'question'
  const isAnswer = data.cardType === 'answer'
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [isEditingContent, setIsEditingContent] = useState(false)
  const [editedTitle, setEditedTitle] = useState(data.title)
  const [editedContent, setEditedContent] = useState(
    data.content.answer || data.content.text || ''
  )
  const titleInputRef = useRef<HTMLInputElement>(null)
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null)

  // 同步 data 的變化到編輯狀態
  useEffect(() => {
    if (!isEditingTitle) {
      setEditedTitle(data.title)
    }
  }, [data.title, isEditingTitle])

  useEffect(() => {
    if (!isEditingContent) {
      setEditedContent(data.content.answer || data.content.text || '')
    }
  }, [data.content.answer, data.content.text, isEditingContent])

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus()
      titleInputRef.current.select()
    }
  }, [isEditingTitle])

  useEffect(() => {
    if (isEditingContent && contentTextareaRef.current) {
      contentTextareaRef.current.focus()
    }
  }, [isEditingContent])

  const handleTitleSave = () => {
    if (data.onUpdateCard && editedTitle.trim() !== data.title) {
      data.onUpdateCard(id, { title: editedTitle.trim() })
    }
    setIsEditingTitle(false)
  }

  const handleContentSave = () => {
    if (data.onUpdateCard && editedContent.trim() !== (data.content.answer || data.content.text || '')) {
      const contentKey = data.content.answer !== undefined ? 'answer' : 'text'
      data.onUpdateCard(id, {
        content: { ...data.content, [contentKey]: editedContent.trim() }
      })
    }
    setIsEditingContent(false)
  }

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleTitleSave()
    } else if (e.key === 'Escape') {
      setEditedTitle(data.title)
      setIsEditingTitle(false)
    }
  }

  const handleContentKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleContentSave()
    } else if (e.key === 'Escape') {
      setEditedContent(data.content.answer || data.content.text || '')
      setIsEditingContent(false)
    }
  }

  return (
    <>
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-blue-500" />
      <Handle type="target" position={Position.Left} className="w-3 h-3 !bg-blue-500" />

      <div
        className={cn(
          'bg-white rounded-xl shadow-sm border-2 transition-all',
          'hover:shadow-md min-w-[280px] max-w-[400px]',
          selected ? 'border-blue-500' : 'border-gray-200'
        )}
      >
        {/* Header */}
        <div className={cn(
          'px-4 py-3 border-b relative group',
          isQuestion ? 'bg-purple-50 border-purple-100' :
          isAnswer ? 'bg-green-50 border-green-100' :
          'bg-gray-50 border-gray-100'
        )}>
          <div className="flex items-center justify-between gap-2">
            <span className={cn(
              'text-xs font-semibold uppercase tracking-wide',
              isQuestion ? 'text-purple-600' :
              isAnswer ? 'text-green-600' :
              'text-gray-600'
            )}>
              {data.cardType}
            </span>
            {data.onDeleteCard && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (window.confirm('確定要刪除此卡片嗎？')) {
                    data.onDeleteCard!(id)
                  }
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded text-gray-400 hover:text-red-600"
                title="刪除卡片"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>
          {isEditingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={handleTitleKeyDown}
              className="w-full text-base font-semibold mt-1 text-gray-900 bg-white border border-blue-500 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          ) : (
            <h3
              className="text-base font-semibold mt-1 text-gray-900 cursor-text hover:bg-white/50 rounded px-2 py-1 -mx-2"
              onDoubleClick={() => setIsEditingTitle(true)}
            >
              {data.title}
            </h3>
          )}
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-2">
          {(data.content.answer || data.content.text) && (
            isEditingContent ? (
              <textarea
                ref={contentTextareaRef}
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                onBlur={handleContentSave}
                onKeyDown={handleContentKeyDown}
                rows={4}
                className="w-full text-sm text-gray-700 leading-relaxed bg-white border border-blue-500 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            ) : (
              <p
                className="text-sm text-gray-700 leading-relaxed cursor-text hover:bg-gray-50 rounded px-2 py-1 -mx-2 whitespace-pre-wrap"
                onDoubleClick={() => setIsEditingContent(true)}
              >
                {data.content.answer || data.content.text}
              </p>
            )
          )}

          {data.content.bullets && data.content.bullets.length > 0 && (
            <ul className="text-sm space-y-1">
              {data.content.bullets.map((bullet, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-600">
                  <span className="text-blue-500 mt-0.5">•</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Citations */}
        {data.citations && data.citations.length > 0 && (
          <div className="px-4 pb-3 pt-2 border-t border-gray-100">
            <div className="flex flex-wrap gap-1.5">
              {data.citations.map((cite, i) => (
                <a
                  key={i}
                  href={cite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200
                           text-gray-600 hover:text-gray-900 transition-colors"
                >
                  {cite.title}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-blue-500" />
      <Handle type="source" position={Position.Right} className="w-3 h-3 !bg-blue-500" />
    </>
  )
})

CardNode.displayName = 'CardNode'
