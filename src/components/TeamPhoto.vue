<script setup>
import { ref } from 'vue'

// A team member's photo; with several photos a click on the picture or on a marker switches between them.
const props = defineProps({
  photos: { type: Array, required: true },
  name: { type: String, required: true },
})

const index = ref(0)

function next() {
  if (props.photos.length > 1) index.value = (index.value + 1) % props.photos.length
}
</script>

<template>
  <div class="team-photo" :class="{ 'team-photo--multi': photos.length > 1 }" @click="next">
    <img
      v-for="(photo, i) in photos"
      :key="photo.src"
      :src="photo.src"
      :alt="i === index ? name : ''"
      :aria-hidden="i !== index"
      :class="{ 'is-active': i === index }"
      :style="{ objectPosition: photo.focus }"
    />
    <div v-if="photos.length > 1" class="team-photo__switch">
      <button
        v-for="(photo, i) in photos"
        :key="photo.src"
        type="button"
        :class="{ 'is-active': i === index }"
        :aria-label="`${name}: фото ${i + 1} из ${photos.length}`"
        :aria-pressed="i === index"
        @click.stop="index = i"
      ></button>
    </div>
  </div>
</template>
