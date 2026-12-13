export const DEFAULT_FPS = 24
export const DEFAULT_DURATION_FRAMES = 120
export const MIN_CLIP_FRAMES = 1

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const asFrame = (value) => Math.max(0, Math.round(Number(value) || 0))

export function clampFrame(frame, durationFrames) {
  return clamp(asFrame(frame), 0, Math.max(0, asFrame(durationFrames)))
}

export function frameToPercent(frame, durationFrames) {
  const duration = Math.max(1, asFrame(durationFrames))
  return (clampFrame(frame, duration) / duration) * 100
}

export function percentToFrame(percent, durationFrames, snapFrames = 1) {
  const duration = Math.max(1, asFrame(durationFrames))
  const snap = Math.max(1, asFrame(snapFrames))
  const raw = (clamp(Number(percent) || 0, 0, 100) / 100) * duration
  return clampFrame(Math.round(raw / snap) * snap, duration)
}

export function frameFromClientX(clientX, rect, durationFrames, snapFrames = 1) {
  if (!rect || rect.width <= 0) return 0
  return percentToFrame(((clientX - rect.left) / rect.width) * 100, durationFrames, snapFrames)
}

export function frameToTimecode(frame, fps = DEFAULT_FPS) {
  const safeFps = Math.max(1, asFrame(fps))
  const safeFrame = asFrame(frame)
  const totalSeconds = Math.floor(safeFrame / safeFps)
  const frames = safeFrame % safeFps
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds, frames].map((value) => String(value).padStart(2, '0')).join(':')
}

export function timecodeToFrame(timecode, fps = DEFAULT_FPS) {
  const parts = String(timecode).split(':').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) return 0
  const [hours, minutes, seconds, frames] = parts
  const safeFps = Math.max(1, asFrame(fps))
  return asFrame((((hours * 60 + minutes) * 60 + seconds) * safeFps) + frames)
}

export function rescaleFrameCount(frameCount, sourceFps, targetFps) {
  const from = Math.max(1, asFrame(sourceFps))
  const to = Math.max(1, asFrame(targetFps))
  return Math.round(asFrame(frameCount) * to / from)
}

export function getRulerTicks(durationFrames, fps = DEFAULT_FPS) {
  const duration = Math.max(1, asFrame(durationFrames))
  const safeFps = Math.max(1, asFrame(fps))
  const seconds = duration / safeFps
  const intervalSeconds = seconds <= 12 ? 1 : seconds <= 30 ? 2 : 5
  const interval = intervalSeconds * safeFps
  const ticks = []
  for (let frame = 0; frame < duration; frame += interval) {
    ticks.push({ frame, label: frameToTimecode(frame, fps).slice(3, 8) })
  }
  if (!ticks.length || ticks[ticks.length - 1].frame !== duration) {
    ticks.push({ frame: duration, label: frameToTimecode(duration, fps).slice(3, 8) })
  }
  return ticks
}

function normalizeKeyframe(keyframe, index, durationFrames) {
  return {
    id: keyframe.id || `key-${index + 1}`,
    actorId: String(keyframe.actorId || ''),
    frame: clampFrame(keyframe.frame, durationFrames),
    x: clamp(Number(keyframe.x) || 0, 0, 100),
    y: clamp(Number(keyframe.y) || 0, 0, 100),
    easing: keyframe.easing || 'linear',
  }
}

function normalizeClip(clip, index, durationFrames) {
  const startFrame = clampFrame(clip.startFrame ?? clip.start, durationFrames)
  let endFrame = clampFrame(clip.endFrame ?? clip.end, durationFrames)
  if (endFrame - startFrame < MIN_CLIP_FRAMES) {
    endFrame = Math.min(durationFrames, startFrame + MIN_CLIP_FRAMES)
  }
  return {
    id: clip.id || `clip-${index + 1}`,
    name: String(clip.name || `Анимация ${index + 1}`),
    actorId: String(clip.actorId || ''),
    layerId: String(clip.layerId || ''),
    startFrame: Math.min(startFrame, endFrame - MIN_CLIP_FRAMES),
    endFrame,
  }
}

