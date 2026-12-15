import { reactive, watch } from 'vue'
import { api, clearToken } from './api'
import { DEFAULT_DURATION_FRAMES, DEFAULT_FPS, normalizeTimeline } from './timeline'

// Library catalogs and uploaded-media descriptions stay in this browser (files live in IndexedDB).
const STORAGE_KEY = 'trustdans-studio-demo-v1'
const SAVE_DELAY_MS = 700

function createId(prefix = 'item') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function createProjectContent() {
  const actorA = createId('actor')
  const actorB = createId('actor')
  return {
    view: '3d',
    scene: { type: 'Главная сцена', lighting: 'Тёплый свет', shadows: true, brightness: 68, fov: 60, width: 12, depth: 8, cameraX: 50, cameraY: 42, background: true },
    timeline: normalizeTimeline({
      fps: DEFAULT_FPS,
      durationFrames: DEFAULT_DURATION_FRAMES,
      currentFrame: 24,
      layers: [{ id: createId('layer'), name: 'Основной слой' }],
      keyframes: [
        { id: createId('key'), actorId: actorA, x: 18, y: 62, frame: 0 },
        { id: createId('key'), actorId: actorA, x: 33, y: 43, frame: 20 },
        { id: createId('key'), actorId: actorA, x: 55, y: 66, frame: 42 },
        { id: createId('key'), actorId: actorA, x: 78, y: 37, frame: 68 },
        { id: createId('key'), actorId: actorB, x: 30, y: 74, frame: 0 },
        { id: createId('key'), actorId: actorB, x: 65, y: 72, frame: 40 },
      ],
      clips: [
        { id: createId('clip'), name: 'Руки вверх', actorId: actorA, startFrame: 14, endFrame: 35 },
        { id: createId('clip'), name: 'Разворот', actorId: actorB, startFrame: 48, endFrame: 70 },
      ],
      audioTrack: null,
    }),
    actors: [
      { id: actorA, modelId: 'model-01', name: 'Модель_1', type: 'Женщина', x: 41, y: 49, color: '#35c29a', hidden: false, frozen: false },
      { id: actorB, modelId: 'model-02', name: 'Модель_2', type: 'Женщина', x: 63, y: 57, color: '#7974c9', hidden: false, frozen: false },
    ],
    note: 'Проверить финальную смену рисунка на 00:08',
    history: ['Добавлены две модели', 'Создана траектория движения'],
  }
}

function defaultLibrary() {
  return {
    motions: [
      { id: 'motion-arms', name: 'Руки вверх', duration: '00:05', category: 'Энергия', description: 'Название из макета; rig-файл движения не приложен.' },
      { id: 'motion-turn', name: 'Разворот', duration: '00:04', category: 'Переходы', description: 'Название из макета; rig-файл движения не приложен.' },
      { id: 'motion-jump', name: 'Прыжок', duration: '00:03', category: 'Энергия', description: 'Название из макета; rig-файл движения не приложен.' },
      { id: 'motion-step', name: 'Шаг в сторону', duration: '00:06', category: 'Переходы', description: 'Название из макета; rig-файл движения не приложен.' },
    ],
    videos: [
      { id: 'video-demo-1', name: 'Пробная запись 01', duration: '00:18', added: 'Сегодня', kind: 'Личная запись' },
      { id: 'video-demo-2', name: 'Репетиция · фрагмент', duration: '00:32', added: 'Вчера', kind: 'Личная запись' },
    ],
    music: [
      { id: 'music-1', name: 'Танцевальный этюд', artist: 'TRUST DANCE library', duration: '02:48', category: 'Поп', bpm: 124 },
      { id: 'music-2', name: 'Ритм города', artist: 'TRUST DANCE library', duration: '03:12', category: 'Хип-хоп', bpm: 96 },
      { id: 'music-3', name: 'Тихая сцена', artist: 'TRUST DANCE library', duration: '02:21', category: 'Блюз', bpm: 78 },
      { id: 'music-4', name: 'Импульс', artist: 'TRUST DANCE library', duration: '03:04', category: 'Рок', bpm: 132 },
    ],
    models: [
      { id: 'model-01', name: 'Модель_1', type: 'Женщина', referenceIndex: 0, description: 'Первая модель из приложенного каталога.' },
      { id: 'model-02', name: 'Модель_2', type: 'Женщина', referenceIndex: 1, description: 'Вторая модель из приложенного каталога.' },
      { id: 'model-03', name: 'Модель_3', type: 'Женщина', referenceIndex: 2, description: 'Третья модель из приложенного каталога.' },
      { id: 'model-04', name: 'Модель_4', type: 'Женщина', referenceIndex: 3, description: 'Четвёртая модель из приложенного каталога.' },
      { id: 'model-male-placeholder', name: 'Мужская модель', type: 'Мужчина', referenceIndex: null, description: 'Отдельный рендер модели не предоставлен.' },
      { id: 'model-child-placeholder', name: 'Детская модель', type: 'Ребёнок', referenceIndex: null, description: 'Отдельный рендер модели не предоставлен.' },
    ],
  }
}

