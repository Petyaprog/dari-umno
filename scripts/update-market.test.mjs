import assert from 'node:assert/strict'
import test from 'node:test'
import { effectiveGiftImage, mergeMarketUpdates } from './update-market.mjs'

test('market updates only price, URL, and auto image', () => {
  const original = {
    id: 'gift-1',
    title: 'Manual title',
    description: 'Manual description',
    query: 'Search phrase',
    categories: ['manual category'],
    tags: ['manual tag'],
    image: 'https://example.com/manual.jpg',
    price: 100,
    url: 'https://example.com/old',
    autoImage: null,
  }

  const [updated] = mergeMarketUpdates([original], [
    { id: 'gift-1', title: 'Must not replace', price: 250, url: 'https://market.example/item', autoImage: 'https://market.example/image.jpg' },
  ])

  assert.equal(updated.price, 250)
  assert.equal(updated.url, 'https://market.example/item')
  assert.equal(updated.autoImage, 'https://market.example/image.jpg')
  assert.equal(updated.title, original.title)
  assert.equal(updated.description, original.description)
  assert.equal(updated.query, original.query)
  assert.deepEqual(updated.categories, original.categories)
  assert.deepEqual(updated.tags, original.tags)
  assert.equal(updated.image, original.image)
})

test('manual image always takes precedence over auto image', () => {
  assert.equal(
    effectiveGiftImage({ image: 'https://manual.example/image.jpg', autoImage: 'https://auto.example/image.jpg' }),
    'https://manual.example/image.jpg',
  )
  assert.equal(effectiveGiftImage({ image: null, autoImage: 'https://auto.example/image.jpg' }), 'https://auto.example/image.jpg')
})
