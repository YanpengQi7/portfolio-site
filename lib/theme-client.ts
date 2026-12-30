'use client'

export type ThemeMode = 'dark' | 'light'

export const THEME_STORAGE_KEY = 'site-theme'
export const THEME_EVENT = 'site-theme-change'

export function readTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'dark'
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme
  }

  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

let fadeTimer: number | undefined

export function applyTheme(theme: ThemeMode) {
  document.documentElement.classList.add('theme-fade')
  window.clearTimeout(fadeTimer)
  fadeTimer = window.setTimeout(() => document.documentElement.classList.remove('theme-fade'), 500)

  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }))
}
