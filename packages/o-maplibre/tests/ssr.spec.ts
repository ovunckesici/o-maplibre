import { expect, it, vi } from 'vite-plus/test'
import { h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import OMap, { OGeoman, OMap as NamedOMap } from '../src'

vi.mock('maplibre-gl', () => {
  throw new Error('MapLibre must only be loaded in the browser')
})

vi.mock('@geoman-io/maplibre-geoman-free', () => {
  throw new Error('Geoman must only be loaded in the browser')
})

it('renders the map and its slot on the server without loading MapLibre or Geoman', async () => {
  expect(OMap).toBe(NamedOMap)
  const html = await renderToString(
    h(OMap, { options: { container: 'map', style: '/light.json' } }, () =>
      h(OGeoman, null, () => h('span', 'Draw')),
    ),
  )
  expect(html).toContain('id="map"')
  expect(html).toContain('<span>Draw</span>')
})
