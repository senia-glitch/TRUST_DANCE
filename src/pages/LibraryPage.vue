<script setup>
import { asset } from '../lib/asset.js'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import DialogPanel from '../components/DialogPanel.vue'
import { addHistory, createItemId, getProject, workspace } from '../lib/workspaceStore'
import { notify } from '../lib/ui'
import { applyMotionKeyframes, createClip, rescaleFrameCount, upsertKeyframe } from '../lib/timeline'
import { createLocalMediaUrl, saveLocalMedia } from '../lib/localMediaStore'
import { parseMotionFile } from '../lib/motionFormat'

const route = useRoute()
const kind = computed(() => ['motions', 'videos', 'music', 'models'].includes(route.params.kind) ? route.params.kind : 'motions')
const metadata = {
  motions: { title: 'Моя библиотека движений', eyebrow: 'Ваши заготовки', description: 'Импортируйте координатные JSON-траектории. Встроенные строки — названия из макета без pose/rig-файлов.' },
  videos: { title: 'Моя библиотека видео', eyebrow: 'Записи с устройства', description: 'Загружайте видео для захвата движений. Файлы хранятся только в этом браузере.' },
  music: { title: 'Моя библиотека музыки', eyebrow: 'Ритм постановки', description: 'Загружайте аудиофайлы, фильтруйте библиотеку и размещайте дорожку на таймлайне. Названия без файла — только примеры.' },
  models: { title: 'Моя библиотека моделей', eyebrow: 'Состав сцены', description: 'Просматривайте модели и добавляйте выбранных танцоров в активный проект.' },
}
const title = computed(() => metadata[kind.value].title)
const eyebrow = computed(() => metadata[kind.value].eyebrow)
const description = computed(() => metadata[kind.value].description)
const query = ref('')
const musicCategory = ref('Все')
const playingTrack = ref('')
const uploadInput = ref(null)
const motionFileInput = ref(null)
const selectedVideo = ref(null)
const videoDialogOpen = ref(false)
const localMediaUrls = reactive({})
const audioPlayer = new Audio()
const audioProgress = ref(0)
let mediaLoadToken = 0
const activeProject = computed(() => getProject(workspace.activeProjectId) || workspace.projects[0])
const selectedVideoUrl = computed(() => selectedVideo.value ? localMediaUrls[selectedVideo.value.id] || '' : '')
const musicCategories = ['Все', 'Поп', 'Хип-хоп', 'Рок', 'Блюз']
const items = computed(() => workspace.library[kind.value] || [])
const filteredItems = computed(() => {
  let list = items.value
  if (kind.value === 'music' && musicCategory.value !== 'Все') list = list.filter((item) => item.category === musicCategory.value)
  const term = query.value.trim().toLocaleLowerCase('ru')
  if (term) list = list.filter((item) => `${item.name} ${item.category || ''} ${item.type || ''}`.toLocaleLowerCase('ru').includes(term))
  return list
})

watch(kind, loadLocalMedia, { immediate: true })

async function loadLocalMedia() {
  const token = ++mediaLoadToken
  audioPlayer.pause()
  playingTrack.value = ''
  audioProgress.value = 0
  Object.entries(localMediaUrls).forEach(([id, url]) => {
    URL.revokeObjectURL(url)
    delete localMediaUrls[id]
  })
  const mediaItems = workspace.library[kind.value] || []
  for (const item of mediaItems) {
    if (!item.localMediaId) continue
    try {
      const url = await createLocalMediaUrl(item.localMediaId)
      if (token !== mediaLoadToken) {
        if (url) URL.revokeObjectURL(url)
        return
      }
      if (url) {
        localMediaUrls[item.id] = url
        if (!item.durationFrames && item.duration !== 'Не определена') {
          const seconds = await readMediaDuration(url, item.type || '')
          if (seconds > 0) {
            item.duration = formatDuration(seconds)
            if (kind.value === 'music') item.durationFrames = Math.round(seconds * (activeProject.value?.timeline.fps || 24))
          }
        }
      }
    } catch {
      // File references are optional; the visible metadata remains usable.
    }
  }
}