export function normalizeTimeline(timeline = {}, legacy = {}) {
  const fps = Math.max(1, asFrame(timeline.fps ?? legacy.fps ?? DEFAULT_FPS))
  const requestedDuration = Math.max(1, asFrame(timeline.durationFrames ?? legacy.durationFrames ?? DEFAULT_DURATION_FRAMES))
  const rawKeyframes = timeline.keyframes ?? legacy.controlPoints ?? []
  const rawClips = timeline.clips ?? legacy.animations ?? []
  const audioInput = timeline.audioTrack ?? legacy.audioTrack ?? (legacy.musicTrack ? {
    id: 'audio-legacy', assetId: '', name: String(legacy.musicTrack), startFrame: 0,
  } : null)
  const rawAudioTrack = typeof audioInput === 'string' ? { id: 'audio-legacy', assetId: '', name: audioInput, startFrame: 0 } : audioInput
  const lastPoint = Array.isArray(rawKeyframes) ? Math.max(0, ...rawKeyframes.map((point) => asFrame(point.frame))) : 0
  const lastClip = Array.isArray(rawClips) ? Math.max(0, ...rawClips.map((clip) => asFrame(clip.endFrame ?? clip.end))) : 0
  const lastAudioFrame = rawAudioTrack ? asFrame(rawAudioTrack.endFrame ?? requestedDuration) : 0
  const durationFrames = Math.max(requestedDuration, lastPoint, lastClip, lastAudioFrame)
  const keyframes = Array.isArray(rawKeyframes) ? rawKeyframes.map((point, index) => normalizeKeyframe(point, index, durationFrames)) : []
  const clips = Array.isArray(rawClips) ? rawClips.map((clip, index) => normalizeClip(clip, index, durationFrames)) : []
  const layers = Array.isArray(timeline.layers ?? legacy.layers) ? (timeline.layers ?? legacy.layers) : []
  let audioTrack = null
  if (rawAudioTrack) {
    let startFrame = clampFrame(rawAudioTrack.startFrame ?? 0, durationFrames)
    let endFrame = clampFrame(rawAudioTrack.endFrame ?? durationFrames, durationFrames)
    if (endFrame <= startFrame) {
      if (startFrame < durationFrames) endFrame = startFrame + 1
      else {
        startFrame = Math.max(0, durationFrames - 1)
        endFrame = durationFrames
      }
    }
    audioTrack = {
      id: String(rawAudioTrack.id || 'audio-track'),
      assetId: String(rawAudioTrack.assetId || ''),
      name: String(rawAudioTrack.name || ''),
      startFrame,
      endFrame,
      sourceDurationFrames: Math.max(1, asFrame(rawAudioTrack.sourceDurationFrames ?? (endFrame - startFrame))),
    }
  }

  const normalizedClips = clips.map((clip) => ({
    ...clip,
    layerId: clip.layerId || layers[0]?.id || '',
  }))

  return {
    fps,
    durationFrames,
    currentFrame: clampFrame(timeline.currentFrame ?? legacy.frame ?? 0, durationFrames),
    keyframes,
    clips: normalizedClips,
    layers: layers.map((layer, index) => ({
      id: layer.id || `layer-${index + 1}`,
      name: String(layer.name || `Слой ${index + 1}`),
    })),
    audioTrack,
  }
}

function growDuration(timeline, requiredFrame) {
  if (requiredFrame <= timeline.durationFrames) return
  const seconds = Math.ceil(requiredFrame / timeline.fps)
  timeline.durationFrames = Math.max(DEFAULT_DURATION_FRAMES, seconds * timeline.fps)
}

