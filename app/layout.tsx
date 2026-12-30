import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import CursorLight from '@/components/cursor-light'
import ThemeInitScript from '@/components/theme-init-script'
import CommandPalette from '@/components/command-palette'
import ThemeToggle from '@/components/theme-toggle'
import { HOME, SITE_URL, pageMetadata } from '@/lib/site'
import './globals.css'

const schibsted = localFont({
  src: './fonts/schibsted-grotesk-latin-wght-normal.woff2',
  weight: '400 900',
  variable: '--font-schibsted',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata(HOME),
  // A page that sets no address of its own, such as "not found", must not claim to be the home page.
  alternates: undefined,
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
        <CursorLight />
        {children}
        <CommandPalette />
        <ThemeToggle />
        <Analytics />
      </body>
    </html>
  )
}
