import Link from 'next/link'
import { INDUSTRY_CATEGORIES } from '@/lib/industries'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            新創分析研究平台
          </h1>
          <p className="text-xl text-gray-600">
            探索 YC 和全球優秀新創公司，AI 驅動深度調研
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-16">
          <Link href="/companies">
            <div className="relative group cursor-pointer">
              <input
                type="text"
                placeholder="搜尋任何公司，立即開始調研..."
                className="w-full px-6 py-4 text-lg border-2 border-gray-300 rounded-full focus:outline-none focus:border-blue-500 transition shadow-sm group-hover:shadow-md"
                readOnly
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                🔍
              </div>
            </div>
          </Link>
          <p className="text-sm text-gray-500 text-center mt-2">
            輸入任何公司名稱，即使不在資料庫中也能立即建立分析白板
          </p>
        </div>

        {/* Industry Categories */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-center mb-6">
            探索熱門產業 🔥
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {INDUSTRY_CATEGORIES.map((category) => (
              <Link
                key={category.id}
                href={`/companies?industry=${category.id}`}
                className="group"
              >
                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 hover:border-blue-500 hover:shadow-lg transition-all duration-200 h-full">
                  <div className="text-4xl mb-3">{category.icon}</div>
                  <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition">
                    {category.name}
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {category.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-4 justify-center mt-12">
          <Link
            href="/companies"
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md hover:shadow-lg font-medium"
          >
            瀏覽所有公司
          </Link>
          <Link
            href="/boards/demo"
            className="px-8 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition shadow-md hover:shadow-lg font-medium"
          >
            白板示範
          </Link>
        </div>
      </div>
    </main>
  )
}