<script setup>
import { ref } from 'vue'
import DialogPanel from '../components/DialogPanel.vue'

const accountType = ref('physical')
const infoOpen = ref(false)
const extensions = [
  { id: 'basic', title: 'Базовая версия', price: 400, tone: 'bronze', description: 'Для индивидуальной работы и первых проектов.', features: ['Библиотека базовых движений', 'До 3 проектов', 'Экспорт сцены и постановки'] },
  { id: 'advanced', title: 'Продвинутая версия', price: 600, tone: 'wine', description: 'Для тех, кто регулярно создаёт и развивает постановки.', features: ['Расширенная библиотека движений', 'Проекты без ограничений', 'История изменений и быстрый экспорт'] },
]
</script>

<template>
  <main class="page page--inner page--extensions">
    <section class="container page-heading page-heading--wide">
      <p class="eyebrow">Расширьте возможности</p>
      <h1>Пакет расширений<br /><span class="heading-accent">для {{ accountType === 'physical' ? 'физического лица' : 'юридического лица' }}</span></h1>
      <p>Выберите нужный уровень возможностей и переходите к оформлению.</p>
    </section>

    <section class="container extensions-toolbar">
      <div class="segmented-control" role="group" aria-label="Тип аккаунта">
        <button type="button" :class="{ 'segmented-control__active': accountType === 'physical' }" @click="accountType = 'physical'">Физическое лицо</button>
        <button type="button" :class="{ 'segmented-control__active': accountType === 'business' }" @click="accountType = 'business'">Юридическое лицо</button>
      </div>
      <button class="text-link" type="button" @click="infoOpen = true">Как выбрать тариф? <span>ⓘ</span></button>
    </section>

    <section class="container extension-grid">
      <article v-for="item in extensions" :key="item.id" class="extension-card" :class="`extension-card--${item.tone}`">
        <div class="extension-card__top"><span class="extension-card__label">TRUST DANCE · {{ item.id === 'basic' ? '01' : '02' }}</span><span class="extension-card__icon">✦</span></div>
        <h2>{{ item.title }}</h2>
        <p class="extension-card__price"><span>руб. / месяц</span><strong>{{ item.price }} <small>₽</small></strong></p>
        <p class="extension-card__description">{{ item.description }}</p>
        <ul class="extension-features"><li v-for="feature in item.features" :key="feature"><span>✦</span>{{ feature }}</li></ul>
        <RouterLink class="button button--primary button--full" :to="{ path: '/checkout', query: { plan: item.id, type: accountType } }">Купить пакет <span>↗</span></RouterLink>
      </article>
    </section>

    <section class="container extensions-footnote">
      <div><p class="eyebrow">Нужна помощь?</p><h2>Поможем найти подходящий план</h2><p>Если вы не уверены, какой тариф подойдёт, напишите нам — ответим и подскажем.</p></div>
      <a class="button button--outline" href="mailto:trustdance@gmail.com">Связаться с нами</a>
    </section>
  </main>

  <DialogPanel v-model="infoOpen" title="Как выбрать тариф?">
    <div class="info-copy">
      <p><strong>Базовая версия</strong> подойдёт для личных постановок и знакомства с редактором.</p>
      <p><strong>Продвинутая версия</strong> включает расширенную библиотеку и подходит для регулярной работы.</p>
      <p class="modal-note">Все цены и оформление в этом макете демонстрационные. Оплата не производится.</p>
    </div>
  </DialogPanel>
</template>
