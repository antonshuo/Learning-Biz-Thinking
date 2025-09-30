'use client'

import { useState } from 'react'
import useSWR from 'swr'
import type { Company } from '@/types'
import { CompanyList } from '@/components/CompanyList'
import { SearchBar } from '@/components/SearchBar'

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
})

export default function CompaniesPage() {
  const [searchQuery, setSearchQuery] = useState('')

  // 使用 SWR 自動處理 loading/error/success 狀態
  const { data, error, isLoading } = useSWR(
    `/api/companies/search${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  )

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  // 判斷當前 UI 狀態
  const isEmpty = data && data.data.length === 0
  const hasError = Boolean(error)
  const isSuccess = data && data.data.length > 0

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">搜尋新創公司</h1>
          <p className="text-gray-600">
            探索 YC 和其他加速器的優秀新創公司
          </p>
        </div>

        <SearchBar onSearch={handleSearch} />

        <div className="mt-8">
          {isLoading && <LoadingState />}
          {hasError && <ErrorState message={error.message} />}
          {isEmpty && <EmptyState query={searchQuery} />}
          {isSuccess && <CompanyList companies={data.data} />}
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

function EmptyState({ query }: { query: string }) {
  return (
    <div className="bg-white rounded-lg p-12 text-center">
      <div className="text-6xl mb-4">🔍</div>
      <h3 className="text-xl font-semibold mb-2">找不到相關公司</h3>
      <p className="text-gray-600">
        {query
          ? `沒有符合 "${query}" 的搜尋結果`
          : '目前沒有可顯示的公司'}
      </p>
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