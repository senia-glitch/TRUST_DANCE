<script setup>
import { asset } from '../lib/asset.js'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProductHeader from '../components/ProductHeader.vue'
import SceneCanvas from '../components/SceneCanvas.vue'
import TimelinePanel from '../components/TimelinePanel.vue'
import DialogPanel from '../components/DialogPanel.vue'
import { addHistory, createItemId, getProject, saveNow, workspace } from '../lib/workspaceStore'
import { applyMotionKeyframes, createClip, moveAudioTrack, moveClip, moveKeyframe, positionAtFrame, removeClip, removeKeyframe, rescaleFrameCount, trimAudioTrack, trimClip, upsertKeyframe } from '../lib/timeline'
import { createLocalMediaUrl } from '../lib/localMediaStore'
import { parseMotionFile } from '../lib/motionFormat'
import { notify } from '../lib/ui'

const route = useRoute()
const router = useRouter()
const project = computed(() => getProject(route.params.projectId) || getProject(workspace.activeProjectId) || workspace.projects[0])
const selectedActorId = ref('')
const selectedKeyframeId = ref('')
const selectedClipId = ref('')
const activeMode = ref('scene')
const inspectorTab = ref('components')
const activeTool = ref('select')
const viewMode = ref('3d')
const modelTypeFilter = ref('Все')
const modelQuantity = ref(1)
const easing = ref('linear')
const selectedLayerId = ref('')
const selectedModelId = ref('')
const renameDraft = ref('')
const motionFileInput = ref(null)
const audioUrl = ref('')
const createClipDialogOpen = ref(false)
const addModelDialogOpen = ref(false)
const renameDialogOpen = ref(false)
const resetSceneDialogOpen = ref(false)
const removeActorDialogOpen = ref(false)
const actorToRemove = ref(null)
const clipNameDraft = ref('')
let audioLoadToken = 0

const actors = computed(() => project.value?.actors || [])
const timeline = computed(() => project.value?.timeline)
const currentFrame = computed(() => project.value?.timeline.currentFrame ?? 0)
const frame = computed({
  get: () => currentFrame.value,
  set: (value) => setCurrentFrame(value),
})
const selectedActor = computed(() => actors.value.find((actor) => actor.id === selectedActorId.value) || null)
const selectedClip = computed(() => timeline.value?.clips.find((clip) => clip.id === selectedClipId.value) || null)
const modelCatalog = computed(() => workspace.library.models)
const filteredModels = computed(() => modelCatalog.value.filter((model) => modelTypeFilter.value === 'Все' || model.type === modelTypeFilter.value))
const motionCatalog = computed(() => workspace.library.motions)
const selectedLayer = computed(() => timeline.value?.layers.find((layer) => layer.id === selectedLayerId.value) || timeline.value?.layers[0] || null)
const easingOptions = [
  { value: 'linear', label: 'Линейно' },
  { value: 'ease-in-out', label: 'Плавно' },
  { value: 'ease-in', label: 'С ускорением' },
]

watch(() => project.value?.id, (id) => {
  if (!id) return
  workspace.activeProjectId = id
  selectedActorId.value = project.value.actors[0]?.id || ''
  selectedKeyframeId.value = ''
  selectedClipId.value = ''
  viewMode.value = project.value.view || '3d'
  selectedLayerId.value = project.value.timeline.layers[0]?.id || ''
}, { immediate: true })

watch(() => route.query.mode, (mode) => {
  if (['scene', 'model', 'animation', 'settings'].includes(mode)) activeMode.value = mode
}, { immediate: true })

watch(() => project.value?.timeline.audioTrack?.assetId, async (assetId) => {
  const token = ++audioLoadToken
  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
  audioUrl.value = ''
  if (!assetId) return
  try {
    const url = await createLocalMediaUrl(assetId)
    if (token !== audioLoadToken) {
      if (url) URL.revokeObjectURL(url)
      return
    }
    if (url) audioUrl.value = url
    else notify('Аудиофайл из локальной медиатеки не найден. Добавьте его повторно.', 'error')
  } catch {
    notify('Локальный аудиофайл не найден. Выберите его ещё раз в библиотеке.', 'error')
  }
}, { immediate: true })

function setCurrentFrame(value) {
  if (!project.value) return
  project.value.timeline.currentFrame = Math.max(0, Math.min(project.value.timeline.durationFrames, Math.round(Number(value) || 0)))
}

