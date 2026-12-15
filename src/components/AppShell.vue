<script setup>
import ProductHeader from './ProductHeader.vue'
import { workspace } from '../lib/workspaceStore'

defineProps({
  eyebrow: { type: String, default: 'Личный кабинет' },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
})

const libraryLinks = [
  { id: 'motions', label: 'Движения', icon: '↗' },
  { id: 'videos', label: 'Видео', icon: '▷' },
  { id: 'music', label: 'Музыка', icon: '♫' },
  { id: 'models', label: 'Модели', icon: '◈' },
]
</script>

<template>
  <div class="product-app">
    <ProductHeader />
    <div class="product-layout">
      <aside class="product-sidebar">
        <div class="sidebar-profile">
          <div class="sidebar-profile__avatar">{{ workspace.profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('') }}</div>
          <div><strong>{{ workspace.profile.name }}</strong><span>{{ workspace.profile.email }}</span></div>
          <RouterLink to="/app" class="sidebar-profile__edit" aria-label="Профиль">↗</RouterLink>
        </div>
        <nav class="sidebar-nav" aria-label="Рабочее пространство">
          <RouterLink class="sidebar-nav__link" to="/app"><span>⌂</span>Обзор</RouterLink>
          <p class="sidebar-nav__label">Моя библиотека</p>
          <RouterLink v-for="item in libraryLinks" :key="item.id" class="sidebar-nav__link" :to="`/library/${item.id}`"><span>{{ item.icon }}</span>{{ item.label }}<small>{{ workspace.library[item.id]?.length || 0 }}</small></RouterLink>
          <p class="sidebar-nav__label">Аккаунт</p>
          <RouterLink class="sidebar-nav__link" to="/plans"><span>◉</span>Подписка</RouterLink>
          <RouterLink class="sidebar-nav__link" to="/guide"><span>?</span>Помощь и инструкция</RouterLink>
        </nav>
        <div class="sidebar-subscription">
          <div class="sidebar-subscription__top"><span>ТЕКУЩИЙ ПЛАН</span><i></i></div>
          <strong>{{ workspace.subscription.plan }}</strong>
          <p>{{ workspace.subscription.status }} · {{ workspace.subscription.expires }}</p>
          <RouterLink to="/plans">Управлять планом <span>↗</span></RouterLink>
        </div>
        <div class="sidebar-footer"><span>TRUST DANCE studio</span><span>v0.1 · demo</span></div>
      </aside>

      <main class="product-main">
        <header class="product-page-heading">
          <div><p class="eyebrow">{{ eyebrow }}</p><h1>{{ title }}</h1><p v-if="subtitle">{{ subtitle }}</p></div>
          <div class="product-page-heading__actions"><slot name="actions" /></div>
        </header>
        <slot />
      </main>
    </div>
  </div>
</template>
