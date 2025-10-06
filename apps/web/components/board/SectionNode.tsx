'use client'

import { memo, useState } from 'react'
import { NodeProps, NodeResizer } from 'reactflow'
import { cn } from '@/lib/utils'

interface SectionData {
  label: string
  color?: string
}

export const SectionNode = memo(({ data, selected }: NodeProps<SectionData>) => {
  const [isEditing, setIsEditing] = useState(false)
  const [label, setLabel] = useState(data.label)

  const handleDoubleClick = () => setIsEditing(true)
  const handleBlur = () => {
    setIsEditing(false)
    // TODO: 調用 API 更新 label
  }

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={200}
        minHeight={150}
        className="border-2 border-dashed border-gray-400"
      />

      <div
        className={cn(
          'w-full h-full rounded-2xl border-2 border-dashed',
          'bg-gray-50/50 backdrop-blur-sm',
          selected ? 'border-gray-400' : 'border-gray-300'
        )}
      >
        <div className="p-3">
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={(e) => e.key === 'Enter' && handleBlur()}
              className="bg-transparent border-none outline-none text-sm font-medium text-gray-600"
              autoFocus
            />
          ) : (
            <div
              onDoubleClick={handleDoubleClick}
              className="text-sm font-medium text-gray-600 cursor-text"
            >
              {label}
            </div>
          )}
        </div>
      </div>
    </>
  )
})

SectionNode.displayName = 'SectionNode'
