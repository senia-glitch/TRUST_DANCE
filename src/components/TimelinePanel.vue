<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import {
  frameFromClientX,
  frameToPercent,
  frameToTimecode,
  getRulerTicks,
} from '../lib/timeline'

const props = defineProps({
  timeline: { type: Object, required: true },
  actors: { type: Array, default: () => [] },
  selectedActorId: { type: String, default: '' },
  selectedKeyframeId: { type: String, default: '' },
  selectedClipId: { type: String, default: '' },
  audioUrl: { type: String, default: '' },
})

const emit = defineEmits([
  'update-frame', 'add-keyframe', 'select-keyframe', 'move-keyframe',
  'select-clip', 'move-clip', 'trim-clip', 'remove-clip', 'move-audio', 'trim-audio', 'add-audio',
])

const audioElement = ref(null)
const playing = ref(false)
const audioTimeFrame = ref(0)
const drag = ref(null)
const suppressClick = ref(false)
let playbackFrameId = 0
let previousPlaybackTime = 0
let playbackRemainder = 0

const duration = computed(() => Math.max(1, props.timeline.durationFrames))
const fps = computed(() => Math.max(1, props.timeline.fps))
const ticks = computed(() => getRulerTicks(duration.value, fps.value))
const rulerStep = computed(() => ticks.value.length > 1 ? frameToPercent(ticks.value[1].frame, duration.value) : 100)
const currentFrame = computed(() => props.timeline.currentFrame)
const audioStartFrame = computed(() => props.timeline.audioTrack?.startFrame || 0)
const audioEndFrame = computed(() => props.timeline.audioTrack?.endFrame || duration.value)
const currentTimecode = computed(() => frameToTimecode(currentFrame.value, fps.value))
const durationTimecode = computed(() => frameToTimecode(duration.value, fps.value))
const audioProgress = computed(() => {
  if (!props.audioUrl || !props.timeline.audioTrack) return 0
  const start = props.timeline.audioTrack.startFrame || 0
  const end = Math.max(start + 1, props.timeline.audioTrack.endFrame || duration.value)
  return Math.max(0, Math.min(100, ((audioTimeFrame.value - start) / (end - start)) * 100))
})

watch(() => props.audioUrl, () => {
  stopPlayback()
  audioTimeFrame.value = 0
})

function setFrame(value, syncAudio = true) {
  const frame = Math.max(0, Math.min(duration.value, Math.round(Number(value) || 0)))
  emit('update-frame', frame)
  if (syncAudio && audioElement.value && props.audioUrl) {
    const audioFrameTime = Math.max(0, frame - audioStartFrame.value) / fps.value
    if (Math.abs((audioElement.value.currentTime || 0) - audioFrameTime) > 0.05) {
      try {
        const audioDuration = audioElement.value.duration
        audioElement.value.currentTime = Number.isFinite(audioDuration) ? Math.min(audioFrameTime, audioDuration) : audioFrameTime
      } catch {
        // A seek can be deferred by the browser until local audio metadata loads.
      }
    }
  }
}

function seekFromPointer(event) {
  if (drag.value) return
  const rect = event.currentTarget.getBoundingClientRect()
  setFrame(frameFromClientX(event.clientX, rect, duration.value))
}

function keyframeFrame(keyframe) {
  return drag.value?.type === 'keyframe' && drag.value.id === keyframe.id
    ? drag.value.previewFrame
    : keyframe.frame
}

function clipRange(clip) {
  if (drag.value?.type !== 'clip' || drag.value.id !== clip.id) {
    return { startFrame: clip.startFrame, endFrame: clip.endFrame }
  }
  return { startFrame: drag.value.previewStart, endFrame: drag.value.previewEnd }
}

function audioRange() {
  const track = props.timeline.audioTrack
  if (!track) return { startFrame: 0, endFrame: 0 }
  if (drag.value?.type === 'audio') return { startFrame: drag.value.previewStart, endFrame: drag.value.previewEnd }
  return { startFrame: track.startFrame, endFrame: track.endFrame }
}

function beginKeyframeDrag(event, keyframe) {
  event.preventDefault()
  event.stopPropagation()
  const lane = event.currentTarget.closest('.timeline-track-area')
  const rect = lane?.getBoundingClientRect()
  if (!rect?.width) return
  drag.value = {
    type: 'keyframe', id: keyframe.id, startX: event.clientX,
    startFrame: keyframe.frame, previewFrame: keyframe.frame,
    laneWidth: rect.width, moved: false,
  }
  try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* Synthetic pointer events may not own a browser pointer. */ }
}