function triggerUpload() {
  uploadInput.value?.click()
}

async function importMotionFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const motion = await parseMotionFile(file)
    workspace.library.motions.unshift({
      id: createItemId('motion'),
      name: motion.name,
      duration: formatDuration(motion.durationFrames / motion.fps),
      durationFrames: motion.durationFrames,
      fps: motion.fps,
      category: 'Импортировано',
      description: `${motion.keyframes.length} ключевых кадров из JSON-файла.`,
      keyframes: motion.keyframes,
    })
    notify(`Траектория «${motion.name}» импортирована из ${file.name}.`)
  } catch (error) {
    notify(error instanceof Error ? error.message : 'Не удалось импортировать файл траектории.', 'error')
  }
}

function readMediaDuration(url, fileType) {
  return new Promise((resolve) => {
    const media = document.createElement(fileType.startsWith('audio/') ? 'audio' : 'video')
    const timeout = window.setTimeout(() => finish(0), 6000)
    const finish = (duration) => {
      window.clearTimeout(timeout)
      media.onloadedmetadata = null
      media.onerror = null
      media.removeAttribute('src')
      media.load()
      resolve(Number.isFinite(duration) ? duration : 0)
    }
    media.preload = 'metadata'
    media.onloadedmetadata = () => finish(media.duration)
    media.onerror = () => finish(0)
    media.src = url
  })
}

function formatDuration(seconds) {
  if (!seconds) return '—:—'
  const total = Math.floor(seconds)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

async function handleUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const mediaKind = kind.value
  const itemId = createItemId(mediaKind === 'music' ? 'audio' : 'video')
  const previewUrl = URL.createObjectURL(file)
  const item = {
    id: itemId,
    localMediaId: '',
    name: file.name.replace(/\.[^.]+$/, ''),
    fileName: file.name,
    duration: 'Загружается…',
    durationFrames: 0,
    added: 'Только что',
    kind: mediaKind === 'videos' ? 'Личная запись' : 'Мой файл',
    category: 'Мои файлы',
    type: file.type,
  }
  workspace.library[mediaKind].unshift(item)
  localMediaUrls[item.id] = previewUrl
  event.target.value = ''
  notify(`«${file.name}» обрабатывается локально. Сервер не используется.`)

  const [persistentId, durationSeconds] = await Promise.all([
    saveLocalMedia(itemId, file).catch(() => ''),
    readMediaDuration(previewUrl, file.type).catch(() => 0),
  ])
  const storedItem = workspace.library[mediaKind].find((entry) => entry.id === itemId)
  if (storedItem) {
    storedItem.localMediaId = persistentId
    storedItem.duration = formatDuration(durationSeconds)
    storedItem.durationFrames = mediaKind === 'music' && durationSeconds ? Math.round(durationSeconds * (activeProject.value?.timeline.fps || 24)) : 0
  }
  if (!persistentId) notify('Браузер не сохранил файл для следующих посещений; предпросмотр доступен только в этой вкладке.', 'error')
}

function addMotionToProject(motion) {
  const project = activeProject.value
  if (!project) return
  if (!project.actors.length) {
    notify('Сначала добавьте объект на сцену.', 'error')
    return
  }
  if (motion.keyframes?.length) {
    applyMotionKeyframes(project.timeline, project.actors[0].id, motion.keyframes, project.timeline.currentFrame, motion.fps || project.timeline.fps)
  }
  const durationFrames = motion.durationFrames
    ? Math.max(1, rescaleFrameCount(motion.durationFrames, motion.fps || project.timeline.fps, project.timeline.fps))
    : Math.round(project.timeline.fps * 0.8)
  createClip(project.timeline, {
    name: motion.name,
    actorId: project.actors[0]?.id || '',
    layerId: project.timeline.layers[0]?.id || '',
    startFrame: project.timeline.currentFrame,
    durationFrames,
  })
  addHistory(project, `Добавлена анимация «${motion.name}» из библиотеки`)
  notify(motion.keyframes?.length
    ? `Траектория «${motion.name}» добавлена в проект «${project.name}».`
    : `Добавлена временная метка «${motion.name}»; для реального движения нужен JSON/rig-файл.`)
}

