import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
require.extensions['.ts'] = (module, filename) => {
  const source = readFileSync(filename, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  module._compile(compiled, filename)
}

const { GIFTS } = require('../lib/gifts.ts')
const { EMPTY_ANSWERS } = require('../lib/recommend.ts')
const { matchGifts } = require('../lib/matchGifts.ts')

test('matches text roots, recipient, and budget locally', () => {
  const result = matchGifts(
    GIFTS,
    {
      ...EMPTY_ANSWERS,
      recipient: 'colleague',
      budget: 'b3',
      details: 'шумоподавление',
    },
    { stopList: [], antiRepeatIds: [] },
  )

  assert.equal(result.items.length, 5)
  assert.equal(result.items[0].gift.id, 'anc-headphones')
})

test('uses fallback catalog items when every gift is blocked', () => {
  const result = matchGifts(
    GIFTS,
    EMPTY_ANSWERS,
    { stopList: GIFTS.map((gift) => gift.id), antiRepeatIds: [] },
  )

  assert.equal(result.items.length, 5)
  assert.match(result.notice ?? '', /повторно/)
})

test('matches occasion categories and does not invent a missing price', () => {
  const gift = {
    ...GIFTS[0],
    id: 'occasion-test',
    title: 'Подарок',
    description: 'Идея для праздника',
    query: 'подарок',
    price: 0,
    priceAvailable: false,
    recipients: [],
    ages: [],
    interests: [],
    characters: [],
    keywords: [],
    tags: [],
    categories: ['годовщина'],
    autoTags: [],
  }
  const result = matchGifts(
    [gift],
    { ...EMPTY_ANSWERS, occasion: 'годовщина', budget: 'b1' },
    { stopList: [], antiRepeatIds: [] },
    1,
  )

  assert.equal(result.items[0].gift.id, 'occasion-test')
  assert.match(result.items[0].reason, /годовщина/)
  assert.doesNotMatch(result.items[0].reason, /бюджете|цена/i)
})