function beginClipDrag(event, clip, mode = 'move') {
  event.preventDefault()
  event.stopPropagation()
  const lane = event.currentTarget.closest('.timeline-track-area')
  const rect = lane?.getBoundingClientRect()
  if (!rect?.width) return
  drag.value = {
    type: 'clip', id: clip.id, mode, startX: event.clientX,
    originalStart: clip.startFrame, originalEnd: clip.endFrame,
    previewStart: clip.startFrame, previewEnd: clip.endFrame,
    laneWidth: rect.width, moved: false,
  }
  try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* Synthetic pointer events may not own a browser pointer. */ }
}

function beginAudioDrag(event, mode = 'move') {
  const track = props.timeline.audioTrack
  if (!track) return
  event.preventDefault()
  event.stopPropagation()
  const lane = event.currentTarget.closest('.timeline-track-area')
  const rect = lane?.getBoundingClientRect()
  if (!rect?.width) return
  drag.value = {
    type: 'audio', mode, id: track.id, startX: event.clientX,
    originalStart: track.startFrame, originalEnd: track.endFrame,
    previewStart: track.startFrame, previewEnd: track.endFrame,
    laneWidth: rect.width, moved: false,
  }
  try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* Synthetic pointer events may not own a browser pointer. */ }
}

function onTimelinePointerMove(event) {
  if (!drag.value) return
  const delta = Math.round(((event.clientX - drag.value.startX) / drag.value.laneWidth) * duration.value)
  if (drag.value.type === 'keyframe') {
    const frame = Math.max(0, Math.min(duration.value, drag.value.startFrame + delta))
    drag.value.previewFrame = frame
    drag.value.moved = frame !== drag.value.startFrame
    return
  }

  const minLength = 1
  if (drag.value.mode === 'move') {
    const length = drag.value.originalEnd - drag.value.originalStart
    const start = Math.max(0, Math.min(duration.value - length, drag.value.originalStart + delta))
    drag.value.previewStart = start
    drag.value.previewEnd = start + length
  } else if (drag.value.mode === 'start') {
    drag.value.previewStart = Math.max(0, Math.min(drag.value.originalEnd - minLength, drag.value.originalStart + delta))
    drag.value.previewEnd = drag.value.originalEnd
  } else {
    drag.value.previewStart = drag.value.originalStart
    drag.value.previewEnd = Math.max(drag.value.originalStart + minLength, Math.min(duration.value, drag.value.originalEnd + delta))
  }
  drag.value.moved = drag.value.previewStart !== drag.value.originalStart || drag.value.previewEnd !== drag.value.originalEnd
}

function finishTimelinePointer() {
  if (!drag.value) return
  const completed = drag.value
  if (completed.moved) {
    suppressClick.value = true
    window.setTimeout(() => { suppressClick.value = false }, 0)
    if (completed.type === 'keyframe') {
      emit('move-keyframe', { id: completed.id, frame: completed.previewFrame })
    } else if (completed.type === 'audio' && completed.mode === 'move') {
      emit('move-audio', completed.previewStart - completed.originalStart)
    } else if (completed.type === 'audio') {
      emit('trim-audio', { edge: completed.mode, frame: completed.mode === 'start' ? completed.previewStart : completed.previewEnd })
    } else if (completed.mode === 'move') {
      emit('move-clip', { id: completed.id, deltaFrames: completed.previewStart - completed.originalStart })
    } else {
      emit('trim-clip', { id: completed.id, edge: completed.mode, frame: completed.mode === 'start' ? completed.previewStart : completed.previewEnd })
    }
  }
  drag.value = null
}

function selectKeyframe(keyframe) {
  if (suppressClick.value) return
  emit('select-keyframe', keyframe.id)
}

function selectClip(clip) {
  if (suppressClick.value) return
  emit('select-clip', clip)
}

function togglePlayback() {
  if (playing.value) {
    stopPlayback()
    return
  }
  if (currentFrame.value >= duration.value) setFrame(0)
  playing.value = true
  const audio = audioElement.value
  if (audio && props.audioUrl) {
    if (currentFrame.value < audioStartFrame.value) {
      startFramePlayback()
      return
    }
    startAudioPlayback()
    return
  }
  startFramePlayback()
}

function startAudioPlayback() {
  const audio = audioElement.value
  if (!audio || !props.audioUrl) {
    startFramePlayback()
    return
  }
  if (currentFrame.value >= audioEndFrame.value) setFrame(audioStartFrame.value)
  try {
    const audioDuration = audio.duration
    const audioFrameTime = Math.max(0, currentFrame.value - audioStartFrame.value) / fps.value
    audio.currentTime = Number.isFinite(audioDuration) ? Math.min(audioFrameTime, audioDuration) : audioFrameTime
  } catch {
    // Playback will start from the browser's pending seek once metadata is ready.
  }
  audio.play().catch(() => startFramePlayback())
}