function openVideo(video) {
  selectedVideo.value = video
  videoDialogOpen.value = true
}

function toggleTrack(track) {
  const localUrl = localMediaUrls[track.id]
  if (!localUrl) {
    notify('У этого демо-трека нет исходного аудиофайла. Загрузите аудио, чтобы прослушать его.', 'error')
    return
  }
  if (playingTrack.value === track.id) {
    audioPlayer.pause()
    playingTrack.value = ''
    return
  }
  audioPlayer.pause()
  playingTrack.value = track.id
  audioPlayer.src = localUrl
  audioPlayer.currentTime = 0
  audioPlayer.onended = () => { playingTrack.value = ''; audioProgress.value = 0 }
  audioPlayer.ontimeupdate = () => { audioProgress.value = audioPlayer.duration ? audioPlayer.currentTime / audioPlayer.duration : 0 }
  audioPlayer.play().catch(() => {
    playingTrack.value = ''
    notify('Браузер не смог воспроизвести выбранный аудиофайл.', 'error')
  })
}

function addMusicToProject(track) {
  if (!activeProject.value) return
  if (!track.localMediaId) {
    notify('Для этого демо-трека нет аудиофайла. Добавьте свой файл, чтобы поместить его на шкалу.', 'error')
    return
  }
  const trackEnd = Math.max(activeProject.value.timeline.durationFrames, track.durationFrames || 1)
  activeProject.value.timeline.durationFrames = trackEnd
  activeProject.value.timeline.audioTrack = {
    id: createItemId('audio-track'),
    assetId: track.localMediaId,
    name: track.name,
    startFrame: 0,
    endFrame: Math.max(1, track.durationFrames || activeProject.value.timeline.durationFrames),
    sourceDurationFrames: Math.max(1, track.durationFrames || activeProject.value.timeline.durationFrames),
  }
  addHistory(activeProject.value, `Выбрана музыка «${track.name}»`)
  notify(`«${track.name}» добавлена на временную шкалу.`)
}

function addModelToProject(model) {
  if (!activeProject.value) return
  const project = activeProject.value
  const index = project.actors.length
  const actor = {
    id: createItemId('actor'),
    modelId: model.id,
    name: model.name,
    type: model.type,
    x: 28 + ((index * 17) % 58),
    y: 47 + ((index * 11) % 25),
    color: ['#35c29a', '#7974c9', '#e1b044', '#55a8ce'][index % 4],
  }
  project.actors.push(actor)
  upsertKeyframe(project.timeline, actor.id, 0, { x: actor.x, y: actor.y })
  addHistory(project, `Добавлена модель «${model.name}»`)
  notify(`Модель добавлена в проект «${project.name}».`)
}

onUnmounted(() => {
  audioPlayer.pause()
  Object.values(localMediaUrls).forEach((url) => URL.revokeObjectURL(url))
})
</script>

