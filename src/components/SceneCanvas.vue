<script setup>
import { computed, ref } from 'vue'
import { positionAtFrame } from '../lib/timeline'

const props = defineProps({
  project: { type: Object, required: true },
  viewMode: { type: String, default: '3d' },
  selectedActorId: { type: String, default: '' },
  selectedKeyframeId: { type: String, default: '' },
  activeTool: { type: String, default: 'select' },
})

const emit = defineEmits(['select-actor', 'move-actor', 'add-keyframe', 'select-keyframe'])
const canvasRef = ref(null)
const drag = ref(null)

const keyframes = computed(() => props.project.timeline.keyframes)
const lightingMode = computed(() => ({
  'Тёплый свет': 'warm',
  'Контровой свет': 'rim',
  'Нейтральный свет': 'neutral',
  'Сценический свет': 'stage',
}[props.project.scene.lighting] || 'neutral'))

function actorPosition(actor) {
  if (drag.value?.actorId === actor.id) return drag.value.position
  return positionAtFrame(props.project.timeline, actor.id, props.project.timeline.currentFrame, actor)
}

function pointsFor(actorId) {
  return keyframes.value.filter((point) => point.actorId === actorId).sort((a, b) => a.frame - b.frame)
}

function pathFor(actorId) {
  return pointsFor(actorId).map((point) => `${point.x},${point.y}`).join(' ')
}

function stagePoint(event) {
  const rect = canvasRef.value?.getBoundingClientRect()
  if (!rect || rect.width <= 0 || rect.height <= 0) return null
  return {
    x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
    y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)),
  }
}

function onCanvasClick(event) {
  if (props.activeTool !== 'point') return
  const point = stagePoint(event)
  if (point) emit('add-keyframe', point)
}

function beginActorDrag(event, actor) {
  if (props.activeTool !== 'select' || actor.frozen) return
  event.preventDefault()
  emit('select-actor', actor.id)
  const position = actorPosition(actor)
  drag.value = { actorId: actor.id, position: { x: position.x, y: position.y }, moved: false }
  try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* Synthetic pointer events may not own a browser pointer. */ }
}

function moveActor(event) {
  if (!drag.value) return
  const position = stagePoint(event)
  if (!position) return
  drag.value.position = position
  drag.value.moved = true
}

function finishActorDrag() {
  if (drag.value?.moved) {
    emit('move-actor', { actorId: drag.value.actorId, ...drag.value.position })
  }
  drag.value = null
}

function selectPoint(event, point) {
  event.stopPropagation()
  emit('select-keyframe', point.id)
  emit('select-actor', point.actorId)
}
</script>

<template>
  <div
    ref="canvasRef"
    class="scene-canvas"
    :class="[
      `scene-canvas--${viewMode}`,
      `scene-canvas--lighting-${lightingMode}`,
      { 'scene-canvas--point-tool': activeTool === 'point' },
      { 'scene-canvas--no-background': project.scene.background === false },
      { 'scene-canvas--no-shadows': project.scene.shadows === false },
    ]"
    :style="{
      '--scene-grid-x': `${Math.max(20, 52 - (project.scene.width || 12))}px`,
      '--scene-grid-y': `${Math.max(20, 52 - (project.scene.depth || 8))}px`,
      '--scene-perspective': `${Math.max(250, 900 - (project.scene.fov || 60) * 7)}px`,
      '--scene-camera-x': `${((project.scene.cameraX || 50) - 50) * 0.3}px`,
      '--scene-camera-y': `${((project.scene.cameraY || 42) - 42) * 0.3}px`,
      '--scene-brightness': `${Math.max(20, project.scene.brightness || 68)}%`,
    }"
    @click="onCanvasClick"
    @pointermove="moveActor"
    @pointerup="finishActorDrag"
    @pointercancel="finishActorDrag"
  >
    <div class="scene-canvas__grid" aria-hidden="true"></div>
    <svg class="scene-canvas__paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Траектории движения">
      <g v-for="actor in project.actors" :key="actor.id">
        <polyline
          v-if="pointsFor(actor.id).length > 1"
          :points="pathFor(actor.id)"
          :stroke="actor.color || '#e2ad84'"
          fill="none"
          stroke-width=".55"
          stroke-dasharray="1.25 1.5"
          vector-effect="non-scaling-stroke"
        />
        <circle
          v-for="point in pointsFor(actor.id)"
          :key="point.id"
          :cx="point.x"
          :cy="point.y"
          :r="selectedKeyframeId === point.id ? 1.45 : 1"
          :fill="actor.color || '#e2ad84'"
          :class="{ 'scene-canvas__point--selected': selectedKeyframeId === point.id }"
          vector-effect="non-scaling-stroke"
          role="button"
          tabindex="0"
          :aria-label="`Ключевой кадр ${point.frame}`"
          @click="selectPoint($event, point)"
          @keydown.enter.stop="selectPoint($event, point)"
        />
      </g>
    </svg>

    <button
      v-for="(actor, index) in project.actors"
      v-show="!actor.hidden"
      :key="actor.id"
      class="scene-object"
      :class="{
        'scene-object--selected': selectedActorId === actor.id,
        'scene-object--frozen': actor.frozen,
        'scene-object--dragging': drag?.actorId === actor.id,
      }"
      :style="{
        left: `${actorPosition(actor).x}%`,
        top: `${actorPosition(actor).y}%`,
        '--object-color': actor.color || '#dba36d',
      }"
      type="button"
      :aria-label="`Выбрать ${actor.name}`"
      @pointerdown.stop="beginActorDrag($event, actor)"
      @click.stop="emit('select-actor', actor.id)"
    >
      <span class="scene-object__marker"><i>{{ index + 1 }}</i></span>
      <span class="scene-object__label">{{ actor.name }}</span>
    </button>

    <div v-if="activeTool === 'point'" class="scene-canvas__instruction">Нажмите на сцену, чтобы поставить ключевой кадр</div>
    <div v-if="!project.actors.length" class="scene-canvas__empty">Добавьте модель, чтобы начать работу со сценой.</div>
    <div class="scene-canvas__legend"><span><i></i>Модель</span><span><i></i>Ключевой кадр</span></div>
    <div class="scene-canvas__readout">{{ viewMode === '2d' ? 'Вид сверху · 2D' : 'Координатная компоновка · 3D-режим' }} <span>· {{ project.scene.type }}</span></div>
  </div>
</template>
