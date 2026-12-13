<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import { uiState } from './lib/ui'

const route = useRoute()
const isAuthPage = computed(() => ['login', 'register'].includes(route.name))
const isProductPage = computed(() => route.meta.product === true)
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--auth': isAuthPage, 'app-shell--product': isProductPage }">
    <SiteHeader v-if="!isAuthPage && !isProductPage" />
    <RouterView />
    <SiteFooter v-if="!isAuthPage && !isProductPage" />
    <Transition name="toast">
      <div
        v-if="uiState.visible"
        class="toast-message"
        :class="`toast-message--${uiState.kind}`"
        role="status"
        aria-live="polite"
      >
        <span class="toast-message__mark">{{ uiState.kind === 'error' ? '!' : '✓' }}</span>
        {{ uiState.message }}
      </div>
    </Transition>
  </div>
</template>
