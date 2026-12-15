<script setup>
import { asset } from '../lib/asset.js'
import { computed, ref } from 'vue'
import DialogPanel from '../components/DialogPanel.vue'
import { notify } from '../lib/ui'

const categories = ['Все', 'Начало работы', 'Захват движений', 'Работа со сценой', 'Экспорт']
const activeCategory = ref('Все')
const selectedVideo = ref(null)
const videoDialog = ref(false)
const lessons = [
  { title: 'Первый проект в TRUST DANCE', category: 'Начало работы', duration: '06:40', image: asset('/images/editor-animation.webp'), description: 'Создайте проект и подготовьте пространство для постановки.' },
  { title: 'Собираем команду на сцене', category: 'Работа со сценой', duration: '04:12', image: asset('/images/video-2.webp'), description: 'Добавьте участников и задайте каждому место в композиции.' },
  { title: 'Записываем движение', category: 'Захват движений', duration: '03:24', image: asset('/images/video-1.webp'), description: 'Запишите движение камерой смартфона и сохраните его в библиотеку.' },
  { title: 'Настраиваем траектории', category: 'Работа со сценой', duration: '05:18', image: asset('/images/video-3.webp'), description: 'Синхронизируйте перемещения танцоров на временной шкале.' },
  { title: 'Экспортируем постановку', category: 'Экспорт', duration: '02:58', image: asset('/images/hero-dance.webp'), description: 'Подготовьте визуализацию, чтобы поделиться ею с командой.' },
  { title: 'Переключаемся между 2D и 3D', category: 'Работа со сценой', duration: '03:46', image: asset('/images/editor-animation.webp'), description: 'Рассмотрите танец сверху или с выбранного ракурса.' },
]
const filteredLessons = computed(() => activeCategory.value === 'Все' ? lessons : lessons.filter((lesson) => lesson.category === activeCategory.value))
const featured = lessons.slice(0, 3)

function openVideo(video) {
  selectedVideo.value = video
  videoDialog.value = true
}

function joinUpdates() {
  notify('Готово! Мы сообщим, когда появятся новые видео.')
}
</script>

<template>
  <main class="page page--inner page--videos">
    <section class="container page-heading page-heading--wide">
      <p class="eyebrow">Библиотека TRUST DANCE</p>
      <h1>Видео — инструкции</h1>
      <p>Разбирайтесь в платформе в удобном темпе: от первого проекта до готовой сцены.</p>
    </section>

    <section class="container featured-videos" aria-label="Популярные видео">
      <div class="featured-videos__head">
        <h2>Популярное</h2>
        <span class="subtle-label">Подборка TRUST DANCE</span>
      </div>
      <div class="featured-videos__row">
        <button v-for="(video, index) in featured" :key="video.title" class="featured-video" :class="{ 'featured-video--main': index === 1 }" type="button" @click="openVideo(video)">
          <img :src="video.image" :alt="video.title" />
          <span class="featured-video__shade"></span>
          <span class="featured-video__play">▶</span>
          <span class="featured-video__caption"><small>{{ video.category }} · {{ video.duration }}</small><strong>{{ video.title }}</strong></span>
        </button>
      </div>
    </section>

    <section class="container lesson-library">
      <div class="lesson-library__header">
        <div>
          <p class="eyebrow">Смотрите в любое время</p>
          <h2 class="section-title">Все видео</h2>
        </div>
        <div class="filter-tabs" role="tablist" aria-label="Фильтр видео">
          <button v-for="category in categories" :key="category" type="button" :class="{ 'filter-tab--active': activeCategory === category }" class="filter-tab" @click="activeCategory = category">{{ category }}</button>
        </div>
      </div>
      <div class="lesson-grid">
        <button v-for="lesson in filteredLessons" :key="lesson.title" class="lesson-card" type="button" @click="openVideo(lesson)">
          <span class="lesson-card__image"><img :src="lesson.image" :alt="lesson.title" /><i>▶</i><small>{{ lesson.duration }}</small></span>
          <span class="lesson-card__meta">{{ lesson.category }}</span>
          <strong>{{ lesson.title }}</strong>
          <span class="lesson-card__description">{{ lesson.description }}</span>
          <span class="lesson-card__link">Смотреть <b>↗</b></span>
        </button>
      </div>
      <p v-if="filteredLessons.length === 0" class="empty-state">В этой категории пока нет видео.</p>
    </section>

    <section class="container video-join-card">
      <div>
        <p class="eyebrow">Учитесь на практике</p>
        <h2>Хотите быть в тренде?<br />Присоединяйтесь к нам</h2>
        <p>Создайте свой первый проект и исследуйте пространство для творчества.</p>
      </div>
      <div class="video-join-card__action">
        <button class="button button--primary" type="button" @click="joinUpdates">Следить за новыми видео</button>
        <RouterLink class="text-link" to="/register">Попробовать TRUST DANCE <span>↗</span></RouterLink>
      </div>
    </section>
  </main>

  <DialogPanel v-model="videoDialog" :title="selectedVideo?.title || 'Видео'" size="wide">
    <div class="demo-player">
      <img :src="selectedVideo?.image" :alt="selectedVideo?.title" />
      <span class="demo-player__play">▶</span>
      <span class="demo-player__caption">Демо-превью · {{ selectedVideo?.duration }}</span>
    </div>
    <p class="modal-note">{{ selectedVideo?.description }} Видеоплеер в этой версии работает как макет.</p>
  </DialogPanel>
</template>
