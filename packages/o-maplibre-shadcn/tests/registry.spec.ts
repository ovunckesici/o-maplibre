// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { registryItemSchema, registrySchema } from 'shadcn-vue/schema'
import { expect, it } from 'vite-plus/test'

function read(path: string) {
  return readFileSync(resolve(import.meta.dirname, '..', path), 'utf8').replaceAll('\r\n', '\n')
}

const registry = registrySchema.parse(JSON.parse(read('registry.json')))

it('publishes the current registry index', () => {
  expect(read('public/r/registry.json')).toBe(read('registry.json'))
})

for (const item of registry.items) {
  it(`ships the current ${item.name} sources under the consumer's UI alias`, () => {
    const directory = `registry/new-york/${item.name}`
    const files = readdirSync(resolve(import.meta.dirname, '..', directory)).filter((file) =>
      /\.(vue|ts)$/.test(file),
    )
    const published = registryItemSchema.parse(JSON.parse(read(`public/r/${item.name}.json`)))
    expect(published).toMatchObject({
      ...item,
      $schema: 'https://shadcn-vue.com/schema/registry-item.json',
    })
    expect(published.files).toHaveLength(files.length)
    for (const name of files) {
      const path = `${directory}/${name}`
      const content = read(path)
      expect(content).not.toMatch(
        /o-maplibre-shadcn|@geoql\/|\bom:|from ['"]\.\.\/|@\/components\/ui\//,
      )
      for (const [, component] of content.matchAll(/@\/registry\/new-york\/ui\/([\w-]+)/g)) {
        expect(published.registryDependencies).toContain(component)
      }
      // Explicit targets bypass the UI path configured in the consuming project's components.json.
      expect(published.files).toContainEqual({
        path,
        content,
        type: 'registry:ui',
      })
    }
  })
}
