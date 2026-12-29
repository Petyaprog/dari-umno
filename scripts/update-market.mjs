import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim())
}

export function mergeMarketUpdates(catalog, updates) {
  if (!Array.isArray(catalog) || !Array.isArray(updates)) {
    throw new TypeError('Catalog and market updates must be arrays')
  }

  const updatesById = new Map(
    updates
      .filter((update) => update && typeof update.id === 'string')
      .map((update) => [update.id, update]),
  )

  return catalog.map((gift) => {
    const update = updatesById.get(gift.id)
    if (!update) return gift

    const next = { ...gift }
    if (typeof update.price === 'number' && Number.isFinite(update.price) && update.price >= 0) {
      next.price = update.price
    }
    if (isHttpUrl(update.url)) next.url = update.url.trim()
    if (isHttpUrl(update.autoImage)) next.autoImage = update.autoImage.trim()
    return next
  })
}

export function effectiveGiftImage(gift) {
  if (typeof gift.image === 'string' && gift.image.trim() !== '') return gift.image.trim()
  if (isHttpUrl(gift.autoImage)) return gift.autoImage.trim()
  return gift.image ?? null
}

export async function applyMarketFeed({ catalogPath, feedPath }) {
  const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
  const updates = JSON.parse(await readFile(feedPath, 'utf8'))
  const updated = mergeMarketUpdates(catalog, updates)
  await writeFile(catalogPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8')
  return updated
}

async function main(args) {
  const feedFlag = args.indexOf('--feed')
  if (feedFlag < 0 || !args[feedFlag + 1]) {
    throw new Error(
      'No marketplace API is configured. Until a provider is selected, pass a prepared updates JSON with --feed.',
    )
  }

  const catalogFlag = args.indexOf('--catalog')
  if (catalogFlag >= 0 && !args[catalogFlag + 1]) {
    throw new Error('Provide a catalog path after --catalog')
  }
  const catalogPath = resolve(root, catalogFlag >= 0 ? args[catalogFlag + 1] : 'public/data/gifts.json')
  const feedPath = resolve(process.cwd(), args[feedFlag + 1])
  const updated = await applyMarketFeed({ catalogPath, feedPath })
  console.log(`Applied market updates to ${updated.length} catalog entries.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`Market update failed: ${error.message}`)
    process.exitCode = 1
  })
}
