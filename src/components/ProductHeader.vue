<script setup>
import { useRouter } from 'vue-router'
import { notify } from '../lib/ui'

const props = defineProps({
  studio: { type: Boolean, default: false },
  projectName: { type: String, default: '' },
  activeMode: { type: String, default: 'scene' },
})
const emit = defineEmits(['update:activeMode'])
const router = useRouter()
const modes = [
  { id: 'scene', label: 'Работа со сценой' },
  { id: 'model', label: 'Модель' },
  { id: 'animation', label: 'Анимация' },
  { id: 'settings', label: 'Сцена' },
]

function logout() {
  window.localStorage.removeItem('trustdans-demo-session')
  notify('Вы вышли из демо-аккаунта.')
  router.push('/')
}
</script>

<template>
  <header class="product-header" :class="{ 'product-header--studio': props.studio }">
    <RouterLink class="product-brand" to="/app" aria-label="TrustDans — личный кабинет"><img class="product-brand__image" src="/images/brand-lockup.webp" alt="TrustDans" /></RouterLink>
    <div class="product-header__context">
      <span class="demo-status"><i></i> Демо-пространство</span>
      <template v-if="props.studio"><span class="product-header__divider">/</span><strong>{{ props.projectName }}</strong></template>
      <template v-else><span class="product-header__divider">/</span><span>Личный кабинет</span></template>
    </div>
    <nav v-if="props.studio" class="studio-mode-tabs" aria-label="Разделы редактора">
      <button v-for="mode in modes" :key="mode.id" type="button" :class="{ 'studio-mode-tabs__active': props.activeMode === mode.id }" @click="emit('update:activeMode', mode.id)">{{ mode.label }}</button>
    </nav>
    <nav v-else class="product-header__links" aria-label="Навигация приложения">
      <RouterLink to="/app">Проекты</RouterLink>
      <RouterLink to="/plans">Тарифы</RouterLink>
    </nav>
    <div class="product-header__actions">
      <RouterLink v-if="props.studio" class="product-header__back" to="/app">В кабинет</RouterLink>
      <RouterLink v-else class="product-header__site" to="/">На сайт</RouterLink>
      <button class="product-logout" type="button" @click="logout">Выйти <span>↗</span></button>
    </div>
  </header>
</template>
