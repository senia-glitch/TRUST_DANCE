<script setup>
import { asset } from '../lib/asset.js'
import { team } from '../lib/team.js'
import { computed, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import DialogPanel from '../components/DialogPanel.vue'
import { notify } from '../lib/ui'

const videos = [
  { title: 'Танец в движении', category: 'Практика', time: '03:24', image: asset('/images/video-1.webp') },
  { title: 'Постановка для сцены', category: 'Работа со сценой', time: '05:18', image: asset('/images/video-2.webp') },
  { title: 'Синхронность команды', category: 'Практика', time: '04:02', image: asset('/images/video-3.webp') },
  { title: 'Первый проект в TRUST DANCE', category: 'Начало работы', time: '06:40', image: asset('/images/editor-animation.webp') },
]
const activeVideo = ref(1)
const visibleVideos = computed(() => [-1, 0, 1].map((offset) => {
  const index = (activeVideo.value + offset + videos.length) % videos.length
  return videos[index]
}))
const selectedVideo = ref(videos[1])
const videoDialog = ref(false)
const selectedPlan = ref('physical')
const reviewDialog = ref(false)
const reviewForm = reactive({ name: '', text: '' })
const reviews = ref([
  { name: 'Алёна', role: 'Хореограф', text: 'Приложение удобное и понятное в использовании. Очень нравится, обязательно буду пользоваться дальше.' },
  { name: 'Мария', role: 'Руководитель студии', text: 'Наконец можно показать постановку всей команде ещё до репетиции. Экономит время и помогает договориться.' },
  { name: 'Илья', role: 'Танцор', text: 'Быстро разобрался с редактором. Особенно удобно видеть траектории и расположение каждого участника.' },
])
const reviewIndex = ref(0)
const currentReview = computed(() => reviews.value[reviewIndex.value % reviews.value.length])

function showVideo(video) {
  selectedVideo.value = video
  videoDialog.value = true
}

function shiftVideo(direction) {
  activeVideo.value = (activeVideo.value + direction + videos.length) % videos.length
}

function submitReview() {
  reviews.value.unshift({ name: reviewForm.name, role: 'Новый отзыв', text: reviewForm.text })
  reviewIndex.value = 0
  reviewForm.name = ''
  reviewForm.text = ''
  reviewDialog.value = false
  notify('Спасибо! Ваш отзыв добавлен в демо-ленту.')
}

function shiftReview(direction) {
  reviewIndex.value = (reviewIndex.value + direction + reviews.value.length) % reviews.value.length
}
</script>

<template>
  <main class="page page--home">
    <section class="home-hero">
      <div class="home-hero__photo" aria-hidden="true">
        <img :src="asset('/images/hero-dance.webp')" alt="" />
      </div>
      <div class="home-hero__shade" aria-hidden="true"></div>
      <div class="container home-hero__content">
        <p class="eyebrow"><span class="eyebrow__line"></span> Веб-платформа для 3D-визуализации танцев</p>
        <h1>Увидьте танец<br /><span>до репетиции</span></h1>
        <p class="home-hero__lead">Перестаньте гадать, как будет выглядеть ваша постановка. Соберите сцену, задайте движение и покажите идею команде — ещё до выхода в зал.</p>
        <ol class="hero-steps">
          <li><span>01</span> Создайте проект</li>
          <li><span>02</span> Задайте движение</li>
          <li><span>03</span> Получите 3D-сцену</li>
        </ol>
        <div class="home-hero__actions">
          <RouterLink class="button button--primary" to="/register">Попробовать бесплатно <small>14 дней без оплаты</small></RouterLink>
          <RouterLink class="button button--outline" to="/plans">Приобрести подписку</RouterLink>
        </div>
        <a class="hero-scroll" href="#video-preview"><span></span> Листайте вниз</a>
      </div>
      <div class="home-hero__caption"><span>01 / 04</span><i></i><span>Движение — это идея</span></div>
    </section>

    <section id="video-preview" class="section video-showcase">
      <div class="section-heading section-heading--center">
        <p class="eyebrow">Смотрите и вдохновляйтесь</p>
        <h2 class="section-title section-title--pill">Видео каталог</h2>
        <p>Короткие уроки, примеры постановок и возможности платформы</p>
      </div>
      <div class="container video-carousel">
        <button class="carousel-arrow carousel-arrow--left" type="button" aria-label="Предыдущие видео" @click="shiftVideo(-1)">‹</button>
        <button
          v-for="(video, index) in visibleVideos"
          :key="`${video.title}-${index}`"
          class="home-video-card"
          :class="{ 'home-video-card--active': index === 1 }"
          type="button"
          @click="showVideo(video)"
        >
          <img :src="video.image" :alt="video.title" />
          <span class="home-video-card__play" aria-hidden="true">▶</span>
          <span class="home-video-card__label">{{ video.title }}</span>
        </button>
        <button class="carousel-arrow carousel-arrow--right" type="button" aria-label="Следующие видео" @click="shiftVideo(1)">›</button>
      </div>
      <RouterLink class="button button--outline button--compact" to="/videos">Смотреть все видео</RouterLink>
    </section>

    <section class="section home-plans">
      <div class="section-heading section-heading--center">
        <p class="eyebrow">Выберите формат</p>
        <h2 class="section-title section-title--pill">Тарифный план</h2>
        <p>Выберите решение, которое подходит именно вам</p>
      </div>
      <div class="container plan-type-grid">
        <button class="plan-type-card" :class="{ 'plan-type-card--selected': selectedPlan === 'business' }" type="button" @click="selectedPlan = 'business'">
          <img :src="asset('/images/video-1.webp')" alt="Танцевальная команда на сцене" />
          <span class="plan-type-card__shade"></span>
          <span class="plan-type-card__radio"></span>
          <span class="plan-type-card__text"><small>Для команды и организации</small><strong>Юридическое лицо</strong></span>
        </button>
        <button class="plan-type-card" :class="{ 'plan-type-card--selected': selectedPlan === 'physical' }" type="button" @click="selectedPlan = 'physical'">
          <img :src="asset('/images/hero-dance.webp')" alt="Танцор в красном свете" />
          <span class="plan-type-card__shade"></span>
          <span class="plan-type-card__radio"></span>
          <span class="plan-type-card__text"><small>Для личных проектов</small><strong>Физическое лицо</strong></span>
        </button>
      </div>
      <RouterLink class="button button--primary button--center" :to="{ path: '/plans', query: { type: selectedPlan === 'business' ? 'business' : 'physical' } }">Оформить подписку</RouterLink>
    </section>

    <section class="section home-about">
      <div class="container home-about__grid">
        <div class="about-glass">
          <p class="eyebrow">Наша идея</p>
          <h2>О нас</h2>
          <p>Мы — команда студентов и молодых специалистов из Иркутска. Мы любим танцы, технологии и верим, что творчество должно быть доступно каждому.</p>
          <p>TRUST DANCE помогает хореографам тратить меньше времени на бумажные схемы и больше — на само творчество.</p>
          <RouterLink class="text-link" to="/about">Узнать нашу историю <span>↗</span></RouterLink>
        </div>
        <div class="team-feature">
          <div class="team-feature__heading"><p class="eyebrow">Люди за проектом</p><h2>Команда</h2></div>
          <ul class="team-list">
            <li v-for="member in team" :key="member.name"><img :src="member.photos[0].src" :alt="member.name" :style="{ objectPosition: member.photos[0].focus }" /><span><strong>{{ member.name }}</strong><small>{{ member.role }}</small></span></li>
          </ul>
          <RouterLink class="text-link team-feature__link" to="/about#team">Познакомиться с командой <span>↗</span></RouterLink>
        </div>
      </div>
    </section>

    <section class="technology-band">
      <div class="container technology-band__inner">
        <div>
          <p class="eyebrow">Технологии для творчества</p>
          <h2>От движения — к готовой постановке</h2>
        </div>
        <div class="technology-list">
          <span><i>01</i> Захват движения</span>
          <span><i>02</i> 3D-модель</span>
          <span><i>03</i> Редактор сцены</span>
        </div>
        <RouterLink class="button button--outline" to="/features">Возможности платформы <span>↗</span></RouterLink>
      </div>
    </section>

    <section class="section home-benefits">
      <div class="container">
        <div class="section-heading section-heading--center">
          <p class="eyebrow">Зачем TRUST DANCE</p>
          <h2 class="section-title section-title--pill">Что подходит именно вам?</h2>
        </div>
        <div class="benefit-grid">
          <article class="benefit-card benefit-card--sand">
            <span class="benefit-card__number">01</span>
            <h3>Больше времени<br />на творчество</h3>
            <p>А тут мы поясним функционал, за который он платит, чтобы одинаковый танцор не переплетался.</p>
            <RouterLink to="/features" class="text-link">Посмотреть функции <span>↗</span></RouterLink>
          </article>
          <article class="benefit-card benefit-card--wine">
            <span class="benefit-card__number">02</span>
            <h3>Одна идея —<br />понятная всей команде</h3>
            <p>Покажите расположение участников, траектории и динамику постановки до репетиции.</p>
            <RouterLink to="/guide" class="text-link">Как это работает <span>↗</span></RouterLink>
          </article>
          <article class="benefit-card benefit-card--black">
            <span class="benefit-card__number">03</span>
            <h3>Сцена в 2D<br />и 3D</h3>
            <p>Переключайтесь между видом сверху и объёмной сценой, чтобы рассмотреть танец с любого ракурса.</p>
            <RouterLink to="/features" class="text-link">Исследовать платформу <span>↗</span></RouterLink>
          </article>
        </div>
      </div>
    </section>

    <section id="reviews" class="section home-reviews">
      <div class="section-heading section-heading--center">
        <p class="eyebrow">Истории пользователей</p>
        <h2 class="section-title section-title--pill">Отзывы клиентов</h2>
      </div>
      <div class="container review-carousel">
        <button class="carousel-arrow" type="button" aria-label="Предыдущий отзыв" @click="shiftReview(-1)">‹</button>
        <article class="review-card">
          <div class="review-card__avatar">{{ currentReview.name.slice(0, 1) }}</div>
          <div class="review-stars" aria-label="5 из 5">★★★★★</div>
          <p class="review-card__text">«{{ currentReview.text }}»</p>
          <strong>{{ currentReview.name }}</strong>
          <span>{{ currentReview.role }}</span>
        </article>
        <button class="carousel-arrow" type="button" aria-label="Следующий отзыв" @click="shiftReview(1)">›</button>
      </div>
      <button class="button button--outline button--compact" type="button" @click="reviewDialog = true">Оставить отзыв</button>
    </section>
  </main>

  <DialogPanel v-model="videoDialog" :title="selectedVideo?.title || 'Видео'" size="wide">
    <div class="demo-player">
      <img :src="selectedVideo?.image" :alt="selectedVideo?.title" />
      <span class="demo-player__play">▶</span>
      <span class="demo-player__caption">Демо-превью · видео пока недоступно</span>
    </div>
    <p class="modal-note">Это макет интерфейса: подключение видеохостинга появится позже.</p>
  </DialogPanel>

  <DialogPanel v-model="reviewDialog" title="Оставить отзыв">
    <form class="form-stack" @submit.prevent="submitReview">
      <label class="field-label">Ваше имя<input v-model="reviewForm.name" required placeholder="Например, Анна" /></label>
      <label class="field-label">Отзыв<textarea v-model="reviewForm.text" required rows="4" placeholder="Расскажите о своём опыте"></textarea></label>
      <button class="button button--primary button--full" type="submit">Опубликовать отзыв</button>
    </form>
  </DialogPanel>
</template>
