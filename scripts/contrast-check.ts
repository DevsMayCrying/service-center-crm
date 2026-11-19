import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/assets/styles/tokens.css', import.meta.url), 'utf8')
const vars = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|rgba\([^;]+\))/g)].map((m) => [m[1]!, m[2]!]))

function rgb(hex: string) {
  const value = hex.slice(1)
  const n = value.length === 3 ? value.split('').map((c) => c + c).join('') : value
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16))
}
function luminance(color: string) {
  const channels = rgb(color).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
}
function contrast(a: string, b: string) { const l1 = luminance(a); const l2 = luminance(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }

const pairs = [
  ['text-secondary / bg-surface', vars['graphite-300'], vars['graphite-900'], 4.5],
  ['red-400 / bg-surface', vars['red-400'], vars['graphite-900'], 4.5],
  ['white / red-500', '#FFFFFF', vars['red-500'], 4.5],
] as const
let failed = false
for (const [name, foreground, background, minimum] of pairs) {
  const ratio = contrast(foreground, background)
  const pass = ratio >= minimum
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${ratio.toFixed(2)}:1 (min ${minimum}:1)`)
  if (!pass) failed = true
}
if (failed) process.exit(1)