function setMode(mode) {
  activeMode.value = mode
  if (mode === 'scene') activeTool.value = 'select'
  if (mode === 'animation') inspectorTab.value = 'catalog'
}

function addKeyframe() {
  if (!project.value || !selectedActor.value) {
    notify('Выберите модель перед добавлением ключевого кадра.', 'error')
    return
  }
  const position = positionAtFrame(timeline.value, selectedActor.value.id, currentFrame.value, selectedActor.value)
  const keyframe = upsertKeyframe(timeline.value, selectedActor.value.id, currentFrame.value, position, easing.value)
  selectedKeyframeId.value = keyframe.id
  addHistory(project.value, `Сохранён ключевой кадр ${currentFrame.value} для ${selectedActor.value.name}`)
}

function addKeyframeAtCanvas(position) {
  if (!project.value || !selectedActor.value) {
    notify('Добавьте и выберите модель, чтобы поставить ключевой кадр.', 'error')
    setMode('model')
    return
  }
  const keyframe = upsertKeyframe(timeline.value, selectedActor.value.id, currentFrame.value, position, easing.value)
  selectedKeyframeId.value = keyframe.id
  addHistory(project.value, `Позиция ${selectedActor.value.name} изменена на кадре ${currentFrame.value}`)
}

function moveActor({ actorId, x, y }) {
  if (!project.value) return
  const actor = actors.value.find((item) => item.id === actorId)
  if (!actor || actor.frozen) return
  actor.x = x
  actor.y = y
  const keyframe = upsertKeyframe(timeline.value, actorId, currentFrame.value, { x, y }, easing.value)
  selectedKeyframeId.value = keyframe.id
  addHistory(project.value, `Модель «${actor.name}» перемещена на кадре ${currentFrame.value}`)
}

function selectActor(actorId) {
  selectedActorId.value = actorId
  selectedKeyframeId.value = ''
  inspectorTab.value = 'components'
}

function selectKeyframe(keyframeId) {
  const keyframe = timeline.value?.keyframes.find((item) => item.id === keyframeId)
  if (!keyframe) return
  selectedKeyframeId.value = keyframeId
  selectedActorId.value = keyframe.actorId
  setCurrentFrame(keyframe.frame)
}

function updateKeyframe({ id, frame: nextFrame }) {
  if (!moveKeyframe(timeline.value, id, nextFrame)) {
    notify('У этой модели уже есть ключевой кадр на выбранном кадре.', 'error')
    return
  }
  const keyframe = timeline.value.keyframes.find((item) => item.id === id)
  if (keyframe) addHistory(project.value, `Ключевой кадр перемещён на ${keyframe.frame}`)
}

function deleteSelectedKeyframe() {
  if (!selectedKeyframeId.value) return
  removeKeyframe(timeline.value, selectedKeyframeId.value)
  selectedKeyframeId.value = ''
  addHistory(project.value, 'Ключевой кадр удалён')
}

function addModel(model) {
  if (!project.value || !model) return
  const count = Math.max(1, Math.min(8, Math.round(Number(modelQuantity.value) || 1)))
  let lastActor = null
  for (let index = 0; index < count; index += 1) {
    const positionIndex = project.value.actors.length
    const column = positionIndex % 5
    const row = Math.floor(positionIndex / 5)
    lastActor = {
      id: createItemId('actor'),
      modelId: model.id,
      name: count > 1 ? `${model.name}_${positionIndex + 1}` : model.name,
      type: model.type,
      x: 22 + column * 13,
      y: 38 + row * 18,
      color: ['#35c29a', '#7974c9', '#e1b044', '#55a8ce'][positionIndex % 4],
      hidden: false,
      frozen: false,
    }
    project.value.actors.push(lastActor)
    upsertKeyframe(timeline.value, lastActor.id, 0, { x: lastActor.x, y: lastActor.y })
  }
  selectedActorId.value = lastActor.id
  modelQuantity.value = 1
  addModelDialogOpen.value = false
  setMode('scene')
  addHistory(project.value, `${count} модель(и) добавлено на сцену`)
}

function askRemoveActor(actor) {
  actorToRemove.value = actor
  removeActorDialogOpen.value = true
}

