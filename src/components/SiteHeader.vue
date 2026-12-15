<script setup>
import { asset } from '../lib/asset.js'
import ThemeToggle from './ThemeToggle.vue'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { isSignedIn } from '../lib/api'

const route = useRoute()
const menuOpen = ref(false)
const signedIn = ref(isSignedIn())
watch(() => route.fullPath, () => {
  menuOpen.value = false
  signedIn.value = isSignedIn()
})
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner">
      <RouterLink class="brand" to="/" aria-label="Trust Dance — главная">
        <img class="brand__lockup" :src="asset('/images/brand-lockup.webp')" alt="Trust Dance" />
      </RouterLink>

      <div class="site-header__tools">
      <ThemeToggle />
      <button
        class="menu-toggle"
        type="button"
        :aria-expanded="menuOpen"
        aria-label="Открыть меню"
        @click="menuOpen = !menuOpen"
      >
        <span></span><span></span><span></span>
      </button>
      </div>

      <nav class="main-nav" :class="{ 'main-nav--open': menuOpen }" aria-label="Главная навигация">
        <RouterLink class="nav-pill" to="/videos">Видео</RouterLink>
        <RouterLink class="nav-pill" to="/about">О нас</RouterLink>
        <RouterLink class="nav-pill" to="/reviews">Отзывы</RouterLink>
        <RouterLink v-if="signedIn" class="nav-pill nav-pill--login" to="/app">Личный кабинет</RouterLink>
        <RouterLink v-else class="nav-pill nav-pill--login" to="/login">Вход / Регистрация</RouterLink>
      </nav>
    </div>
  </header>
</template>
