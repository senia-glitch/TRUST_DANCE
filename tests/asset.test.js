import test from 'node:test'
import assert from 'node:assert/strict'
import { BASE_PATH, asset } from '../src/lib/asset.js'

test('without a Vite build the app lives at the site root', () => {
  assert.equal(BASE_PATH, '/')
})

test('asset joins public files to the base path once', () => {
  assert.equal(asset('/images/hero-dance.webp'), '/images/hero-dance.webp')
  assert.equal(asset('images/video-1.webp'), '/images/video-1.webp')
  assert.equal(asset('//images/x.webp'), '/images/x.webp')
})