function removeActor() {
  const actor = actorToRemove.value
  if (!actor || !project.value) return
  project.value.actors = project.value.actors.filter((item) => item.id !== actor.id)
  timeline.value.keyframes = timeline.value.keyframes.filter((item) => item.actorId !== actor.id)
  timeline.value.clips = timeline.value.clips.filter((item) => item.actorId !== actor.id)
  if (selectedActorId.value === actor.id) selectedActorId.value = project.value.actors[0]?.id || ''
  removeActorDialogOpen.value = false
  actorToRemove.value = null
  addHistory(project.value, `Модель удалена со сцены`)
}

function addClip(name, durationFrames = Math.round(timeline.value.fps * 1.5), actorId = selectedActorId.value) {
  if (!project.value || !actorId) {
    notify('Сначала выберите модель для клипа.', 'error')
    setMode('model')
    return
  }
  const clip = createClip(timeline.value, {
    name,
    actorId,
    layerId: selectedLayer.value?.id || '',
    startFrame: currentFrame.value,
    durationFrames,
  })
  selectedClipId.value = clip.id
  selectedActorId.value = actorId
  addClipDialogOpen.value = false
  clipNameDraft.value = ''
  addHistory(project.value, `Добавлен клип «${clip.name}»`)
}

function addClipFromMotion(motion) {
  if (!selectedActor.value) {
    notify('Сначала выберите объект для траектории.', 'error')
    return
  }
  const duration = motion.durationFrames
    ? Math.max(1, rescaleFrameCount(motion.durationFrames, motion.fps || timeline.value.fps, timeline.value.fps))
    : parseDurationFrames(motion.duration)
  if (motion.keyframes?.length) {
    applyMotionKeyframes(timeline.value, selectedActor.value.id, motion.keyframes, currentFrame.value, motion.fps || timeline.value.fps)
  }
  addClip(motion.name, duration, selectedActor.value.id)
}

function parseDurationFrames(value) {
  const [minutes = '0', seconds = '1'] = String(value || '').split(':')
  const totalSeconds = Number(minutes) * 60 + Number(seconds)
  return Math.max(1, Math.round(totalSeconds * timeline.value.fps))
}

function selectClip(clip) {
  selectedClipId.value = clip.id
  selectedActorId.value = clip.actorId
  setCurrentFrame(clip.startFrame)
}

function shiftClip({ id, deltaFrames }) {
  if (!moveClip(timeline.value, id, deltaFrames)) return
  addHistory(project.value, 'Клип перемещён по временной шкале')
}

function resizeClip({ id, edge, frame: edgeFrame }) {
  if (!trimClip(timeline.value, id, edge, edgeFrame)) return
  addHistory(project.value, 'Длительность клипа изменена')
}

function shiftAudio(deltaFrames) {
  if (!moveAudioTrack(timeline.value, deltaFrames)) return
  addHistory(project.value, 'Аудиодорожка перемещена по временной шкале')
}

function resizeAudio({ edge, frame: edgeFrame }) {
  if (!trimAudioTrack(timeline.value, edge, edgeFrame)) return
  addHistory(project.value, 'Границы аудиодорожки изменены')
}

function deleteClip(id) {
  if (!removeClip(timeline.value, id)) return
  if (selectedClipId.value === id) selectedClipId.value = ''
  addHistory(project.value, 'Клип удалён с временной шкалы')
}

function addLayer() {
  const layer = { id: createItemId('layer'), name: `Слой ${timeline.value.layers.length + 1}` }
  timeline.value.layers.push(layer)
  selectedLayerId.value = layer.id
  addHistory(project.value, `Добавлен ${layer.name}`)
}

function removeLayer(layerId) {
  if (timeline.value.layers.length < 2) {
    notify('В проекте должен остаться хотя бы один слой.', 'error')
    return
  }
  const fallback = timeline.value.layers.find((layer) => layer.id !== layerId)
  timeline.value.clips.forEach((clip) => { if (clip.layerId === layerId) clip.layerId = fallback.id })
  timeline.value.layers = timeline.value.layers.filter((layer) => layer.id !== layerId)
  if (selectedLayerId.value === layerId) selectedLayerId.value = fallback.id
  addHistory(project.value, 'Слой удалён; его клипы перенесены в соседний слой')
}

function toggleVisibility(actor) {
  actor.hidden = !actor.hidden
  addHistory(project.value, `${actor.hidden ? 'Скрыта' : 'Показана'} модель «${actor.name}»`)
}

function toggleFreeze(actor) {
  actor.frozen = !actor.frozen
  addHistory(project.value, `${actor.frozen ? 'Закреплена' : 'Разблокирована'} модель «${actor.name}»`)
}

