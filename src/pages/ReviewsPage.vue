<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DialogPanel from '../components/DialogPanel.vue'
import { api, isSignedIn } from '../lib/api'
import { notify } from '../lib/ui'

const route = useRoute()
const router = useRouter()
const addReviewOpen = ref(false)
const loading = ref(true)
const submitting = ref(false)
const total = ref(0)
const form = reactive({ role: '', text: '' })
const reviews = ref([])
const signedIn = ref(isSignedIn())
const countLabel = computed(() => {
  const n = total.value
  const mod10 = n % 10
  const mod100 = n % 100
  const word = mod10 === 1 && mod100 !== 11 ? 'отзыв' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'отзыва' : 'отзывов'
  return `${n} ${word}`
})

function toCard(review) {
  return { ...review, initials: review.name.trim().slice(0, 1).toUpperCase() || '·', date: new Date(review.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) }
}

async function loadReviews() {
  loading.value = true
  try {
    const page = await api('/reviews?limit=50', { auth: false })
    reviews.value = page.items.map(toCard)
    total.value = page.total
  } catch (error) {
    notify(error.message, 'error')
  } finally {
    loading.value = false
  }
}

function openReviewForm() {
  signedIn.value = isSignedIn()
  if (!signedIn.value) {
    notify('Войдите в аккаунт, чтобы оставить отзыв.', 'error')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  addReviewOpen.value = true
}

async function submitReview() {
  if (submitting.value) return
  submitting.value = true
  try {
    const review = await api('/reviews', { method: 'POST', body: { role: form.role, text: form.text } })
    reviews.value.unshift(toCard(review))
    total.value += 1
    form.role = ''
    form.text = ''
    addReviewOpen.value = false
    notify('Спасибо! Отзыв опубликован.')
  } catch (error) {
    notify(error.message, 'error')
    if (error.status === 401) {
      addReviewOpen.value = false
      router.push({ name: 'login', query: { redirect: route.fullPath } })
    }
  } finally {
    submitting.value = false
  }
}

onMounted(loadReviews)
</script>

<template>
  <main class="page page--inner page--reviews">
    <section class="container page-heading page-heading--center">
      <p class="eyebrow">Делимся опытом</p>
      <h1>Отзывы клиентов</h1>
      <p>Что думают о TRUST DANCE те, кто уже представляет танец по-новому.</p>
    </section>
    <section class="container reviews-toolbar"><div><span class="review-stars">★★★★★</span><strong>4,9 <small>из 5 · {{ countLabel }}</small></strong></div><button class="button button--primary" type="button" @click="openReviewForm">Оставить отзыв <span>↗</span></button></section>
    <section class="container reviews-grid">
      <p v-if="loading" class="modal-note">Загружаем отзывы…</p>
      <p v-else-if="!reviews.length" class="modal-note">Пока нет отзывов — станьте первым.</p>
      <article v-for="(review, index) in reviews" :key="review.id" class="review-list-card" :class="{ 'review-list-card--featured': index === 0 }">
        <div class="review-list-card__top"><span class="review-card__avatar">{{ review.initials }}</span><div><strong>{{ review.name }}</strong><span>{{ review.role }}</span></div><span class="review-stars">★★★★★</span></div>
        <p>«{{ review.text }}»</p><small>{{ review.date }}</small>
      </article>
    </section>
    <section class="container reviews-invite"><p class="eyebrow">Ваш опыт важен</p><h2>Расскажите, как TRUST DANCE помогает вам</h2><button class="button button--outline" type="button" @click="openReviewForm">Написать отзыв</button></section>
  </main>

  <DialogPanel v-model="addReviewOpen" title="Оставить отзыв">
    <form class="form-stack" @submit.prevent="submitReview">
      <label class="field-label">Роль или студия<input v-model="form.role" maxlength="60" placeholder="Хореограф" /></label>
      <label class="field-label">Ваш отзыв<textarea v-model="form.text" required minlength="10" maxlength="1000" rows="4" placeholder="Поделитесь впечатлениями"></textarea></label>
      <button class="button button--primary button--full" type="submit" :disabled="submitting">Опубликовать</button>
      <p class="modal-note">Отзыв будет опубликован от имени вашего профиля.</p>
    </form>
  </DialogPanel>
</template>