<template>
  <AppShell :eyebrow="eyebrow" :title="title" :subtitle="description">
    <template #actions>
      <label v-if="kind === 'videos' || kind === 'music'" class="button button--primary upload-button" for="library-upload">{{ kind === 'videos' ? '↑ Загрузить видео' : '＋ Добавить музыку' }}</label>
      <label v-else-if="kind === 'motions'" class="button button--primary upload-button" for="motion-upload">↑ Импортировать траекторию JSON</label>
      <RouterLink v-else class="button button--primary" :to="activeProject ? `/workspace/${activeProject.id}` : '/app'">Открыть активный проект <span>↗</span></RouterLink>
    </template>

    <input v-if="kind === 'videos'" id="library-upload" ref="uploadInput" class="visually-hidden" type="file" accept="video/*" @change="handleUpload" />
    <input v-else-if="kind === 'music'" id="library-upload" ref="uploadInput" class="visually-hidden" type="file" accept="audio/*" @change="handleUpload" />
    <input v-if="kind === 'motions'" id="motion-upload" ref="motionFileInput" class="visually-hidden" type="file" accept=".json,application/json" @change="importMotionFile" />

    <section class="library-workspace">
      <div class="library-toolbar">
        <div class="library-view-tabs">
          <RouterLink :to="`/library/${kind}`" class="library-view-tab library-view-tab--active">{{ kind === 'models' ? 'Мои модели' : kind === 'music' ? 'Моя музыка' : kind === 'videos' ? 'Мои видео' : 'Сохранённые движения' }}</RouterLink>
          <span class="library-view-tab library-view-tab--soft">{{ kind === 'models' ? 'Каталог моделей' : kind === 'music' ? 'Музыка TRUST DANCE' : 'Мои файлы' }}</span>
        </div>
        <label class="library-search"><span>⌕</span><input v-model="query" type="search" placeholder="Поиск в библиотеке" /></label>
      </div>

      <template v-if="kind === 'motions'">
        <div class="library-content-head"><div><p class="eyebrow">{{ filteredItems.length }} сохранено</p><h2>Движения</h2></div><RouterLink class="quiet-button" :to="activeProject ? `/workspace/${activeProject.id}?mode=animation` : '/app'">Открыть редактор ↗</RouterLink></div>
        <div class="motion-library-grid">
          <article v-for="(motion, index) in filteredItems" :key="motion.id" class="motion-library-card">
            <div class="motion-library-card__visual"><img :src="asset('/images/references/animation-canvas.webp')" alt="Кадр редактора анимации из референса" /><span class="motion-duration">{{ motion.duration }}</span></div>
            <div class="motion-library-card__body"><div><span class="library-card-kicker">{{ motion.category || 'Моё движение' }}</span><h3>{{ motion.name }}</h3><p>{{ motion.description || 'Сохранённое движение для постановки.' }}</p></div><button class="icon-button" type="button" :aria-label="`Добавить ${motion.name} в проект`" @click="addMotionToProject(motion)">＋</button></div>
            <button class="button button--outline button--full" type="button" @click="addMotionToProject(motion)">{{ motion.keyframes?.length ? 'Применить траекторию' : 'Добавить клип-маркер' }}</button>
          </article>
        </div>
        <div class="library-note"><span>ⓘ</span>Встроенные строки из макета — названия без файлов движения. Импорт JSON добавляет координатные ключевые кадры; скелетные pose/rig-файлы в референсах отсутствуют.</div>
      </template>

      <template v-else-if="kind === 'videos'">
        <div class="library-content-head"><div><p class="eyebrow">{{ filteredItems.length }} видео</p><h2>Записи с устройства</h2></div><span class="library-status-note">Только вы видите свои файлы</span></div>
        <div class="video-library-grid">
          <button v-for="(video, index) in filteredItems" :key="video.id" class="video-library-card" type="button" @click="openVideo(video)">
            <span class="video-library-card__cover"><video v-if="localMediaUrls[video.id]" :src="localMediaUrls[video.id]" muted playsinline preload="metadata"></video><img v-else :src="asset(`/images/video-${(index % 3) + 1}.webp`)" :alt="video.name" /><small>{{ video.duration }}</small></span>
            <span class="video-library-card__body"><strong>{{ video.name }}</strong><small>{{ video.kind || 'Личная запись' }} · {{ video.added || 'Добавлено недавно' }}</small></span>
            <i>↗</i>
          </button>
          <button class="library-add-card" type="button" @click="triggerUpload"><span>↑</span><strong>Загрузить видео</strong><small>MP4, MOV или WebM · локально</small></button>
        </div>
        <div class="library-note"><span>ⓘ</span>Видео выбирается на вашем устройстве. Файл и его название хранятся только в этом браузере и не отправляются на сервер.</div>
      </template>

      <template v-else-if="kind === 'music'">
        <div class="music-library-layout">
          <aside class="music-categories"><h2>Категория</h2><button v-for="category in musicCategories" :key="category" type="button" :class="{ 'music-category--active': musicCategory === category }" @click="musicCategory = category">{{ category }}<span>{{ category === 'Все' ? workspace.library.music.length : workspace.library.music.filter((item) => item.category === category).length }}</span></button></aside>
          <div class="music-tracks-panel">
            <div class="library-content-head"><div><p class="eyebrow">{{ filteredItems.length }} трека</p><h2>{{ musicCategory === 'Все' ? 'Музыка TRUST DANCE' : musicCategory }}</h2></div><button class="quiet-button" type="button" @click="triggerUpload">＋ Добавить с устройства</button></div>
            <div class="music-track-list">
              <article v-for="track in filteredItems" :key="track.id" class="music-track-row" :class="{ 'music-track-row--playing': playingTrack === track.id }">
                <button class="music-play-button" type="button" :disabled="!localMediaUrls[track.id]" :aria-label="playingTrack === track.id ? 'Остановить предпрослушивание' : 'Предпрослушать трек'" @click="toggleTrack(track)">{{ playingTrack === track.id ? 'Ⅱ' : '▶' }}</button>
                <div class="music-track-row__info"><strong>{{ track.name }}</strong><span>{{ track.artist || 'Мой файл' }} · {{ track.category }}<template v-if="track.bpm"> · {{ track.bpm }} BPM</template></span></div>
                <span class="music-track-progress" :class="{ 'music-track-progress--ready': Boolean(localMediaUrls[track.id]) }" :aria-label="localMediaUrls[track.id] ? 'Локальный файл доступен' : 'Аудиофайл не добавлен'"><i :style="{ width: `${playingTrack === track.id ? audioProgress * 100 : 0}%` }"></i></span>
                <span class="music-track-row__duration">{{ track.duration }}</span>
                <button class="icon-button icon-button--small" type="button" :disabled="!track.localMediaId" :aria-label="`Добавить ${track.name} в проект`" @click="addMusicToProject(track)">＋</button>
              </article>
              <p v-if="!filteredItems.length" class="empty-state">В этой категории пока нет треков.</p>
            </div>
            <div class="music-current"><span class="music-current__disc">♫</span><div><small>ТЕКУЩАЯ МУЗЫКА В ПРОЕКТЕ</small><strong>{{ activeProject?.timeline.audioTrack?.name || 'Музыка не добавлена' }}</strong></div><RouterLink v-if="activeProject" :to="`/workspace/${activeProject.id}`">На временную шкалу ↗</RouterLink></div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="library-content-head"><div><p class="eyebrow">{{ filteredItems.length }} позиции</p><h2>Каталог моделей</h2></div><span class="library-status-note">Рендеры взяты из приложенного макета</span></div>
        <figure class="model-reference-sheet"><img :src="asset('/images/models/model-catalog.webp')" alt="Четыре 3D-модели из каталога референса" /><figcaption>Исходный лист моделей из макета. Отдельные мужские и детские рендеры не предоставлены.</figcaption></figure>
        <div class="model-choice-list">
          <article v-for="model in filteredItems" :key="model.id" class="model-choice-row">
            <div><span class="library-card-kicker">{{ model.type }}</span><h3>{{ model.name }}</h3><p>{{ model.description }}</p></div>
            <button class="button button--outline" type="button" @click="addModelToProject(model)">Добавить в проект <span>＋</span></button>
          </article>
        </div>
      </template>
    </section>
  </AppShell>

  <DialogPanel v-model="videoDialogOpen" :title="selectedVideo?.name || 'Видео'" size="wide">
    <div class="demo-player demo-player--local">
      <video v-if="selectedVideoUrl" class="library-video-player" :src="selectedVideoUrl" controls autoplay playsinline></video>
      <div v-else class="local-video-placeholder"><img :src="asset('/images/video-2.webp')" :alt="selectedVideo?.name || 'Демо-видео'" /><small>{{ selectedVideo?.fileName || selectedVideo?.duration }}</small></div>
      <p>{{ selectedVideoUrl ? 'Локальный предпросмотр: файл не покидает устройство и не отправляется на сервер.' : 'Видео отображается как демо-элемент. Добавьте свой файл, чтобы открыть локальный предпросмотр.' }}</p>
    </div>
  </DialogPanel>
</template>
