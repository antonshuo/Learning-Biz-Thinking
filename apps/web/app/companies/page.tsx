'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import useSWR from 'swr'
import type { Company } from '@/types'
import { CompanyList } from '@/components/CompanyList'
import { SearchBar } from '@/components/SearchBar'
import { INDUSTRY_CATEGORIES, getIndustryKeywords } from '@/lib/industries'
import Link from 'next/link'
import React from 'react'

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
})

export default function CompaniesPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const industryParam = searchParams.get('industry')

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(industryParam)

  // 當 URL 參數變化時更新選中的產業
  useEffect(() => {
    setSelectedIndustry(industryParam)
  }, [industryParam])

  // 構建 API URL
  const buildApiUrl = () => {
    const params = new URLSearchParams()

    if (searchQuery) {
      params.set('q', searchQuery)
    }

    if (selectedIndustry) {
      // 將產業 ID 轉換為關鍵字進行搜尋
      const keywords = getIndustryKeywords(selectedIndustry)
      if (keywords.length > 0) {
        params.set('industry', keywords.join(','))
      }
    }

    return `/api/companies/search?${params.toString()}`
  }

  // 使用 SWR 自動處理 loading/error/success 狀態
  const { data, error, isLoading } = useSWR(
    buildApiUrl(),
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  )

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  const handleIndustryChange = (industryId: string | null) => {
    setSelectedIndustry(industryId)
    if (industryId) {
      router.push(`/companies?industry=${industryId}`)
    } else {
      router.push('/companies')
    }
  }

  // 判斷當前 UI 狀態
  const isEmpty = data && data.data.length === 0
  const hasError = Boolean(error)
  const isSuccess = data && data.data.length > 0

  const currentCategory = selectedIndustry
    ? INDUSTRY_CATEGORIES.find(c => c.id === selectedIndustry)
    : null

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Link href="/" className="text-blue-600 hover:text-blue-700">
              ← 返回首頁
            </Link>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {currentCategory ? (
              <>
                {currentCategory.icon} {currentCategory.name}
              </>
            ) : (
              '搜尋新創公司'
            )}
          </h1>
          <p className="text-gray-600">
            {currentCategory
              ? currentCategory.description
              : '探索 YC 和其他加速器的優秀新創公司'}
          </p>
        </div>

        {/* Search Bar */}
        <SearchBar onSearch={handleSearch} />

        {/* Industry Filter Pills */}
        <div className="mt-6 mb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleIndustryChange(null)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                !selectedIndustry
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
            >
              全部產業
            </button>
            {INDUSTRY_CATEGORIES.map((category) => (
              <button
                key={category.id}
                onClick={() => handleIndustryChange(category.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  selectedIndustry === category.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                }`}
              >
                {category.icon} {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="mt-8">
          {isLoading && <LoadingState />}
          {hasError && <ErrorState message={error.message} />}
          {isEmpty && <EmptyState query={searchQuery} onCreateBoard={() => {
            if (searchQuery) {
              router.push(`/boards/new?company=${encodeURIComponent(searchQuery)}`)
            }
          }} />}
          {isSuccess && (
            <div>
              <div className="mb-4 text-sm text-gray-600">
                找到 {data.data.length} 家公司
                {data.pagination?.total && ` (共 ${data.pagination.total} 家)`}
              </div>
              <CompanyList companies={data.data} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-lg p-6 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ query, onCreateBoard }: { query: string; onCreateBoard: () => void }) {
  const [isCreating, setIsCreating] = React.useState(false)

  const handleCreateBoard = async () => {
    setIsCreating(true)
    try {
      await onCreateBoard()
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="bg-white rounded-lg p-12 text-center">
      <div className="text-6xl mb-4">🔍</div>
      <h3 className="text-xl font-semibold mb-2">找不到相關公司</h3>
      <p className="text-gray-600 mb-6">
        {query
          ? `沒有符合 "${query}" 的搜尋結果`
          : '目前沒有可顯示的公司'}
      </p>
      {query && (
        <div className="mt-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 max-w-lg mx-auto">
            <p className="text-sm text-blue-900">
              <strong>💡 提示：</strong>此公司尚未在資料庫中。<br />
              系統將自動建立公司記錄，讓你立即開始 AI 調研！
            </p>
          </div>
          <button
            onClick={handleCreateBoard}
            disabled={isCreating}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? '建立中...' : `為 "${query}" 建立分析白板 →`}
          </button>
          <p className="text-sm text-gray-500 mt-3">
            系統會自動建立公司記錄並開始調研
          </p>
        </div>
      )}
    </div>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
      <div className="text-6xl mb-4">⚠️</div>
      <h3 className="text-xl font-semibold text-red-800 mb-2">載入失敗</h3>
      <p className="text-red-600 mb-4">{message}</p>
      <p className="text-sm text-red-500">SWR 將自動重試...</p>
    </div>
  )
}