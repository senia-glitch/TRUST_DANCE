import { ref } from 'vue'

// Colour theme: dark (brand default) or light. index.html applies the saved value before the first paint.
const STORAGE_KEY = 'trustdans-theme'
const THEMES = ['dark', 'light']

function storedTheme() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return THEMES.includes(value) ? value : 'dark'
  } catch {
    return 'dark'
  }
}

export const theme = ref(typeof window === 'undefined' ? 'dark' : storedTheme())

function apply(value) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = value
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'light' ? '#f6f2ee' : '#0b0809')
}

export function setTheme(value) {
  if (!THEMES.includes(value)) return
  theme.value = value
  apply(value)
  try { window.localStorage.setItem(STORAGE_KEY, value) } catch { /* storage may be blocked */ }
}

export function toggleTheme() {
  setTheme(theme.value === 'dark' ? 'light' : 'dark')
}

export function initTheme() {
  apply(theme.value)
}