function readLibrary() {
  const defaults = defaultLibrary()
  if (typeof window === 'undefined') return { library: defaults, activeProjectId: '' }
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
    if (!saved) return { library: defaults, activeProjectId: '' }
    const library = { ...defaults, ...saved.library }
    const defaultModels = new Map(defaults.models.map((model) => [model.id, model]))
    const oldSeedIds = new Set(['model-woman', 'model-man', 'model-child'])
    const savedModels = Array.isArray(saved.library?.models) ? saved.library.models : []
    const customModels = savedModels
      .filter((model) => !oldSeedIds.has(model.id) && !defaultModels.has(model.id))
      .map((model) => ({ ...model, referenceIndex: null, description: model.description || 'Пользовательская модель без исходного превью.' }))
    library.models = [...defaults.models, ...customModels]
    return { library, activeProjectId: typeof saved.activeProjectId === 'string' ? saved.activeProjectId : '' }
  } catch {
    return { library: defaults, activeProjectId: '' }
  }
}

function emptyAccount() {
  return {
    profile: { name: '', email: '', phone: '', username: '' },
    subscription: { plan: '', status: '', expires: '', price: 0, code: '', planId: '', daysLeft: 0 },
    projects: [],
  }
}

const stored = readLibrary()
export const workspace = reactive({
  ...emptyAccount(),
  library: stored.library,
  activeProjectId: stored.activeProjectId,
  loaded: false,
  saveState: 'saved',
})

function persistLibrary() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ library: workspace.library, activeProjectId: workspace.activeProjectId }))
  } catch {
    // The library cache is a convenience; the editor keeps working without it.
  }
}

let libraryTimer
watch(() => [workspace.library, workspace.activeProjectId], () => {
  if (typeof window === 'undefined') return
  window.clearTimeout(libraryTimer)
  libraryTimer = window.setTimeout(persistLibrary, 180)
}, { deep: true })

// ---------- formatting ----------

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

function plural(count, one, few, many) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

function savedLabel(isoDate) {
  const date = new Date(isoDate)
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Сохранён только что'
  if (minutes < 60) return `Сохранён ${minutes} ${plural(minutes, 'минуту', 'минуты', 'минут')} назад`
  return `Сохранён ${dateFormat.format(date)}`
}

function applySubscription(data) {
  workspace.subscription = {
    plan: data.plan_title,
    planId: data.plan,
    status: data.status_title,
    code: data.status,
    price: data.price,
    daysLeft: data.days_left,
    expires: `${data.days_left} ${plural(data.days_left, 'день', 'дня', 'дней')}`,
  }
}

function applyProfile(data) {
  workspace.profile = { name: data.name, email: data.email, phone: data.phone, username: data.username }
}

// ---------- projects <-> server ----------

function hydrateProject(item) {
  const template = createProjectContent()
  const data = item.data && typeof item.data === 'object' ? item.data : {}
  const { frame, controlPoints, animations, layers, musicTrack, timeline, ...rest } = data
  const migratedTimeline = normalizeTimeline(timeline || template.timeline, { frame, controlPoints, animations, layers, musicTrack })
  if (migratedTimeline.audioTrack && !migratedTimeline.audioTrack.assetId) migratedTimeline.audioTrack = null
  const scene = { ...template.scene, ...rest.scene }
  delete scene.hints
  const validModelIds = new Set(workspace.library.models.map((model) => model.id))
  const actors = Array.isArray(rest.actors)
    ? rest.actors.map((actor, index) => ({ ...template.actors[index % template.actors.length], ...actor }))
    : template.actors
  actors.forEach((actor, index) => {
    if (!validModelIds.has(actor.modelId)) actor.modelId = `model-0${(index % 4) + 1}`
  })
  return {
    id: String(item.id),
    name: item.name,
    createdAt: dateFormat.format(new Date(item.created_at)),
    updatedAt: savedLabel(item.updated_at),
    view: rest.view || '3d',
    scene,
    timeline: migratedTimeline,
    actors,
    note: typeof rest.note === 'string' ? rest.note : '',
    history: Array.isArray(rest.history) ? rest.history : [],
  }
}

function serializeProject(project) {
  return {
    name: project.name,
    data: {
      view: project.view,
      scene: project.scene,
      timeline: project.timeline,
      actors: project.actors,
      note: project.note,
      history: project.history,
    },
  }
}

const lastSaved = new Map()
const saving = new Map()
let saveTimer
let saveErrorShown = false
let saveErrorHandler = null

export function onSaveError(handler) {
  saveErrorHandler = handler
}

function rememberSaved(project) {
  lastSaved.set(project.id, JSON.stringify(serializeProject(project)))
}

