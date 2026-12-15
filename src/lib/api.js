import { BASE_PATH } from './asset.js'

const API_PREFIX = `${BASE_PATH}api/v1`
const TOKEN_KEY = 'trustdans-access-token'
const LEGACY_SESSION_KEY = 'trustdans-demo-session'

const FIELD_HINTS = {
  username: 'Имя пользователя — от 2 до 40 символов.',
  email: 'Проверьте адрес электронной почты.',
  password: 'Пароль — от 8 символов (не длиннее 72 байт).',
  login: 'Введите имя пользователя или почту.',
  name: 'Укажите имя или название (не длиннее допустимого).',
  phone: 'Телефон — не длиннее 32 символов.',
  role: 'Роль или студия — не длиннее 60 символов.',
  text: 'Отзыв — от 10 до 1000 символов.',
  data: 'Проект слишком большой для сохранения.',
  plan: 'Выберите тариф из списка.',
}

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message)
    this.status = status
    this.details = details
  }
}

let unauthorizedHandler = null

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

function storage() {
  return typeof window === 'undefined' ? null : window.localStorage
}

export function getToken() {
  return storage()?.getItem(TOKEN_KEY) || ''
}

export function setToken(token) {
  storage()?.setItem(TOKEN_KEY, token)
  storage()?.removeItem(LEGACY_SESSION_KEY)
}

export function clearToken() {
  storage()?.removeItem(TOKEN_KEY)
  storage()?.removeItem(LEGACY_SESSION_KEY)
}

export function isSignedIn() {
  return Boolean(getToken())
}

function validationMessage(details) {
  if (!Array.isArray(details) || !details.length) return 'Проверьте заполненные поля.'
  const field = [...(details[0].loc || [])].reverse().find((part) => typeof part === 'string' && FIELD_HINTS[part])
  return field ? FIELD_HINTS[field] : 'Проверьте заполненные поля.'
}

export async function api(path, { method = 'GET', body, auth = true, keepalive = false } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = auth ? getToken() : ''
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive,
    })
  } catch {
    throw new ApiError(0, 'Сервер TRUST DANCE недоступен. Проверьте, что backend запущен.')
  }

  if (response.status === 204) return null
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (response.ok) return payload

  const error = payload?.error
  let message = error?.message || 'Не удалось выполнить запрос.'
  if (response.status === 422 && message === 'Validation failed') message = validationMessage(error?.details)
  if (response.status >= 500) message = 'На сервере произошла ошибка. Попробуйте ещё раз.'
  if (response.status === 401 && token) {
    clearToken()
    unauthorizedHandler?.(message)
  }
  throw new ApiError(response.status, message, error?.details ?? null)
}
