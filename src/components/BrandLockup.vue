<script setup>
import { asset } from '../lib/asset.js'

// The original dancer mark next to the name. TRUST is an abbreviation, DANCE the word, hence capitals.
defineProps({ small: { type: Boolean, default: false } })
</script>

<template>
  <span class="brand-lockup" :class="{ 'brand-lockup--small': small }">
    <img class="brand-lockup__mark" :src="asset('/images/brand-mark.webp')" alt="" />
    <span class="brand-lockup__word">TRUST DANCE</span>
  </span>
</template>
