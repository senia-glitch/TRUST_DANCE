const MAX_FILE_BYTES = 1_000_000
const MAX_KEYFRAMES = 1_000
const EASINGS = new Set(['linear', 'ease-in', 'ease-out', 'ease-in-out'])

export async function parseMotionFile(file) {
  if (!file || !/\.json$/i.test(file.name || '')) throw new Error('Выберите JSON-файл траектории.')
  if (file.size > MAX_FILE_BYTES) throw new Error('Файл траектории больше 1 МБ.')

  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Файл не является корректным JSON.')
  }

  if (!data || data.version !== 1) throw new Error('Поддерживается только формат траектории версии 1.')
  if (!Array.isArray(data.keyframes) || data.keyframes.length < 2 || data.keyframes.length > MAX_KEYFRAMES) {
    throw new Error(`В файле должно быть от 2 до ${MAX_KEYFRAMES} ключевых кадров.`)
  }

  const fps = Number(data.fps ?? 24)
  if (!Number.isInteger(fps) || fps < 1 || fps > 60) throw new Error('Частота кадров должна быть целым числом от 1 до 60.')

  const keyframes = data.keyframes.map((keyframe, index) => {
    const frame = Number(keyframe.frame)
    const x = Number(keyframe.x)
    const y = Number(keyframe.y)
    if (!Number.isInteger(frame) || frame < 0 || frame > 36_000) {
      throw new Error(`Кадр в ключе ${index + 1} должен быть целым числом от 0 до 36000.`)
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) {
      throw new Error(`Координаты в ключе ${index + 1} должны быть в диапазоне 0–100.`)
    }
    return {
      frame,
      x,
      y,
      easing: EASINGS.has(keyframe.easing) ? keyframe.easing : 'linear',
    }
  }).sort((a, b) => a.frame - b.frame)

  if (keyframes.some((keyframe, index) => index > 0 && keyframe.frame === keyframes[index - 1].frame)) {
    throw new Error('В файле не должно быть двух ключевых кадров на одном кадре.')
  }

  const lastFrame = keyframes[keyframes.length - 1].frame
  const requestedDuration = Number(data.durationFrames ?? lastFrame)
  if (!Number.isInteger(requestedDuration) || requestedDuration < lastFrame || requestedDuration > 36_000) {
    throw new Error('Длительность проекта должна покрывать все ключи и быть не больше 36000 кадров.')
  }

  return {
    version: 1,
    name: String(data.name || file.name.replace(/\.json$/i, '')).trim().slice(0, 80),
    fps,
    durationFrames: requestedDuration,
    keyframes,
  }
}
