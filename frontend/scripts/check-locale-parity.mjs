import fs from 'node:fs'
import path from 'node:path'

const baseDir = path.resolve(process.cwd(), 'lib/i18n/messages')
const baseLocale = 'en.json'
const targetLocales = ['zh-TW.json', 'th.json', 'id.json', 'vi.json']

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function flatten(obj, prefix = '') {
  const map = new Map()
  if (typeof obj !== 'object' || obj === null) return map

  for (const [key, value] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      for (const [nestedKey, nestedVal] of flatten(value, next)) {
        map.set(nestedKey, nestedVal)
      }
    } else {
      map.set(next, value)
    }
  }

  return map
}

function placeholders(text) {
  if (typeof text !== 'string') return []
  const matches = text.match(/\{(\w+)\}/g) ?? []
  return [...new Set(matches.map((m) => m.slice(1, -1)))].sort()
}

const basePath = path.join(baseDir, baseLocale)
const base = flatten(readJson(basePath))
let hasError = false

for (const localeFile of targetLocales) {
  const localePath = path.join(baseDir, localeFile)
  const locale = flatten(readJson(localePath))

  const missing = []
  const extra = []
  const placeholderMismatch = []

  for (const key of base.keys()) {
    if (!locale.has(key)) {
      missing.push(key)
      continue
    }

    const baseVal = base.get(key)
    const localeVal = locale.get(key)

    if (typeof baseVal === 'string' && typeof localeVal === 'string') {
      const a = placeholders(baseVal).join(',')
      const b = placeholders(localeVal).join(',')
      if (a !== b) {
        placeholderMismatch.push(`${key} (base: [${a}] vs locale: [${b}])`)
      }
    }
  }

  for (const key of locale.keys()) {
    if (!base.has(key)) extra.push(key)
  }

  if (missing.length || extra.length || placeholderMismatch.length) {
    hasError = true
    console.error(`\n[i18n] ${localeFile} has parity issues:`)
    if (missing.length) {
      console.error(`  Missing keys (${missing.length}):`)
      missing.slice(0, 20).forEach((k) => console.error(`    - ${k}`))
      if (missing.length > 20) console.error(`    ... and ${missing.length - 20} more`)
    }
    if (extra.length) {
      console.error(`  Extra keys (${extra.length}):`)
      extra.slice(0, 20).forEach((k) => console.error(`    - ${k}`))
      if (extra.length > 20) console.error(`    ... and ${extra.length - 20} more`)
    }
    if (placeholderMismatch.length) {
      console.error(`  Placeholder mismatches (${placeholderMismatch.length}):`)
      placeholderMismatch.slice(0, 20).forEach((k) => console.error(`    - ${k}`))
      if (placeholderMismatch.length > 20) console.error(`    ... and ${placeholderMismatch.length - 20} more`)
    }
  } else {
    console.log(`[i18n] ${localeFile}: OK`)
  }
}

if (hasError) {
  process.exit(1)
}

console.log('\n[i18n] All locale files are in parity with en.json')

