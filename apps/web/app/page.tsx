import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center space-y-8">
        <h1 className="text-4xl font-bold">新創分析研究平台</h1>
        <p className="text-xl text-gray-600">AI驅動的新創公司研究與分析</p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/companies"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            搜尋公司
          </Link>
          <Link
            href="/boards/demo"
            className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
          >
            白板示範
          </Link>
        </div>
      </div>
    </main>
  )
}