export function upsertKeyframe(timeline, actorId, frame, position, easing = 'linear') {
  const targetFrame = asFrame(frame)
  growDuration(timeline, targetFrame)
  const existing = timeline.keyframes.find((keyframe) => keyframe.actorId === actorId && keyframe.frame === targetFrame)
  if (existing) {
    existing.x = clamp(Number(position.x) || 0, 0, 100)
    existing.y = clamp(Number(position.y) || 0, 0, 100)
    existing.easing = easing
    return existing
  }
  const keyframe = {
    id: `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: String(actorId), frame: targetFrame,
    x: clamp(Number(position.x) || 0, 0, 100),
    y: clamp(Number(position.y) || 0, 0, 100),
    easing,
  }
  timeline.keyframes.push(keyframe)
  timeline.keyframes.sort((a, b) => a.frame - b.frame)
  return keyframe
}

export function applyMotionKeyframes(timeline, actorId, keyframes, offsetFrame = timeline.currentFrame, sourceFps = timeline.fps) {
  if (!Array.isArray(keyframes) || !keyframes.length) return 0
  const offset = asFrame(offsetFrame)
  for (const point of keyframes) {
    const convertedFrame = rescaleFrameCount(point.frame, sourceFps, timeline.fps)
    upsertKeyframe(timeline, actorId, offset + convertedFrame, point, point.easing || 'linear')
  }
  return keyframes.length
}

export function moveKeyframe(timeline, keyframeId, frame) {
  const keyframe = timeline.keyframes.find((item) => item.id === keyframeId)
  if (!keyframe) return false
  const targetFrame = clampFrame(frame, timeline.durationFrames)
  const collision = timeline.keyframes.find((item) => item.id !== keyframeId && item.actorId === keyframe.actorId && item.frame === targetFrame)
  if (collision) return false
  keyframe.frame = targetFrame
  timeline.keyframes.sort((a, b) => a.frame - b.frame)
  return true
}

export function removeKeyframe(timeline, keyframeId) {
  const before = timeline.keyframes.length
  timeline.keyframes = timeline.keyframes.filter((item) => item.id !== keyframeId)
  return timeline.keyframes.length !== before
}

function easingProgress(progress, easing) {
  const t = clamp(progress, 0, 1)
  if (easing === 'ease-in' || easing === 'Резко') return t * t
  if (easing === 'ease-out') return 1 - (1 - t) * (1 - t)
  if (easing === 'ease-in-out' || easing === 'Плавно') return t * t * (3 - 2 * t)
  return t
}

export function positionAtFrame(timeline, actorId, frame, fallback = { x: 50, y: 50 }) {
  const points = timeline.keyframes
    .filter((point) => point.actorId === actorId)
    .sort((a, b) => a.frame - b.frame)
  if (!points.length) return { x: fallback.x, y: fallback.y }
  const current = clampFrame(frame, timeline.durationFrames)
  if (current <= points[0].frame) return { x: points[0].x, y: points[0].y }
  const last = points[points.length - 1]
  if (current >= last.frame) return { x: last.x, y: last.y }
  const nextIndex = points.findIndex((point) => point.frame >= current)
  const from = points[nextIndex - 1]
  const to = points[nextIndex]
  const raw = (current - from.frame) / Math.max(1, to.frame - from.frame)
  const t = easingProgress(raw, from.easing)
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }
}

export function createClip(timeline, { name, actorId, layerId = '', startFrame = 0, durationFrames = 24 }) {
  const start = clampFrame(startFrame, timeline.durationFrames)
  const length = Math.max(MIN_CLIP_FRAMES, asFrame(durationFrames))
  const end = start + length
  growDuration(timeline, end)
  const clip = {
    id: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || `Анимация ${timeline.clips.length + 1}`),
    actorId: String(actorId || ''), layerId: String(layerId || ''),
    startFrame: start, endFrame: Math.min(end, timeline.durationFrames),
  }
  timeline.clips.push(clip)
  return clip
}

export function moveClip(timeline, clipId, deltaFrames) {
  const clip = timeline.clips.find((item) => item.id === clipId)
  if (!clip) return false
  const length = clip.endFrame - clip.startFrame
  const nextStart = clampFrame(clip.startFrame + asSignedFrame(deltaFrames), timeline.durationFrames - length)
  clip.startFrame = nextStart
  clip.endFrame = nextStart + length
  return true
}

export function trimClip(timeline, clipId, edge, targetFrame) {
  const clip = timeline.clips.find((item) => item.id === clipId)
  if (!clip) return false
  const target = clampFrame(targetFrame, timeline.durationFrames)
  if (edge === 'start') clip.startFrame = clamp(target, 0, clip.endFrame - MIN_CLIP_FRAMES)
  else if (edge === 'end') clip.endFrame = clamp(target, clip.startFrame + MIN_CLIP_FRAMES, timeline.durationFrames)
  else return false
  return true
}

export function moveAudioTrack(timeline, deltaFrames) {
  const track = timeline.audioTrack
  if (!track) return false
  const length = track.endFrame - track.startFrame
  const nextStart = clampFrame(track.startFrame + asSignedFrame(deltaFrames), timeline.durationFrames - length)
  track.startFrame = nextStart
  track.endFrame = nextStart + length
  return true
}

export function trimAudioTrack(timeline, edge, targetFrame) {
  const track = timeline.audioTrack
  if (!track) return false
  const target = clampFrame(targetFrame, timeline.durationFrames)
  if (edge === 'start') {
    track.startFrame = clamp(target, 0, track.endFrame - MIN_CLIP_FRAMES)
    return true
  }
  if (edge === 'end') {
    const maxSourceEnd = track.startFrame + track.sourceDurationFrames
    track.endFrame = clamp(target, track.startFrame + MIN_CLIP_FRAMES, Math.min(timeline.durationFrames, maxSourceEnd))
    return true
  }
  return false
}

function asSignedFrame(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number) : 0
}

export function removeClip(timeline, clipId) {
  const before = timeline.clips.length
  timeline.clips = timeline.clips.filter((item) => item.id !== clipId)
  return timeline.clips.length !== before
}
