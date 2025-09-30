import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '新創分析研究平台',
  description: 'AI驅動的新創公司研究與分析平台',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className="antialiased">{children}</body>
    </html>
  )
}