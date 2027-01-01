import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

// The page should open in Chrome and Edge 100, Safari 15.4 and Firefox 102.
// These functions and rules came later. One of them can leave the page blank.
const dist = new URL('../dist/', import.meta.url)
// Comments may name them, and @supports asks the browser first.
const plain = text => text.replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, '').replace(/@supports[^{]*\{[^}]*\}\}/g, '')
const files = end => readdirSync(dist).filter(name => name.endsWith(end)).map(name => [name, plain(readFileSync(new URL(name, dist), 'utf8'))])
const later = {
  '.js': [/\.(toSorted|toReversed|toSpliced|findLast|findLastIndex|isWellFormed)\(/, /\.with\(/, /URL\.canParse/, /AbortSignal\.(timeout|any)/, /(Object|Map)\.groupBy/, /withResolvers/, /Array\.fromAsync/,
    /from\s+['"][^'"]+\.json['"]/, /(with|assert)\s*\{\s*type/, /\(\?<[=!]/, /\.(union|intersection|difference|isSubsetOf)\(/, /Iterator\.from/, /\.requestClose\(/, /\.checkVisibility\(/],
  '.css': [/:has\(/, /@container|@layer|@scope|@starting-style/, /^\s*&/m, /(height|top|bottom):[^;}]*\d(dvh|svh|lvh)/, /\b(light-dark|round|oklch)\(/, /text-box|field-sizing/]
}

for (const [end, rules] of Object.entries(later)) test('no ' + end + ' file needs a browser from after 2022', () => {
  for (const [name, text] of files(end)) for (const rule of rules) assert.doesNotMatch(text, rule, name)
})

test('newer colors have a plain one before them', () => {
  for (const [name, text] of files('.css')) for (const [rule] of text.matchAll(/[^{}]*\{[^{}]*color-mix[^{}]*\}/g)) {
    assert.match(rule, /background:#[0-9a-f]+;background:color-mix/, name + ' ' + rule)
  }
})

test('without the script, a sentence says what is missing and where to look', () => {
  const page = readFileSync(new URL('index.html', dist), 'utf8')
  assert.match(page, /<p id="start">.*JavaScript.*<a href="https:\/\/github\.com\/a-polle\/orbit-atlas/s)
})

test('the security header lets older Firefox versions load the icons', () => {
  const policy = readFileSync(new URL('_headers', dist), 'utf8').match(/Content-Security-Policy: (.*)/)[1]
  assert.match(policy, /default-src 'self'/)
  for (const kind of ['object', 'frame', 'worker', 'media', 'manifest']) assert.match(policy, new RegExp(kind + "-src 'none'"))
  assert.match(policy, /script-src 'self';/)
})
