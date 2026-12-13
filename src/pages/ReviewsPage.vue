<script setup>
import { reactive, ref } from 'vue'
import DialogPanel from '../components/DialogPanel.vue'
import { notify } from '../lib/ui'

const addReviewOpen = ref(false)
const form = reactive({ name: '', role: '', text: '' })
const reviews = ref([
  { name: 'Алёна', role: 'Хореограф', text: 'Приложение удобное и понятное в использовании. Очень нравится, обязательно буду пользоваться дальше.', initials: 'А' },
  { name: 'Мария', role: 'Руководитель студии', text: 'Можно показать идею команде ещё до репетиции. Это помогает всем одинаково представить рисунок танца.', initials: 'М' },
  { name: 'Илья', role: 'Танцор', text: 'Быстро разобрался с редактором. Особенно удобно видеть траектории и расположение каждого участника.', initials: 'И' },
  { name: 'Дарья', role: 'Педагог-хореограф', text: 'Хорошая идея для подготовки к выступлениям. Визуализация делает обсуждение постановки нагляднее.', initials: 'Д' },
])

function submitReview() {
  reviews.value.unshift({ ...form, initials: form.name.slice(0, 1).toUpperCase() })
  form.name = ''
  form.role = ''
  form.text = ''
  addReviewOpen.value = false
  notify('Спасибо! Отзыв сохранён в демо-ленте.')
}
</script>

<template>
  <main class="page page--inner page--reviews">
    <section class="container page-heading page-heading--center">
      <p class="eyebrow">Делимся опытом</p>
      <h1>Отзывы клиентов</h1>
      <p>Что думают о TrustDans те, кто уже представляет танец по-новому.</p>
    </section>
    <section class="container reviews-toolbar"><div><span class="review-stars">★★★★★</span><strong>4,9 <small>из 5 · демо-отзывы</small></strong></div><button class="button button--primary" type="button" @click="addReviewOpen = true">Оставить отзыв <span>↗</span></button></section>
    <section class="container reviews-grid">
      <article v-for="(review, index) in reviews" :key="`${review.name}-${index}`" class="review-list-card" :class="{ 'review-list-card--featured': index === 0 }">
        <div class="review-list-card__top"><span class="review-card__avatar">{{ review.initials }}</span><div><strong>{{ review.name }}</strong><span>{{ review.role }}</span></div><span class="review-stars">★★★★★</span></div>
        <p>«{{ review.text }}»</p><small>Отзыв пользователя · макет</small>
      </article>
    </section>
    <section class="container reviews-invite"><p class="eyebrow">Ваш опыт важен</p><h2>Расскажите, как TrustDans помогает вам</h2><button class="button button--outline" type="button" @click="addReviewOpen = true">Написать отзыв</button></section>
  </main>

  <DialogPanel v-model="addReviewOpen" title="Оставить отзыв">
    <form class="form-stack" @submit.prevent="submitReview">
      <label class="field-label">Ваше имя<input v-model="form.name" required placeholder="Например, Анна" /></label>
      <label class="field-label">Роль или студия<input v-model="form.role" placeholder="Хореограф" /></label>
      <label class="field-label">Ваш отзыв<textarea v-model="form.text" required rows="4" placeholder="Поделитесь впечатлениями"></textarea></label>
      <button class="button button--primary button--full" type="submit">Опубликовать</button>
      <p class="modal-note">В демо-версии отзыв сохраняется только в открытой вкладке.</p>
    </form>
  </DialogPanel>
</template>
