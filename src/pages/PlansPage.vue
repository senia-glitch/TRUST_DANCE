<script setup>
import { asset } from '../lib/asset.js'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const selectedType = ref(route.query.type === 'business' ? 'business' : 'physical')
const selectedTier = ref('basic')

watch(() => route.query.type, (type) => {
  selectedType.value = type === 'business' ? 'business' : 'physical'
})

const comparisonRows = [
  { name: 'Количество проектов', values: ['3', 'Без ограничений', '10', 'Без ограничений'] },
  { name: '3D-сцена и модели', values: ['✓', '✓', '✓', '✓'] },
  { name: 'Захват движений', values: ['Базовый', 'Расширенный', 'Базовый', 'Расширенный'] },
  { name: 'Командный доступ', values: ['—', '—', 'До 5 участников', 'До 20 участников'] },
  { name: 'Экспорт постановки', values: ['✓', '✓', '✓', '✓'] },
  { name: 'История изменений', values: ['7 дней', 'Без ограничений', '30 дней', 'Без ограничений'] },
]

const plans = [
  { id: 'basic', title: 'Базовая', price: 400, description: 'Для индивидуальных проектов и первых постановок', perks: ['3D-сцены и модели', 'Базовая библиотека движений', 'Экспорт постановки'] },
  { id: 'advanced', title: 'Продвинутая', price: 600, description: 'Больше возможностей для регулярной работы', perks: ['Всё из базового тарифа', 'Расширенная библиотека', 'Неограниченные проекты'] },
]
</script>

<template>
  <main class="page page--inner page--plans">
    <section class="container page-heading page-heading--center">
      <p class="eyebrow">Выберите свой формат</p>
      <h1>Экономьте время<br /><span class="heading-accent">для более важных вещей</span></h1>
      <p>Подберите тариф под вашу команду и масштаб постановок.</p>
    </section>

    <section class="plan-selector-band">
      <div class="container">
        <div class="section-heading section-heading--left">
          <p class="eyebrow">Шаг 01</p>
          <h2>Выберите тип аккаунта</h2>
        </div>
        <div class="plan-type-grid plan-type-grid--pricing">
          <button class="plan-type-card" :class="{ 'plan-type-card--selected': selectedType === 'physical' }" type="button" @click="selectedType = 'physical'">
            <img :src="asset('/images/hero-dance.webp')" alt="Танцевальная сцена" />
            <span class="plan-type-card__shade"></span>
            <span class="plan-type-card__radio"></span>
            <span class="plan-type-card__text"><small>Личный аккаунт</small><strong>Я — физическое лицо</strong></span>
          </button>
          <button class="plan-type-card" :class="{ 'plan-type-card--selected': selectedType === 'business' }" type="button" @click="selectedType = 'business'">
            <img :src="asset('/images/video-1.webp')" alt="Танцевальная команда" />
            <span class="plan-type-card__shade"></span>
            <span class="plan-type-card__radio"></span>
            <span class="plan-type-card__text"><small>Аккаунт организации</small><strong>Я — юридическое лицо</strong></span>
          </button>
        </div>
        <div class="plan-tier-grid">
          <article v-for="plan in plans" :key="plan.id" class="plan-tier-card" :class="{ 'plan-tier-card--selected': selectedTier === plan.id }" @click="selectedTier = plan.id">
            <div class="plan-tier-card__top"><span>{{ plan.title }} версия</span><button class="info-button" type="button" :aria-label="`Информация о тарифе ${plan.title}`" @click.stop="$router.push('/extensions')">i</button></div>
            <div class="plan-tier-card__price"><span>руб. / месяц</span><strong>{{ plan.price }}<small>₽</small></strong></div>
            <p>{{ plan.description }}</p>
            <div class="plan-tier-card__perks">
              <span v-for="perk in plan.perks" :key="perk"><i>✓</i>{{ perk }}</span>
            </div>
            <button class="button button--primary button--full" type="button" @click.stop="$router.push({ path: '/checkout', query: { plan: plan.id, type: selectedType } })">Выбрать тариф</button>
          </article>
        </div>
      </div>
    </section>

    <section class="container comparison-section">
      <div class="section-heading section-heading--center">
        <p class="eyebrow">Всё прозрачно</p>
        <h2 class="section-title">Сравнить тарифные планы</h2>
      </div>
      <div class="comparison-table-wrap">
        <table class="comparison-table">
          <thead>
            <tr><th rowspan="2">Возможности</th><th colspan="2">Для физического лица</th><th colspan="2">Для юридического лица</th></tr>
            <tr><th>Базовая</th><th>Продвинутая</th><th>Базовая</th><th>Продвинутая</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in comparisonRows" :key="row.name"><th>{{ row.name }}</th><td v-for="(value, index) in row.values" :key="index" :class="{ 'table-check': value === '✓' }">{{ value }}</td></tr>
          </tbody>
        </table>
      </div>
      <RouterLink class="text-link comparison-link" to="/extensions">Посмотреть пакет расширений <span>↗</span></RouterLink>
    </section>

    <section class="container payment-methods">
      <p class="eyebrow">Безопасное оформление</p>
      <h2>Поддерживаем разные способы оплаты</h2>
      <div class="payment-methods__list"><span class="payment-logo payment-logo--card">▰ <b>Банковская карта</b></span><span class="payment-logo payment-logo--paypal"><b>Pay</b><i>Pal</i></span><span class="payment-note">Оплата сейчас демонстрационная,<br />списания не производятся</span></div>
    </section>
  </main>
</template>
