// Compares two folders of screenshots pixel by pixel (no dependencies:
// a minimal PNG decoder for the 8-bit RGB/RGBA files Chromium writes).
//
//   node tests/fixture-mode/png-diff.mjs tests/screenshots/baseline tests/screenshots/latest [--diff-dir <dir>]
//
// Prints, per file, whether it is identical, how many pixels differ and
// the bounding box of the differences. With --diff-dir, also writes the
// new image dimmed with differing pixels in magenta. Exit code 1 when
// anything differs.

import { mkdirSync, writeFileSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'

function decodePng(buffer) {
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 0
  const idat = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      const bitDepth = data[8]
      colorType = data[9]
      if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || data[12] !== 0) {
        throw new Error(`unsupported PNG (bit depth ${bitDepth}, color type ${colorType}, interlace ${data[12]})`)
      }
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset += 12 + length
  }
  const channels = colorType === 6 ? 4 : 3
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = Buffer.alloc(width * height * 4, 255)
  const previous = Buffer.alloc(stride)
  const current = Buffer.alloc(stride)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? current[x - channels] : 0
      const b = previous[x]
      const c = x >= channels ? previous[x - channels] : 0
      let value = line[x]
      if (filter === 1) value += a
      else if (filter === 2) value += b
      else if (filter === 3) value += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      current[x] = value & 0xff
    }
    for (let x = 0; x < width; x += 1) {
      for (let k = 0; k < channels; k += 1) pixels[(y * width + x) * 4 + k] = current[x * channels + k]
    }
    current.copy(previous)
  }
  return { width, height, pixels }
}

function crc32(bytes) {
  let crc = ~0
  for (const byte of bytes) {
    crc ^= byte
    for (let k = 0; k < 8; k += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return ~crc >>> 0
}

function encodePng({ width, height, pixels }) {
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length)
    out.writeUInt32BE(data.length, 0)
    out.write(type, 4, 'ascii')
    data.copy(out, 8)
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  const raw = Buffer.alloc(height * (width * 4 + 1))
  for (let y = 0; y < height; y += 1) pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// The new image dimmed, with every differing pixel painted magenta.
function diffImage(a, b, rows) {
  const pixels = Buffer.from(b.pixels)
  for (let i = 0; i < pixels.length; i += 4) {
    for (let k = 0; k < 3; k += 1) pixels[i + k] = pixels[i + k] >> 2
  }
  for (const i of rows) {
    pixels[i] = 255
    pixels[i + 1] = 0
    pixels[i + 2] = 255
  }
  return encodePng({ width: b.width, height: b.height, pixels })
}

function compare(a, b, diffPath, threshold) {
  if (a.width !== b.width || a.height !== b.height) {
    return `size differs: ${a.width}×${a.height} vs ${b.width}×${b.height}`
  }
  const differing = []
  let count = 0
  let maxDelta = 0
  let minX = Infinity
  let minY = Infinity
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < a.height; y += 1) {
    for (let x = 0; x < a.width; x += 1) {
      const i = (y * a.width + x) * 4
      const delta = Math.max(
        Math.abs(a.pixels[i] - b.pixels[i]),
        Math.abs(a.pixels[i + 1] - b.pixels[i + 1]),
        Math.abs(a.pixels[i + 2] - b.pixels[i + 2]),
      )
      if (delta > threshold) {
        count += 1
        maxDelta = Math.max(maxDelta, delta)
        differing.push(i)
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }
  if (count === 0) return null
  if (diffPath !== null) writeFileSync(diffPath, diffImage(a, b, differing))
  return `${count} px differ (max channel delta ${maxDelta}) in box x ${minX}–${maxX}, y ${minY}–${maxY}`
}

const OPTIONS = ['--diff-dir', '--threshold']
function option(name) {
  const index = process.argv.indexOf(name)
  return index === -1 ? null : process.argv[index + 1]
}
const positional = process.argv.slice(2).filter((value, index, all) => !OPTIONS.includes(value) && !OPTIONS.includes(all[index - 1]))
const [left, right] = positional
const diffDir = option('--diff-dir')
// A pixel counts as different only when a channel moves by more than
// this (0 = exact). Text-antialiasing noise stays under ~40.
const threshold = Number(option('--threshold') ?? 0)
if (left === undefined || right === undefined || !Number.isFinite(threshold)) {
  console.error('usage: node tests/fixture-mode/png-diff.mjs <dirA> <dirB> [--diff-dir <dir>] [--threshold <0-255>]')
  process.exit(2)
}
if (diffDir !== null) mkdirSync(diffDir, { recursive: true })

let differing = 0
for (const name of (await readdir(left)).filter((file) => file.endsWith('.png')).sort()) {
  let result
  try {
    const [a, b] = await Promise.all([readFile(join(left, name)), readFile(join(right, name))])
    result = a.equals(b) ? null : compare(decodePng(a), decodePng(b), diffDir === null ? null : join(diffDir, name), threshold)
  } catch (error) {
    result = `error: ${error.message}`
  }
  if (result !== null) differing += 1
  console.log(`${result === null ? 'same' : 'DIFF'}  ${name}${result === null ? '' : `  ${result}`}`)
}
console.log(differing === 0 ? '\nall identical' : `\n${differing} file(s) differ`)
process.exitCode = differing === 0 ? 0 : 1