function startFramePlayback() {
  window.cancelAnimationFrame(playbackFrameId)
  previousPlaybackTime = 0
  playbackRemainder = 0
  const frameDuration = 1000 / fps.value
  const tick = (time) => {
    if (!playing.value) return
    if (!previousPlaybackTime) previousPlaybackTime = time
    playbackRemainder += Math.min(250, time - previousPlaybackTime)
    previousPlaybackTime = time
    const frameCount = Math.floor(playbackRemainder / frameDuration)
    if (frameCount > 0) {
      playbackRemainder -= frameCount * frameDuration
      const nextFrame = currentFrame.value + frameCount
      if (props.audioUrl && audioElement.value && currentFrame.value < audioStartFrame.value && nextFrame >= audioStartFrame.value) {
        setFrame(audioStartFrame.value, false)
        startAudioPlayback()
        return
      }
      if (nextFrame >= duration.value) {
        setFrame(duration.value, false)
        stopPlayback()
        return
      }
      setFrame(nextFrame, false)
    }
    playbackFrameId = window.requestAnimationFrame(tick)
  }
  playbackFrameId = window.requestAnimationFrame(tick)
}

function stopPlayback() {
  window.cancelAnimationFrame(playbackFrameId)
  playbackFrameId = 0
  if (audioElement.value && !audioElement.value.paused) audioElement.value.pause()
  playing.value = false
}

function onAudioTimeUpdate() {
  if (!audioElement.value || !props.audioUrl) return
  audioTimeFrame.value = audioStartFrame.value + Math.round(audioElement.value.currentTime * fps.value)
  const nextFrame = Math.min(duration.value, audioTimeFrame.value)
  emit('update-frame', nextFrame)
  if (audioTimeFrame.value >= Math.min(duration.value, audioEndFrame.value)) stopPlayback()
}

function onAudioEnded() {
  setFrame(Math.min(audioEndFrame.value, duration.value), false)
  stopPlayback()
}

function onFrameInput(event) {
  setFrame(event.target.valueAsNumber)
}

function onKeyframeClick(keyframe) {
  selectKeyframe(keyframe)
  setFrame(keyframe.frame)
}

function onClipClick(clip) {
  selectClip(clip)
  setFrame(clip.startFrame)
}

onUnmounted(stopPlayback)
</script>