function addAudio() {
  router.push(`/library/music?project=${project.value.id}`)
}

function openRename() {
  renameDraft.value = project.value.name
  renameDialogOpen.value = true
}

function saveRename() {
  const name = renameDraft.value.trim()
  if (!name) return
  project.value.name = name
  renameDialogOpen.value = false
  addHistory(project.value, `Проект переименован в «${name}»`)
}

function resetScene() {
  project.value.scene = {
    type: 'Главная сцена', lighting: 'Тёплый свет', shadows: true,
    brightness: 68, fov: 60, width: 12, depth: 8, cameraX: 50,
    cameraY: 42, background: true,
  }
  resetSceneDialogOpen.value = false
  addHistory(project.value, 'Параметры сцены сброшены; модели и временная шкала сохранены')
}

function resetActorMotion() {
  if (!selectedActor.value) return
  timeline.value.keyframes = timeline.value.keyframes.filter((keyframe) => keyframe.actorId !== selectedActor.value.id)
  timeline.value.clips = timeline.value.clips.filter((clip) => clip.actorId !== selectedActor.value.id)
  addHistory(project.value, `Движение «${selectedActor.value.name}» сброшено`)
}

async function saveProject() {
  try {
    await saveNow()
    notify('Проект сохранён в вашем аккаунте.')
  } catch (error) {
    notify(error.message, 'error')
  }
}

