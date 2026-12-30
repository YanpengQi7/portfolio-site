'use client'

import { useSyncExternalStore } from 'react'
import { applyTheme, readTheme, THEME_EVENT, THEME_STORAGE_KEY } from '@/lib/theme-client'

function subscribe(onStoreChange: () => void) {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const handleThemeChange = () => {
    onStoreChange()
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      onStoreChange()
    }
  }

  window.addEventListener(THEME_EVENT, handleThemeChange)
  window.addEventListener('storage', handleStorage)

  return () => {
    window.removeEventListener(THEME_EVENT, handleThemeChange)
    window.removeEventListener('storage', handleStorage)
  }
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    readTheme,
    () => 'dark',
  )

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(nextTheme)
      }}
      className="fixed bottom-5 right-5 z-[90] glass rounded-full p-1.5 text-sm sm:px-4 sm:py-2.5 font-medium text-foreground shadow-[0_18px_50px_rgba(0,0,0,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_65px_rgba(0,0,0,0.18)]"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="flex items-center gap-2">
        <span
          className="theme-toggle-orb flex h-7 w-7 items-center justify-center rounded-full border border-current/10 bg-current/5"
          aria-hidden="true"
        >
          {theme === 'light' ? (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3c-.01.2-.01.39-.01.59A7.5 7.5 0 0018.41 11c.2 0 .39 0 .59-.01z" />
            </svg>
          ) : (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path strokeLinecap="round" d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
            </svg>
          )}
        </span>
        <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
      </span>
    </button>
  )
}
