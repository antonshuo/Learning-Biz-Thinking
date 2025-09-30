'use client'

import type { Company } from '@/types'
import Link from 'next/link'

interface CompanyListProps {
  companies: Company[]
}

export function CompanyList({ companies }: CompanyListProps) {
  return (
    <div className="space-y-4">
      {companies.map((company) => (
        <CompanyCard key={company.id} company={company} />
      ))}
    </div>
  )
}

function CompanyCard({ company }: { company: Company }) {
  return (
    <div className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition border border-gray-200">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold mb-1">{company.name}</h3>
          {company.yc_batch && (
            <span className="inline-block px-2 py-1 bg-orange-100 text-orange-700 text-xs font-medium rounded">
              YC {company.yc_batch}
            </span>
          )}
        </div>
        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 text-sm"
          >
            網站 →
          </a>
        )}
      </div>

      {company.description && (
        <p className="text-gray-600 mb-4">{company.description}</p>
      )}

      <div className="flex flex-wrap gap-3 text-sm text-gray-500">
        {company.industry && (
          <span className="flex items-center gap-1">
            <span className="font-medium">產業:</span> {company.industry}
          </span>
        )}
        {company.location && (
          <span className="flex items-center gap-1">
            <span className="font-medium">地點:</span> {company.location}
          </span>
        )}
        {company.fundingStage && (
          <span className="flex items-center gap-1">
            <span className="font-medium">階段:</span> {company.fundingStage}
          </span>
        )}
        {company.totalFunding && (
          <span className="flex items-center gap-1">
            <span className="font-medium">總融資:</span> $
            {(company.totalFunding / 1000000).toFixed(1)}M
          </span>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <Link
          href={`/boards/new?companyId=${company.id}`}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          建立分析白板 →
        </Link>
      </div>
    </div>
  )
}