<template>
  <section class="timeline-panel" aria-label="Временная шкала проекта">
    <audio ref="audioElement" :src="audioUrl || undefined" preload="metadata" @timeupdate="onAudioTimeUpdate" @ended="onAudioEnded"></audio>
    <header class="timeline-panel__header">
      <div class="timeline-panel__readout">
        <span class="timeline-panel__kicker">ВРЕМЕННАЯ ШКАЛА</span>
        <strong>Кадр {{ currentFrame }} / {{ duration }} <small>{{ currentTimecode }}</small></strong>
      </div>
      <div class="timeline-panel__transport">
        <button type="button" aria-label="К началу" @click="setFrame(0)">|◀</button>
        <button type="button" aria-label="Кадр назад" @click="setFrame(currentFrame - 1)">‹</button>
        <button class="timeline-panel__play" type="button" :aria-label="playing ? 'Пауза' : 'Воспроизвести'" @click="togglePlayback">{{ playing ? 'Ⅱ' : '▶' }}</button>
        <button type="button" aria-label="Кадр вперёд" @click="setFrame(currentFrame + 1)">›</button>
        <button type="button" aria-label="В конец" @click="setFrame(duration)">▶|</button>
      </div>
      <button class="timeline-panel__add" type="button" @click="emit('add-keyframe')">＋ Ключевой кадр</button>
    </header>

    <label class="timeline-panel__scrubber"><span>00:00</span><input :value="currentFrame" type="range" min="0" :max="duration" @input="onFrameInput" /><span>{{ durationTimecode.slice(3, 8) }}</span></label>

    <div class="timeline-panel__tracks" :style="{ '--ruler-step': `${rulerStep}%` }">
      <div class="timeline-row timeline-row--ruler">
        <div class="timeline-row__label"><strong>Общее время</strong><small>{{ durationTimecode.slice(3, 8) }}</small></div>
        <div class="timeline-ruler" @pointerdown="seekFromPointer" @pointermove="onTimelinePointerMove" @pointerup="finishTimelinePointer">
          <span v-for="tick in ticks" :key="tick.frame" :style="{ left: `${frameToPercent(tick.frame, duration)}%` }">{{ tick.label }}</span>
          <i class="timeline-cursor" :style="{ left: `${frameToPercent(currentFrame, duration)}%` }"></i>
        </div>
      </div>

      <div class="timeline-row">
        <div class="timeline-row__label"><strong>Движение</strong><small>{{ actors.find((actor) => actor.id === selectedActorId)?.name || 'Модели' }}</small></div>
        <div class="timeline-track-area" @pointerdown="seekFromPointer" @pointermove="onTimelinePointerMove" @pointerup="finishTimelinePointer" @pointercancel="finishTimelinePointer">
          <button
            v-for="keyframe in timeline.keyframes"
            :key="keyframe.id"
            class="timeline-keyframe"
            :class="{ 'timeline-keyframe--active': selectedKeyframeId === keyframe.id }"
            :style="{ left: `${frameToPercent(keyframeFrame(keyframe), duration)}%`, '--keyframe-color': actors.find((actor) => actor.id === keyframe.actorId)?.color || '#dba36d' }"
            type="button"
            :aria-label="`Ключевой кадр ${keyframe.frame}`"
            @pointerdown="beginKeyframeDrag($event, keyframe)"
            @click.stop="onKeyframeClick(keyframe)"
          ></button>
          <i class="timeline-cursor" :style="{ left: `${frameToPercent(currentFrame, duration)}%` }"></i>
        </div>
      </div>

      <div class="timeline-row">
        <div class="timeline-row__label"><strong>Анимация</strong><small>{{ timeline.clips.length }} клипов</small></div>
        <div class="timeline-track-area" @pointerdown="seekFromPointer" @pointermove="onTimelinePointerMove" @pointerup="finishTimelinePointer" @pointercancel="finishTimelinePointer">
          <div
            v-for="clip in timeline.clips"
            :key="clip.id"
            class="timeline-clip"
            :class="{ 'timeline-clip--active': selectedClipId === clip.id, 'timeline-clip--dragging': drag?.id === clip.id }"
            :style="{
              left: `${frameToPercent(clipRange(clip).startFrame, duration)}%`,
              width: `${Math.max(0.8, frameToPercent(clipRange(clip).endFrame - clipRange(clip).startFrame, duration))}%`,
            }"
            @pointerdown="beginClipDrag($event, clip, 'move')"
            @click.stop="onClipClick(clip)"
          >
            <button class="timeline-clip__handle timeline-clip__handle--start" type="button" aria-label="Изменить начало клипа" @pointerdown="beginClipDrag($event, clip, 'start')"></button>
            <span class="timeline-clip__name">{{ clip.name }}</span>
            <button class="timeline-clip__remove" type="button" aria-label="Удалить клип" @pointerdown.stop.prevent @click.stop="emit('remove-clip', clip.id)">×</button>
            <button class="timeline-clip__handle timeline-clip__handle--end" type="button" aria-label="Изменить конец клипа" @pointerdown="beginClipDrag($event, clip, 'end')"></button>
          </div>
          <i class="timeline-cursor" :style="{ left: `${frameToPercent(currentFrame, duration)}%` }"></i>
        </div>
      </div>

      <div class="timeline-row">
        <div class="timeline-row__label"><strong>Музыка</strong><small>{{ timeline.audioTrack?.name || 'Нет файла' }}</small></div>
        <div class="timeline-track-area timeline-track-area--audio" @pointerdown="seekFromPointer" @pointermove="onTimelinePointerMove" @pointerup="finishTimelinePointer">
          <div v-if="timeline.audioTrack" class="timeline-audio-clip" :style="{ left: `${frameToPercent(audioRange().startFrame, duration)}%`, width: `${frameToPercent(audioRange().endFrame - audioRange().startFrame, duration)}%` }" @pointerdown="beginAudioDrag($event, 'move')">
            <button class="timeline-clip__handle timeline-clip__handle--start" type="button" aria-label="Изменить начало аудио" @pointerdown="beginAudioDrag($event, 'start')"></button>
            <span class="timeline-audio-clip__progress" :style="{ width: `${audioProgress}%` }"></span>
            <strong>{{ timeline.audioTrack.name }}</strong>
            <button class="timeline-clip__handle timeline-clip__handle--end" type="button" aria-label="Изменить конец аудио" @pointerdown="beginAudioDrag($event, 'end')"></button>
          </div>
          <button v-else class="timeline-empty-track" type="button" @click.stop="emit('add-audio')">＋ Добавить аудиофайл</button>
          <i class="timeline-cursor" :style="{ left: `${frameToPercent(currentFrame, duration)}%` }"></i>
        </div>
      </div>
    </div>
  </section>
</template>
