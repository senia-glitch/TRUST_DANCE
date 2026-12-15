<script setup>
import { asset } from '../lib/asset.js'
import ThemeToggle from './ThemeToggle.vue'
import { useRouter } from 'vue-router'
import { notify } from '../lib/ui'
import { signOut, workspace } from '../lib/workspaceStore'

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

async function logout() {
  await signOut()
  notify('Вы вышли из аккаунта.')
  router.push('/')
}

const saveLabels = { saved: 'Изменения сохранены', saving: 'Сохраняем…', error: 'Не сохранено — повторим' }
</script>

<template>
  <header class="product-header" :class="{ 'product-header--studio': props.studio }">
    <RouterLink class="product-brand" to="/app" aria-label="Trust Dance — личный кабинет"><img class="product-brand__image" :src="asset('/images/brand-lockup.webp')" alt="Trust Dance" /></RouterLink>
    <div class="product-header__context">
      <span class="demo-status" :title="saveLabels[workspace.saveState]"><i></i> {{ props.studio ? saveLabels[workspace.saveState] : 'Рабочее пространство' }}</span>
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
      <ThemeToggle />
      <button class="product-logout" type="button" @click="logout">Выйти <span>↗</span></button>
    </div>
  </header>
</template>
