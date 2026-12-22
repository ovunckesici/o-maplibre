import type { Map as MapLibreMap } from 'maplibre-gl'
import { createApp, type InjectionKey } from 'vue'
import { expect, it, vi } from 'vite-plus/test'
import {
  injectStrict,
  isProjectionExpression,
  projectionForZoom,
  removeLayerAndSource,
  setLayoutProperties,
  setPaintProperties,
} from '../src'

it('keeps falsy injections and fallbacks, but reports a missing provider', () => {
  const key: InjectionKey<boolean> = Symbol('visible')
  const app = createApp({})
  app.runWithContext(() => {
    expect(() => injectStrict(key)).toThrow('visible')
    expect(injectStrict(key, false)).toBe(false)
    app.provide(key, false)
    expect(injectStrict(key, true)).toBe(false)
  })
})

it('removes a shared source only after removing its last layer', () => {
  const layers = new Set(['fill', 'outline'])
  const removeSource = vi.fn()
  const map = {
    getLayer: (id: string) => layers.has(id),
    removeLayer: (id: string) => layers.delete(id),
    getStyle: () => ({ layers: Array.from(layers, (id) => ({ id, source: 'areas' })) }),
    getSource: () => ({}),
    removeSource,
  } as unknown as MapLibreMap

  removeLayerAndSource(map, 'fill', 'areas')
  expect(removeSource).not.toHaveBeenCalled()
  removeLayerAndSource(map, 'outline', 'areas')
  expect(removeSource).toHaveBeenCalledExactlyOnceWith('areas')
})

it('keeps a terrain source and skips cleanup after the map has been removed', () => {
  const removeSource = vi.fn()
  const getLayer = vi.fn()
  const map = {
    getLayer,
    getStyle: () => ({ layers: [] }),
    getSource: () => ({}),
    getTerrain: () => ({ source: 'elevation' }),
    removeSource,
  } as unknown as MapLibreMap

  removeLayerAndSource(map, 'hillshade', 'elevation')
  expect(removeSource).not.toHaveBeenCalled()
  map._removed = true
  removeLayerAndSource(map, 'hillshade', 'elevation')
  expect(getLayer).toHaveBeenCalledOnce()
})

it('applies only the requested layer properties, including zero values', () => {
  const setPaintProperty = vi.fn()
  const setLayoutProperty = vi.fn()
  const map = { setPaintProperty, setLayoutProperty } as unknown as MapLibreMap
  setPaintProperties(
    map,
    'roads',
    { 'line-color': 'blue', 'line-opacity': 0 },
    (name) => name !== 'line-color',
  )
  setLayoutProperties(map, 'roads', { visibility: 'none' })
  expect(setPaintProperty).toHaveBeenCalledExactlyOnceWith('roads', 'line-opacity', 0)
  expect(setLayoutProperty).toHaveBeenCalledExactlyOnceWith('roads', 'visibility', 'none')
})

it('keeps the current projection between the two zoom thresholds', () => {
  expect(projectionForZoom(8, 8, 'globe')).toBe('mercator')
  expect(projectionForZoom(7.8, 8, 'mercator')).toBe('mercator')
  expect(projectionForZoom(7.8, 8, 'globe')).toBe('globe')
  expect(projectionForZoom(7.6, 8, 'mercator')).toBe('globe')
  expect(isProjectionExpression({ type: 'globe' })).toBe(false)
  expect(
    isProjectionExpression({
      type: ['interpolate', ['linear'], ['zoom'], 8, 'vertical-perspective', 9, 'mercator'],
    }),
  ).toBe(true)
})