function exportProject() {
  const file = new Blob([JSON.stringify(project.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${project.value.name.replace(/[^\p{L}\p{N}-]+/gu, '-').toLowerCase() || 'trustdans-project'}.json`
  anchor.click()
  URL.revokeObjectURL(url)
  notify('JSON проекта подготовлен на скачивание.')
}

async function importMotionFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || !selectedActor.value) {
    notify('Выберите модель перед импортом движения.', 'error')
    return
  }
  try {
    const data = await parseMotionFile(file)
    const offset = currentFrame.value
    applyMotionKeyframes(timeline.value, selectedActor.value.id, data.keyframes, offset, data.fps)
    workspace.library.motions.unshift({
      id: createItemId('motion'), name: data.name, duration: `${Math.floor(data.durationFrames / data.fps)}s`,
      durationFrames: data.durationFrames, fps: data.fps, category: 'Импортировано',
      description: `${data.keyframes.length} ключевых кадров`, keyframes: data.keyframes,
    })
    const projectDuration = Math.max(1, rescaleFrameCount(data.durationFrames, data.fps, timeline.value.fps))
    addClip(data.name, projectDuration, selectedActor.value.id)
    addHistory(project.value, `Импортировано движение «${data.name || file.name}»`)
    notify(`Движение из «${file.name}» добавлено к модели.`)
  } catch (error) {
    notify(error instanceof Error ? error.message : 'Не удалось прочитать JSON-файл движения.', 'error')
  }
}

function syncSelectedModel() {
  selectedModelId.value = selectedActor.value?.modelId || ''
}

watch(selectedActorId, syncSelectedModel)

onUnmounted(() => {
  audioLoadToken += 1
  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
})
</script>

<template>
  <template v-if="project">
  <div class="studio-app">
    <ProductHeader studio :project-name="project.name" v-model:active-mode="activeMode" />
    <main class="studio-main">
      <div class="studio-toolbar">
        <div class="studio-project-meta"><span class="studio-project-meta__dot"></span><button class="studio-project-name" type="button" @click="openRename">{{ project.name }} <i>✎</i></button><span>Автосохранение включено</span></div>
        <div class="studio-toolbar__actions">
          <button class="studio-quick-action" type="button" :class="{ 'studio-quick-action--active': viewMode === '2d' }" @click="viewMode = '2d'; project.view = '2d'">2D</button>
          <button class="studio-quick-action" type="button" :class="{ 'studio-quick-action--active': viewMode === '3d' }" @click="viewMode = '3d'; project.view = '3d'">3D</button>
          <button class="studio-quick-action" type="button" :class="{ 'studio-quick-action--active': activeTool === 'point' }" @click="activeTool = activeTool === 'point' ? 'select' : 'point'">⌖ Ключевой кадр</button>
          <button class="studio-quick-action" type="button" @click="saveProject">Сохранить</button>
          <button class="studio-quick-action" type="button" @click="exportProject">Экспорт JSON</button>
        </div>
      </div>

      <div class="studio-workspace-grid">
        <aside class="studio-control-panel">
          <template v-if="activeMode === 'scene'">
            <div class="studio-panel-heading"><p class="eyebrow">Постановка</p><h2>Работа со сценой</h2><p>Выберите объект, перетащите его и сохраните позицию на текущем кадре.</p></div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Инструмент</h3><span>{{ activeTool === 'point' ? 'Ключевой кадр' : 'Выбор' }}</span></div>
              <div class="studio-tool-switch"><button type="button" :class="{ 'studio-tool-switch__active': activeTool === 'select' }" @click="activeTool = 'select'">Выбрать объект</button><button type="button" :class="{ 'studio-tool-switch__active': activeTool === 'point' }" @click="activeTool = 'point'">Поставить ключ</button></div>
              <button class="studio-panel-button" type="button" :disabled="!selectedActor" @click="addKeyframe">Сохранить позицию · кадр {{ currentFrame }}</button>
              <button class="studio-danger-link" type="button" :disabled="!selectedKeyframeId" @click="deleteSelectedKeyframe">Удалить ключевой кадр</button>
            </div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Объекты сцены</h3><button class="tiny-add-button" type="button" aria-label="Добавить модель" @click="addModelDialogOpen = true">＋</button></div>
              <button v-for="actor in actors" :key="actor.id" class="studio-actor-row" :class="{ 'studio-actor-row--active': selectedActorId === actor.id }" type="button" @click="selectActor(actor.id)"><span class="actor-mini-dot" :style="{ '--actor-color': actor.color }"></span><span>{{ actor.name }}</span><small>{{ actor.type }}<template v-if="actor.frozen"> · закреплён</template><template v-if="actor.hidden"> · скрыт</template></small></button>
              <button class="studio-panel-button studio-panel-button--quiet" type="button" @click="addModelDialogOpen = true">Добавить объект <span>＋</span></button>
            </div>
            <div class="studio-control-group studio-control-group--bottom">
              <h3>Кадр и траектория</h3>
              <div class="trajectory-stat"><span>Ключей у объекта</span><strong>{{ timeline.keyframes.filter((point) => point.actorId === selectedActorId).length }}</strong></div>
              <div class="trajectory-stat"><span>Координаты</span><strong>{{ selectedActor ? `${Math.round(positionAtFrame(timeline, selectedActor.id, currentFrame, selectedActor).x)}%, ${Math.round(positionAtFrame(timeline, selectedActor.id, currentFrame, selectedActor).y)}%` : '—' }}</strong></div>
            </div>
          </template>

          <template v-else-if="activeMode === 'model'">
            <div class="studio-panel-heading"><p class="eyebrow">Модели из референса</p><h2>Каталог моделей</h2><p>Выберите модель и количество объектов для сцены.</p></div>
            <figure class="model-reference-board"><img :src="asset('/images/models/model-catalog.webp')" alt="Каталог моделей из предоставленного макета" /><figcaption>Оригинальный рендер из пользовательского макета</figcaption></figure>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Тип модели</h3></div>
              <div class="model-type-chips"><button v-for="type in ['Все', 'Женщина', 'Мужчина', 'Ребёнок']" :key="type" type="button" :class="{ 'model-type-chip--active': modelTypeFilter === type }" @click="modelTypeFilter = type">{{ type }}</button></div>
              <div class="model-quantity-control"><span>Количество</span><button type="button" aria-label="Уменьшить количество" @click="modelQuantity = Math.max(1, modelQuantity - 1)">−</button><strong>{{ modelQuantity }}</strong><button type="button" aria-label="Увеличить количество" @click="modelQuantity = Math.min(8, modelQuantity + 1)">＋</button></div>
            </div>
            <div class="studio-model-catalog">
              <button v-for="model in filteredModels" :key="model.id" class="studio-model-card" :class="{ 'studio-model-card--selected': selectedModelId === model.id }" type="button" @click="selectedModelId = model.id"><span class="studio-model-card__index">{{ model.referenceIndex === null ? '—' : String(model.referenceIndex + 1).padStart(2, '0') }}</span><span><strong>{{ model.name }}</strong><small>{{ model.type }} · {{ model.referenceIndex === null ? 'рендер не приложен' : 'референс доступен' }}</small></span></button>
            </div>
            <button class="studio-panel-button studio-panel-button--primary" type="button" :disabled="!selectedModelId" @click="addModel(modelCatalog.find((item) => item.id === selectedModelId))">Добавить на сцену · {{ modelQuantity }}</button>
            <p class="studio-helper-text">Для типов без исходного рендера добавится функциональный объект-маркер, без выдуманного персонажа.</p>
          </template>

          <template v-else-if="activeMode === 'animation'">
            <div class="studio-panel-heading"><p class="eyebrow">Клипы и ключи</p><h2>Движения на шкале</h2><p>Клипы можно перемещать и растягивать; путь объекта задаётся ключевыми кадрами.</p></div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Слои</h3><button class="tiny-add-button" type="button" aria-label="Добавить слой" @click="addLayer">＋</button></div>
              <div v-for="layer in timeline.layers" :key="layer.id" class="studio-layer-row" :class="{ 'studio-layer-row--active': selectedLayerId === layer.id }"><button type="button" @click="selectedLayerId = layer.id">{{ layer.name }} <small>{{ timeline.clips.filter((clip) => clip.layerId === layer.id).length }}</small></button><button v-if="timeline.layers.length > 1" type="button" aria-label="Удалить слой" @click="removeLayer(layer.id)">×</button></div>
            </div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Библиотека движений</h3><button class="tiny-add-button" type="button" aria-label="Импортировать JSON движения" @click="motionFileInput?.click()">↑</button></div>
              <input ref="motionFileInput" class="visually-hidden" type="file" accept=".json,application/json" @change="importMotionFile" />
              <button v-for="motion in motionCatalog" :key="motion.id" class="motion-picker-row" type="button" :disabled="!selectedActor" @click="addClipFromMotion(motion)"><span class="motion-picker-row__icon">＋</span><span><strong>{{ motion.name }}</strong><small>{{ motion.category }} · {{ motion.duration }}</small></span></button>
              <button class="studio-panel-button studio-panel-button--quiet" type="button" :disabled="!selectedActor" @click="createClipDialogOpen = true">Создать клип <span>＋</span></button>
            </div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Интерполяция ключей</h3></div>
              <div class="easing-switch"><button v-for="option in easingOptions" :key="option.value" type="button" :class="{ 'easing-switch__active': easing === option.value }" @click="easing = option.value">{{ option.label }}</button></div>
              <p class="studio-helper-text">Интерполяция применяется между соседними ключами выбранного объекта.</p>
            </div>
            <div v-if="selectedClip" class="studio-control-group studio-control-group--bottom"><h3>Выбранный клип</h3><div class="trajectory-stat"><span>{{ selectedClip.name }}</span><strong>{{ selectedClip.startFrame }}–{{ selectedClip.endFrame }}</strong></div><button class="studio-danger-link" type="button" @click="deleteClip(selectedClip.id)">Удалить клип</button></div>
          </template>

          <template v-else>
            <div class="studio-panel-heading"><p class="eyebrow">Параметры проекта</p><h2>Настройки сцены</h2><p>Параметры хранятся в проекте и влияют на рабочую плоскость.</p></div>
            <div class="studio-control-group">
              <div class="studio-control-group__head"><h3>Тип сцены</h3></div>
              <div class="scene-type-options"><button v-for="sceneType in ['Главная сцена', 'Зал', 'Студия']" :key="sceneType" type="button" :class="{ 'scene-type--active': project.scene.type === sceneType }" @click="project.scene.type = sceneType">{{ sceneType }}</button></div>
            </div>
            <div class="studio-control-group">
              <label class="studio-setting-label">Освещение<select v-model="project.scene.lighting"><option>Тёплый свет</option><option>Контровой свет</option><option>Нейтральный свет</option><option>Сценический свет</option></select></label>
              <label class="studio-setting-label">Яркость <span>{{ project.scene.brightness }}%</span><input v-model.number="project.scene.brightness" type="range" min="20" max="100" /></label>
              <label class="studio-setting-label">Угол обзора <span>{{ project.scene.fov }}°</span><input v-model.number="project.scene.fov" type="range" min="35" max="90" /></label>
              <div class="studio-dimensions"><label class="studio-setting-label">Ширина<input v-model.number="project.scene.width" type="number" min="4" max="40" /></label><label class="studio-setting-label">Глубина<input v-model.number="project.scene.depth" type="number" min="4" max="40" /></label></div>
              <label class="studio-toggle"><span><strong>Тени</strong><small>Тень объектов на плоскости</small></span><input v-model="project.scene.shadows" type="checkbox" /><i></i></label>
              <label class="studio-toggle"><span><strong>Сетка</strong><small>Показывать координатную плоскость</small></span><input v-model="project.scene.background" type="checkbox" /><i></i></label>
            </div>
            <div class="studio-control-group studio-control-group--bottom"><button class="studio-danger-link" type="button" @click="resetSceneDialogOpen = true">Сбросить настройки</button></div>
          </template>
        </aside>

        <section class="studio-canvas-column">
          <div class="studio-canvas-head"><div><span class="studio-live-dot"></span><span>{{ project.scene.type }}</span><small>· {{ actors.length }} объектов</small></div><div class="studio-canvas-head__controls"><button :class="{ 'view-toggle--active': viewMode === '2d' }" type="button" @click="viewMode = '2d'; project.view = '2d'">2D</button><button :class="{ 'view-toggle--active': viewMode === '3d' }" type="button" @click="viewMode = '3d'; project.view = '3d'">3D</button></div></div>
          <SceneCanvas :project="project" :view-mode="viewMode" :selected-actor-id="selectedActorId" :selected-keyframe-id="selectedKeyframeId" :active-tool="activeTool" @select-actor="selectActor" @move-actor="moveActor" @add-keyframe="addKeyframeAtCanvas" @select-keyframe="selectKeyframe" />
          <TimelinePanel :timeline="timeline" :actors="actors" :selected-actor-id="selectedActorId" :selected-keyframe-id="selectedKeyframeId" :selected-clip-id="selectedClipId" :audio-url="audioUrl" @update-frame="setCurrentFrame" @add-keyframe="addKeyframe" @select-keyframe="selectKeyframe" @move-keyframe="updateKeyframe" @select-clip="selectClip" @move-clip="shiftClip" @trim-clip="resizeClip" @remove-clip="deleteClip" @move-audio="shiftAudio" @trim-audio="resizeAudio" @add-audio="addAudio" />
        </section>

        <aside class="studio-inspector">
          <div class="studio-inspector__tabs"><button v-for="tab in [{ id: 'components', label: 'Объекты' }, { id: 'catalog', label: 'Движения' }, { id: 'history', label: 'История' }]" :key="tab.id" type="button" :class="{ 'studio-inspector__tab--active': inspectorTab === tab.id }" @click="inspectorTab = tab.id">{{ tab.label }}</button></div>
          <template v-if="inspectorTab === 'components'">
            <div class="inspector-heading"><p class="eyebrow">Состав проекта</p><h2>Объекты</h2><button class="tiny-add-button" type="button" aria-label="Добавить модель" @click="setMode('model')">＋</button></div>
            <div class="inspector-component-list">
              <div v-for="actor in actors" :key="actor.id" class="inspector-actor" :class="{ 'inspector-actor--selected': actor.id === selectedActorId }">
                <button class="inspector-actor__select" type="button" @click="selectActor(actor.id)"><span class="actor-mini-dot" :style="{ '--actor-color': actor.color }"></span><span><strong>{{ actor.name }}</strong><small>{{ actor.type }} · {{ actor.hidden ? 'скрыт' : actor.frozen ? 'закреплён' : 'на сцене' }}</small></span></button>
                <button class="icon-button icon-button--small" type="button" :aria-label="`Удалить ${actor.name}`" @click="askRemoveActor(actor)">×</button>
                <div v-if="actor.id === selectedActorId" class="inspector-actor__children"><span v-for="clip in timeline.clips.filter((item) => item.actorId === actor.id)" :key="clip.id">↳ {{ clip.name }} <button type="button" aria-label="Удалить клип" @click="deleteClip(clip.id)">×</button></span><span v-if="!timeline.clips.some((item) => item.actorId === actor.id)">↳ Нет клипов</span></div>
              </div>
            </div>
            <div v-if="selectedActor" class="selected-component-card"><p class="eyebrow">Выбранный объект</p><strong>{{ selectedActor.name }} · {{ selectedActor.type }}</strong><div class="selected-component-card__actions"><button type="button" @click="toggleFreeze(selectedActor)">{{ selectedActor.frozen ? 'Разблокировать' : 'Закрепить' }}</button><button type="button" @click="toggleVisibility(selectedActor)">{{ selectedActor.hidden ? 'Показать' : 'Скрыть' }}</button><button type="button" @click="askRemoveActor(selectedActor)">Удалить</button></div></div>
            <figure class="inspector-reference"><img :src="asset('/images/models/model-catalog.webp')" alt="Исходный лист моделей из макета" /><figcaption>Источник превью: приложенный макет. Это не 3D-объект сцены.</figcaption></figure>
          </template>
          <template v-else-if="inspectorTab === 'catalog'">
            <div class="inspector-heading"><p class="eyebrow">Мок-каталог</p><h2>Движения</h2></div>
            <div class="inspector-catalog-list"><button v-for="motion in motionCatalog" :key="motion.id" type="button" :disabled="!selectedActor" @click="addClipFromMotion(motion)"><span><strong>{{ motion.name }}</strong><small>{{ motion.category }} · {{ motion.duration }}</small></span><i>＋</i></button></div>
            <RouterLink class="inspector-library-link" to="/library/motions">Открыть библиотеку ↗</RouterLink>
              <p class="studio-helper-text">Клип задаёт интервал на шкале. Траекторию объекта формируют ключевые кадры. Для скелетной анимации нужны отдельные pose/rig-файлы — в референсах их нет.</p>
          </template>
          <template v-else>
            <div class="inspector-heading"><p class="eyebrow">Журнал проекта</p><h2>История</h2></div>
            <div class="project-history-list"><div v-for="(item, index) in project.history" :key="`${item}-${index}`"><span>{{ String(index + 1).padStart(2, '0') }}</span><p>{{ item }}</p></div></div>
            <label class="studio-note-field">Заметки<textarea v-model="project.note" rows="4" placeholder="Заметка сохраняется вместе с проектом"></textarea></label>
            <div class="project-resource-card"><span>♫</span><div><small>АУДИОДОРОЖКА</small><strong>{{ timeline.audioTrack?.name || 'Не добавлена' }}</strong></div><button type="button" @click="addAudio">＋</button></div>
          </template>
        </aside>
      </div>
    </main>
  </div>

  <DialogPanel v-model="addModelDialogOpen" title="Добавить объект">
    <div class="dialog-quantity-control"><span>Количество</span><div><button type="button" aria-label="Уменьшить количество" @click="modelQuantity = Math.max(1, modelQuantity - 1)">−</button><strong>{{ modelQuantity }}</strong><button type="button" aria-label="Увеличить количество" @click="modelQuantity = Math.min(8, modelQuantity + 1)">＋</button></div></div>
    <div class="dialog-model-list"><button v-for="model in modelCatalog" :key="model.id" class="dialog-model-choice" type="button" @click="addModel(model)"><span>{{ model.referenceIndex === null ? '—' : String(model.referenceIndex + 1).padStart(2, '0') }}</span><strong>{{ model.name }}</strong><small>{{ model.type }} · {{ model.referenceIndex === null ? 'без рендера' : 'по референсу' }}</small></button></div>
  </DialogPanel>

  <DialogPanel v-model="createClipDialogOpen" title="Создать клип">
    <form class="form-stack" @submit.prevent="addClip(clipNameDraft, Math.round(timeline.fps * 1.5))"><label class="field-label">Название клипа<input v-model="clipNameDraft" required maxlength="50" placeholder="Например, Переход к финалу" /></label><label class="field-label">Объект<select v-model="selectedActorId"><option v-for="actor in actors" :key="actor.id" :value="actor.id">{{ actor.name }}</option></select></label><button class="button button--primary button--full" type="submit">Добавить на шкалу</button></form>
  </DialogPanel>

  <DialogPanel v-model="renameDialogOpen" title="Переименовать проект">
    <form class="form-stack" @submit.prevent="saveRename"><label class="field-label">Название<input v-model="renameDraft" required maxlength="60" /></label><button class="button button--primary button--full" type="submit">Сохранить</button></form>
  </DialogPanel>

  <DialogPanel v-model="resetSceneDialogOpen" title="Сбросить настройки сцены?">
    <div class="form-stack"><p class="modal-note">Будут сброшены параметры рабочей плоскости. Объекты и таймлайн останутся без изменений.</p><button class="button button--danger button--full" type="button" @click="resetScene">Сбросить</button></div>
  </DialogPanel>

  <DialogPanel v-model="removeActorDialogOpen" title="Удалить объект со сцены?">
    <div class="form-stack"><p class="modal-note">«{{ actorToRemove?.name }}», его ключевые кадры и клипы будут удалены из проекта.</p><button class="button button--danger button--full" type="button" @click="removeActor">Удалить объект</button></div>
  </DialogPanel>
  </template>
</template>
