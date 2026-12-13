// PARCH-7: checks for video slides in the home ad carousel, run in the browser
// before upload. Keep the limits in sync with parchi-backend
// src/utils/home-ad-video.util.ts.

export const AD_VIDEO_MAX_BYTES = 20 * 1024 * 1024
export const AD_VIDEO_MAX_DURATION_MS = 60_000

export interface Mp4Info {
  /** Video codec fourcc from the sample description, e.g. avc1, hvc1. */
  codec: string | null
  /** moov before mdat, so playback can start before the whole file downloads. */
  fastStart: boolean
}

const VIDEO_CODECS = ['avc1', 'avc3', 'hvc1', 'hev1', 'av01', 'vp09', 'mp4v']
const H264_CODECS = new Set(['avc1', 'avc3'])

function fourcc(bytes: Uint8Array, at: number): string {
  return String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3])
}

/** Reads the top-level boxes of an mp4 and finds the video codec inside moov. */
export function parseMp4(buffer: ArrayBuffer): Mp4Info {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  let offset = 0
  let moov: [number, number] | null = null
  let mdatAt = -1
  let moovAt = -1
  while (offset + 8 <= bytes.length) {
    let size = view.getUint32(offset)
    const type = fourcc(bytes, offset + 4)
    if (size === 1 && offset + 16 <= bytes.length) {
      size = Number(view.getBigUint64(offset + 8))
    } else if (size === 0) {
      size = bytes.length - offset
    }
    if (size < 8) break
    if (type === 'moov') {
      moov = [offset, Math.min(offset + size, bytes.length)]
      moovAt = offset
    } else if (type === 'mdat' && mdatAt < 0) {
      mdatAt = offset
    }
    offset += size
  }
  let codec: string | null = null
  if (moov) {
    // The codec fourcc is the type of the sample entry inside stsd; scanning
    // moov for the known codec names is enough to tell H.264 from the rest.
    for (let i = moov[0]; i + 4 <= moov[1] && !codec; i++) {
      const name = fourcc(bytes, i)
      if (VIDEO_CODECS.includes(name)) codec = name
    }
  }
  return { codec, fastStart: moovAt >= 0 && (mdatAt < 0 || moovAt < mdatAt) }
}

const CODEC_NAMES: Record<string, string> = {
  hvc1: 'HEVC (H.265)',
  hev1: 'HEVC (H.265)',
  av01: 'AV1',
  vp09: 'VP9',
  mp4v: 'MPEG-4 Part 2',
}

export interface VideoCheck {
  error?: string
  /** Non-blocking advice for the admin. */
  warning?: string
  durationMs?: number
}

/** Loads a video element and resolves once its metadata (duration, size) is known. */
export function loadVideoMetadata(src: string, crossOrigin = false): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'auto'
    video.muted = true
    video.playsInline = true
    if (crossOrigin) video.crossOrigin = 'anonymous'
    const timer = window.setTimeout(() => reject(new Error('Timed out loading video')), 15_000)
    video.onloadedmetadata = () => {
      window.clearTimeout(timer)
      resolve(video)
    }
    video.onerror = () => {
      window.clearTimeout(timer)
      reject(new Error('This browser could not read the video'))
    }
    video.src = src
  })
}

/** Validates a picked file: mp4 container, H.264, size and length limits. */
export async function checkVideoFile(file: File): Promise<VideoCheck> {
  const isMp4 = file.type === 'video/mp4' || /\.mp4$/i.test(file.name)
  if (!isMp4) return { error: 'Use an .mp4 video (H.264). Export MOV/WebM files as MP4 first.' }
  if (file.size > AD_VIDEO_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1)
    return { error: `Video is ${mb} MB; the limit is ${AD_VIDEO_MAX_BYTES / (1024 * 1024)} MB.` }
  }

  const info = parseMp4(await file.arrayBuffer())
  if (info.codec && !H264_CODECS.has(info.codec)) {
    return {
      error: `This video is ${CODEC_NAMES[info.codec] ?? info.codec}. Re-export it as H.264 so every phone can play it.`,
    }
  }
  if (!info.codec) return { error: 'Could not find an H.264 video track in this file.' }

  const url = URL.createObjectURL(file)
  try {
    const video = await loadVideoMetadata(url)
    const durationMs = Math.round(video.duration * 1000)
    if (!isFinite(durationMs) || durationMs <= 0) return { error: 'Could not read the video length.' }
    if (durationMs > AD_VIDEO_MAX_DURATION_MS) {
      return {
        error: `Video is ${Math.round(durationMs / 1000)}s long; keep ads under ${AD_VIDEO_MAX_DURATION_MS / 1000}s.`,
      }
    }
    return {
      durationMs,
      warning: info.fastStart
        ? undefined
        : 'Tip: export with "fast start" / "optimize for web" so the ad starts playing sooner.',
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Grabs a frame near the start of the clip as a JPEG, to use as the poster.
 * Remote URLs need CORS headers (Supabase storage has them); otherwise this
 * rejects and the admin has to upload a poster.
 */
export async function capturePosterFrame(src: string, crossOrigin = false): Promise<Blob> {
  const video = await loadVideoMetadata(src, crossOrigin)
  const at = Math.min(0.5, video.duration / 4 || 0)
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Timed out seeking video')), 15_000)
    video.onseeked = () => {
      window.clearTimeout(timer)
      resolve()
    }
    video.currentTime = at
  })
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const ctx = canvas.getContext('2d')
  if (!ctx || !canvas.width) throw new Error('Could not draw the video frame')
  ctx.drawImage(video, 0, 0)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode poster'))), 'image/jpeg', 0.85),
  )
}

export function formatDuration(ms: number | null | undefined): string {
  if (!ms) return ''
  const s = Math.round(ms / 1000)
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`
}
