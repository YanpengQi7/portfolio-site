import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import ThemeInitScript from '@/components/theme-init-script'
import CommandPalette from '@/components/command-palette'
import ThemeToggle from '@/components/theme-toggle'
import './globals.css'

const schibsted = localFont({
  src: './fonts/schibsted-grotesk-latin-wght-normal.woff2',
  weight: '400 900',
  variable: '--font-schibsted',
})

export const metadata: Metadata = {
  title: 'Yanpeng Qi — Senior SRE & AI Builder',
  description: 'Senior SRE at Instacart. AI tools for incident response, and tests that break servers and databases on purpose to see what users get.',
  metadataBase: new URL('https://yanpengqi.com'),
  openGraph: {
    title: 'Yanpeng Qi — Senior SRE & AI Builder',
    description: 'Senior SRE at Instacart. AI tools for incident response, and tests that break servers and databases on purpose to see what users get.',
    url: 'https://yanpengqi.com',
    siteName: 'Yanpeng Qi',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yanpeng Qi — Senior SRE & AI Builder',
    description: 'Senior SRE at Instacart. AI tools for incident response, and tests that break servers and databases on purpose to see what users get.',
  },
  icons: {
    icon: '/icon',
    shortcut: '/icon',
    apple: '/icon',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${schibsted.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <ThemeInitScript />
        {children}
        <CommandPalette />
        <ThemeToggle />
        <Analytics />
      </body>
    </html>
  )
}
