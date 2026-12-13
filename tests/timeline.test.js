import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_DURATION_FRAMES,
  DEFAULT_FPS,
  applyMotionKeyframes,
  createClip,
  frameFromClientX,
  frameToPercent,
  frameToTimecode,
  getRulerTicks,
  moveAudioTrack,
  moveClip,
  moveKeyframe,
  normalizeTimeline,
  percentToFrame,
  positionAtFrame,
  removeKeyframe,
  rescaleFrameCount,
  timecodeToFrame,
  trimAudioTrack,
  trimClip,
  upsertKeyframe,
} from '../src/lib/timeline.js'

test('normalizes legacy editor data into one bounded timeline', () => {
  const timeline = normalizeTimeline({}, {
    frame: 24,
    controlPoints: [{ id: 'p1', actorId: 'a1', x: 12, y: 27, frame: 140 }],
    animations: [{ id: 'c1', actorId: 'a1', start: 18, end: 42 }],
    layers: [{ id: 'l1', name: 'Основной слой' }],
  })

  assert.equal(timeline.fps, DEFAULT_FPS)
  assert.equal(timeline.currentFrame, 24)
  assert.equal(timeline.durationFrames, 140)
  assert.equal(timeline.keyframes[0].frame, 140)
  assert.equal(timeline.clips[0].startFrame, 18)
  assert.equal(timeline.clips[0].endFrame, 42)
  assert.equal(timeline.layers[0].id, 'l1')
})

test('frame/timecode and timeline coordinate conversions are inverse within one frame', () => {
  const frame = 97
  const label = frameToTimecode(frame, DEFAULT_FPS)
  assert.equal(label, '00:00:04:01')
  assert.equal(timecodeToFrame(label, DEFAULT_FPS), frame)
  assert.equal(percentToFrame(frameToPercent(frame, 120), 120), frame)
  assert.equal(frameFromClientX(75, { left: 25, width: 100 }, 120), 60)
  assert.equal(rescaleFrameCount(30, 30, 24), 24)
})

test('ruler labels represent seconds rather than arbitrary frame indices', () => {
  const ticks = getRulerTicks(DEFAULT_DURATION_FRAMES, DEFAULT_FPS)
  assert.deepEqual(ticks.map((tick) => tick.frame), [0, 24, 48, 72, 96, 120])
  assert.deepEqual(ticks.map((tick) => tick.label), ['00:00', '00:01', '00:02', '00:03', '00:04', '00:05'])
})

test('keyframes upsert per actor and interpolate predictably', () => {
  const timeline = normalizeTimeline({ durationFrames: 120, keyframes: [], clips: [] })
  upsertKeyframe(timeline, 'actor-a', 0, { x: 10, y: 20 })
  upsertKeyframe(timeline, 'actor-a', 24, { x: 90, y: 60 })
  upsertKeyframe(timeline, 'actor-a', 24, { x: 80, y: 50 }, 'linear')

  assert.equal(timeline.keyframes.length, 2)
  assert.deepEqual(positionAtFrame(timeline, 'actor-a', 12), { x: 45, y: 35 })
  assert.deepEqual(positionAtFrame(timeline, 'actor-a', 24), { x: 80, y: 50 })
  assert.deepEqual(positionAtFrame(timeline, 'actor-other', 12, { x: 35, y: 40 }), { x: 35, y: 40 })
})

test('applies imported motion frames relative to the current timeline position', () => {
  const timeline = normalizeTimeline({ durationFrames: 120, currentFrame: 48, keyframes: [], clips: [] })
  const count = applyMotionKeyframes(timeline, 'actor-a', [
    { frame: 0, x: 10, y: 20 },
    { frame: 24, x: 70, y: 60 },
  ], timeline.currentFrame)

  assert.equal(count, 2)
  assert.deepEqual(timeline.keyframes.map((keyframe) => keyframe.frame), [48, 72])
})

test('keyframe movement rejects collisions and deletion is explicit', () => {
  const timeline = normalizeTimeline({ durationFrames: 120, keyframes: [], clips: [] })
  const first = upsertKeyframe(timeline, 'actor-a', 8, { x: 10, y: 10 })
  const second = upsertKeyframe(timeline, 'actor-a', 20, { x: 20, y: 20 })

  assert.equal(moveKeyframe(timeline, first.id, 20), false)
  assert.equal(moveKeyframe(timeline, first.id, 12), true)
  assert.equal(timeline.keyframes.find((item) => item.id === first.id).frame, 12)
  assert.equal(removeKeyframe(timeline, second.id), true)
  assert.equal(removeKeyframe(timeline, second.id), false)
})

test('clips preserve duration when moved, trim within bounds, and extend the timeline', () => {
  const timeline = normalizeTimeline({ durationFrames: 120, keyframes: [], clips: [] })
  const clip = createClip(timeline, { name: 'Поворот', actorId: 'actor-a', startFrame: 118, durationFrames: 24 })

  assert.equal(timeline.durationFrames, 144)
  assert.equal(clip.endFrame - clip.startFrame, 24)
  assert.equal(moveClip(timeline, clip.id, -200), true)
  assert.equal(clip.startFrame, 0)
  assert.equal(clip.endFrame, 24)
  assert.equal(trimClip(timeline, clip.id, 'start', 120), true)
  assert.equal(clip.startFrame, 23)
  assert.equal(trimClip(timeline, clip.id, 'end', 4), true)
  assert.equal(clip.endFrame, 24)
})

test('smooth easing changes only the segment between the selected keyframes', () => {
  const timeline = normalizeTimeline({ durationFrames: 120, keyframes: [], clips: [] })
  upsertKeyframe(timeline, 'actor-a', 0, { x: 0, y: 0 }, 'ease-in')
  upsertKeyframe(timeline, 'actor-a', 24, { x: 100, y: 100 })

  assert.deepEqual(positionAtFrame(timeline, 'actor-a', 12), { x: 25, y: 25 })
})

test('audio clips move and trim without exceeding source or timeline bounds', () => {
  const timeline = normalizeTimeline({
    durationFrames: 120,
    audioTrack: { id: 'audio-1', assetId: 'file-1', name: 'Репетиция', startFrame: 0, endFrame: 96, sourceDurationFrames: 96 },
    keyframes: [], clips: [],
  })

  assert.equal(moveAudioTrack(timeline, 12), true)
  assert.deepEqual([timeline.audioTrack.startFrame, timeline.audioTrack.endFrame], [12, 108])
  assert.equal(trimAudioTrack(timeline, 'start', 40), true)
  assert.deepEqual([timeline.audioTrack.startFrame, timeline.audioTrack.endFrame], [40, 108])
  assert.equal(trimAudioTrack(timeline, 'end', 120), true)
  assert.equal(timeline.audioTrack.endFrame, 120)
})