function pendingProjects() {
  return workspace.projects.filter((project) => lastSaved.get(project.id) !== JSON.stringify(serializeProject(project)))
}

async function saveProject(project) {
  const snapshot = serializeProject(project)
  const text = JSON.stringify(snapshot)
  if (lastSaved.get(project.id) === text) return
  const previous = saving.get(project.id) || Promise.resolve()
  const current = previous.catch(() => {}).then(async () => {
    if (lastSaved.get(project.id) === text) return
    const saved = await api(`/projects/${project.id}`, { method: 'PUT', body: snapshot })
    lastSaved.set(project.id, text)
    project.updatedAt = savedLabel(saved.updated_at)
  })
  saving.set(project.id, current)
  return current
}

async function flushProjects() {
  const pending = pendingProjects()
  if (!pending.length) {
    workspace.saveState = 'saved'
    return
  }
  workspace.saveState = 'saving'
  try {
    await Promise.all(pending.map(saveProject))
    workspace.saveState = pendingProjects().length ? 'saving' : 'saved'
    saveErrorShown = false
  } catch (error) {
    workspace.saveState = 'error'
    if (error?.status === 404) {
      // Project was removed elsewhere: stop trying to save it.
      pending.forEach((project) => rememberSaved(project))
    }
    if (!saveErrorShown) {
      saveErrorShown = true
      saveErrorHandler?.(error?.message || 'Не удалось сохранить проект.')
    }
    scheduleSave(5000)
  }
}

export async function saveNow() {
  if (typeof window !== 'undefined') window.clearTimeout(saveTimer)
  workspace.saveState = 'saving'
  try {
    await Promise.all(pendingProjects().map(saveProject))
    workspace.saveState = 'saved'
  } catch (error) {
    workspace.saveState = 'error'
    scheduleSave(5000)
    throw error
  }
}

function scheduleSave(delay = SAVE_DELAY_MS) {
  if (typeof window === 'undefined') return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(flushProjects, delay)
}

watch(() => workspace.projects, () => {
  if (!workspace.loaded) return
  if (pendingProjects().length) {
    workspace.saveState = 'saving'
    scheduleSave()
  }
}, { deep: true })

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (!workspace.loaded) return
    pendingProjects().forEach((project) => {
      api(`/projects/${project.id}`, { method: 'PUT', body: serializeProject(project), keepalive: true }).catch(() => {})
    })
  })
}

// ---------- account lifecycle ----------

let loading = null

export function loadAccount() {
  if (workspace.loaded) return Promise.resolve()
  if (!loading) {
    loading = (async () => {
      const [profile, subscription, projects] = await Promise.all([api('/me'), api('/subscription'), api('/projects')])
      applyProfile(profile)
      applySubscription(subscription)
      workspace.projects = projects.items.map(hydrateProject)
      workspace.projects.forEach(rememberSaved)
      workspace.loaded = true
      if (!workspace.projects.length) await addProject('Мой первый проект')
      if (!getProject(workspace.activeProjectId)) workspace.activeProjectId = workspace.projects[0]?.id || ''
    })().finally(() => {
      loading = null
    })
  }
  return loading
}

export function resetAccount() {
  if (typeof window !== 'undefined') window.clearTimeout(saveTimer)
  Object.assign(workspace, emptyAccount(), { loaded: false, saveState: 'saved' })
  lastSaved.clear()
  saving.clear()
}

export async function signOut() {
  if (workspace.loaded) await flushProjects().catch(() => {})
  clearToken()
  resetAccount()
}

export async function updateProfile(changes) {
  applyProfile(await api('/me', { method: 'PUT', body: changes }))
}

export async function checkout(plan, accountType) {
  const result = await api('/subscription/checkout', { method: 'POST', body: { plan, account_type: accountType } })
  applySubscription(result)
  return result
}

export function getProject(id) {
  return workspace.projects.find((project) => project.id === String(id))
}

export async function addProject(name) {
  const created = await api('/projects', {
    method: 'POST',
    body: { name: name.trim() || 'Новый проект', data: createProjectContent() },
  })
  const project = hydrateProject(created)
  workspace.projects.unshift(project)
  rememberSaved(workspace.projects[0])
  workspace.activeProjectId = project.id
  return workspace.projects[0]
}

export async function removeProject(id) {
  await api(`/projects/${id}`, { method: 'DELETE' })
  lastSaved.delete(String(id))
  workspace.projects = workspace.projects.filter((project) => project.id !== String(id))
  if (workspace.activeProjectId === String(id)) workspace.activeProjectId = workspace.projects[0]?.id || ''
  if (!workspace.projects.length) await addProject('Мой первый проект')
}

export function addHistory(project, message) {
  if (!project) return
  project.history.unshift(message)
  project.history = project.history.slice(0, 12)
}

export function createItemId(prefix = 'item') {
  return createId(prefix)
}
