<script setup>
defineProps({ small: { type: Boolean, default: false } })
</script>

<template>
  <span class="brand-logo" :class="{ 'brand-logo--small': small }">
    <svg class="brand-logo__mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#a50035" />
      <circle cx="25.5" cy="10.5" r="3.1" fill="#f3c99c" />
      <path d="M9 30.5c4.2-1.1 7.4-4 9.3-8.4l2.2-5.2 5.9 4.2 4.6-2.6" fill="none" stroke="#fff7f0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M18.3 22.1l4.8 3.3-1.6 6.3" fill="none" stroke="#fff7f0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="brand-logo__word">Trust <span>Dance</span></span>
  </span>
</template>
