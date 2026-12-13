import { reactive, watch } from 'vue'
import { DEFAULT_DURATION_FRAMES, DEFAULT_FPS, normalizeTimeline } from './timeline'

const STORAGE_KEY = 'trustdans-studio-demo-v1'

function createId(prefix = 'item') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function createProject(name = 'Новый проект') {
  const actorA = createId('actor')
  const actorB = createId('actor')
  return {
    id: createId('project'),
    name,
    createdAt: 'Только что',
    updatedAt: 'Сохранён сейчас',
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

function initialState() {
  const first = createProject('Постановка для выступления')
  first.id = 'project-showcase'
  first.createdAt = 'Сегодня, 10:42'
  first.updatedAt = 'Сохранён 2 минуты назад'
  const second = createProject('Танец для фестиваля')
  second.id = 'project-festival'
  second.createdAt = 'Вчера, 18:20'
  second.updatedAt = 'Сохранён вчера'
  return {
    profile: { name: 'Михаил Зубенко', email: 'mikhail@example.com', phone: '+7 900 123-45-67' },
    subscription: { plan: 'Базовая версия', status: 'Пробный период', expires: 'ещё 14 дней', price: 400 },
    projects: [first, second],
    activeProjectId: first.id,
    library: {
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
        { id: 'music-1', name: 'Танцевальный этюд', artist: 'TrustDans library', duration: '02:48', category: 'Поп', bpm: 124 },
        { id: 'music-2', name: 'Ритм города', artist: 'TrustDans library', duration: '03:12', category: 'Хип-хоп', bpm: 96 },
        { id: 'music-3', name: 'Тихая сцена', artist: 'TrustDans library', duration: '02:21', category: 'Блюз', bpm: 78 },
        { id: 'music-4', name: 'Импульс', artist: 'TrustDans library', duration: '03:04', category: 'Рок', bpm: 132 },
      ],
      models: [
        { id: 'model-01', name: 'Модель_1', type: 'Женщина', referenceIndex: 0, description: 'Первая модель из приложенного каталога.' },
        { id: 'model-02', name: 'Модель_2', type: 'Женщина', referenceIndex: 1, description: 'Вторая модель из приложенного каталога.' },
        { id: 'model-03', name: 'Модель_3', type: 'Женщина', referenceIndex: 2, description: 'Третья модель из приложенного каталога.' },
        { id: 'model-04', name: 'Модель_4', type: 'Женщина', referenceIndex: 3, description: 'Четвёртая модель из приложенного каталога.' },
        { id: 'model-male-placeholder', name: 'Мужская модель', type: 'Мужчина', referenceIndex: null, description: 'Отдельный рендер модели не предоставлен.' },
        { id: 'model-child-placeholder', name: 'Детская модель', type: 'Ребёнок', referenceIndex: null, description: 'Отдельный рендер модели не предоставлен.' },
      ],
    },
  }
}

function readState() {
  const defaults = initialState()
  if (typeof window === 'undefined') return defaults
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
    if (!saved || !Array.isArray(saved.projects) || !saved.projects.length) return defaults
    const savedProjects = saved.projects.map((item, index) => {
      const template = createProject(item.name || `Проект ${index + 1}`)
      const { frame, controlPoints, animations, layers, musicTrack, timeline, ...projectData } = item
      const migratedTimeline = normalizeTimeline(timeline || {}, { frame, controlPoints, animations, layers, musicTrack })
      const scene = { ...template.scene, ...item.scene }
      delete scene.hints
      const actors = Array.isArray(item.actors) ? item.actors.map((actor, actorIndex) => ({ ...template.actors[actorIndex % template.actors.length], ...actor })) : template.actors
      const validModelIds = new Set(defaults.library.models.map((model) => model.id))
      actors.forEach((actor, actorIndex) => {
        const wasLegacyModel = ['model-woman', 'model-man', 'model-child'].includes(actor.modelId)
        if (!validModelIds.has(actor.modelId)) actor.modelId = `model-0${(actorIndex % 4) + 1}`
        if (wasLegacyModel) {
          actor.modelId = `model-0${(actorIndex % 4) + 1}`
          actor.type = 'Женщина'
        }
      })
      if (migratedTimeline.audioTrack && !migratedTimeline.audioTrack.assetId) migratedTimeline.audioTrack = null
      return {
        ...template,
        ...projectData,
        scene,
        timeline: migratedTimeline,
        actors,
        history: Array.isArray(item.history) ? item.history : template.history,
      }
    })
    const library = { ...defaults.library, ...saved.library }
    const defaultModels = new Map(defaults.library.models.map((model) => [model.id, model]))
    const oldSeedIds = new Set(['model-woman', 'model-man', 'model-child'])
    const savedModels = Array.isArray(saved.library?.models) ? saved.library.models : []
    const customModels = savedModels
      .filter((model) => !oldSeedIds.has(model.id) && !defaultModels.has(model.id))
      .map((model) => ({ ...model, referenceIndex: null, description: model.description || 'Пользовательская модель без исходного превью.' }))
    library.models = [...defaults.library.models, ...customModels]
    return {
      ...defaults,
      ...saved,
      profile: { ...defaults.profile, ...saved.profile },
      subscription: { ...defaults.subscription, ...saved.subscription },
      library,
      projects: savedProjects,
    }
  } catch {
    return defaults
  }
}

export const workspace = reactive(readState())
let persistTimer

function persist() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
  } catch {
    // Local persistence is a convenience for this mock, not a requirement for the UI.
  }
}

function schedulePersist() {
  if (typeof window === 'undefined') return
  window.clearTimeout(persistTimer)
  persistTimer = window.setTimeout(persist, 180)
}

watch(workspace, schedulePersist, { deep: true })
if (typeof window !== 'undefined') window.addEventListener('pagehide', persist)

export function getProject(id) {
  return workspace.projects.find((project) => project.id === id)
}

export function addProject(name) {
  const project = createProject(name.trim() || 'Новый проект')
  workspace.projects.unshift(project)
  workspace.activeProjectId = project.id
  return project
}

export function removeProject(id) {
  workspace.projects = workspace.projects.filter((project) => project.id !== id)
  if (workspace.activeProjectId === id) workspace.activeProjectId = workspace.projects[0]?.id || ''
  if (!workspace.projects.length) {
    const project = createProject('Мой первый проект')
    workspace.projects.push(project)
    workspace.activeProjectId = project.id
  }
}

export function addHistory(project, message) {
  if (!project) return
  project.history.unshift(message)
  project.history = project.history.slice(0, 12)
  project.updatedAt = 'Сохранён только что'
}

export function createItemId(prefix = 'item') {
  return createId(prefix)
}
