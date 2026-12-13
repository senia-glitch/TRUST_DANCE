import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMotionFile } from '../src/lib/motionFormat.js'

function file(name, value) {
  const text = JSON.stringify(value)
  return { name, size: text.length, text: async () => text }
}

test('parses and orders a valid local trajectory JSON', async () => {
  const parsed = await parseMotionFile(file('path.json', {
    version: 1,
    fps: 24,
    keyframes: [
      { frame: 24, x: 70, y: 50, easing: 'ease-in-out' },
      { frame: 0, x: 20, y: 50 },
    ],
  }))

  assert.equal(parsed.name, 'path')
  assert.equal(parsed.durationFrames, 24)
  assert.deepEqual(parsed.keyframes.map((keyframe) => keyframe.frame), [0, 24])
  assert.equal(parsed.keyframes[0].easing, 'linear')
})

test('rejects unsupported versions and invalid coordinates', async () => {
  await assert.rejects(() => parseMotionFile(file('v2.json', { version: 2, keyframes: [] })), /версии 1/)
  await assert.rejects(() => parseMotionFile(file('bad.json', {
    version: 1,
    keyframes: [{ frame: 0, x: -1, y: 50 }, { frame: 24, x: 50, y: 50 }],
  })), /диапазоне 0–100/)
})

test('rejects duplicate frames and oversized durations', async () => {
  await assert.rejects(() => parseMotionFile(file('duplicates.json', {
    version: 1,
    keyframes: [{ frame: 0, x: 10, y: 10 }, { frame: 0, x: 20, y: 20 }],
  })), /одном кадре/)
  await assert.rejects(() => parseMotionFile(file('long.json', {
    version: 1,
    durationFrames: 36_001,
    keyframes: [{ frame: 0, x: 10, y: 10 }, { frame: 24, x: 20, y: 20 }],
  })), /36000 кадров/)
})
