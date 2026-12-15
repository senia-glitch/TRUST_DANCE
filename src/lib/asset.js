// Base path the app is served from: '/' locally, e.g. '/trustdans/' behind a shared domain.
// Set at build time by TRUSTDANS_BASE_PATH (vite.config.js); plain Node tests fall back to '/'.
export const BASE_PATH = import.meta.env?.BASE_URL ?? '/'

// '/images/x.webp' -> '/trustdans/images/x.webp' for files from public/.
export function asset(path) {
  return BASE_PATH + String(path).replace(/^\/+/, '')
}
