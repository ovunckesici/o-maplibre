import type { Map as MapLibreMap } from 'maplibre-gl'
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test'
import { isStyleReady, waitForStyleReady } from '../src'

function createMap(parsed = false) {
  const style = { _loaded: parsed }
  const listeners = new Map<string, () => void>()
  const map = {
    style,
    isStyleLoaded: () => false,
    on(name: string, handler: () => void) {
      listeners.set(name, handler)
    },
    off(name: string, handler: () => void) {
      if (listeners.get(name) === handler) listeners.delete(name)
    },
  } as unknown as MapLibreMap
  return { map, style, listeners }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('accepts a parsed style immediately even while tiles are loading', async () => {
  const { map, listeners } = createMap(true)
  expect(isStyleReady(map)).toBe(true)
  await expect(waitForStyleReady(map)).resolves.toBe(true)
  expect(listeners.size).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

it('handles absent maps and falls back to the public check when style is missing', () => {
  expect(isStyleReady(null)).toBe(false)
  expect(isStyleReady(undefined)).toBe(false)
  const map = { isStyleLoaded: () => true } as unknown as MapLibreMap
  expect(isStyleReady(map)).toBe(true)
})

it.each([
  { trigger: 'style.load', ready: true },
  { trigger: 'poll', ready: true },
  { trigger: 'remove', ready: false },
  { trigger: 'timeout', ready: false },
])('releases listeners and timers after $trigger', async ({ trigger, ready }) => {
  const { map, style, listeners } = createMap()
  const pending = waitForStyleReady(map, 500)
  expect(listeners.has('style.load')).toBe(true)
  expect(listeners.has('remove')).toBe(true)

  style._loaded = ready
  if (trigger === 'poll') vi.advanceTimersByTime(100)
  else if (trigger === 'timeout') vi.advanceTimersByTime(500)
  else listeners.get(trigger)?.()

  await expect(pending).resolves.toBe(ready)
  expect(listeners.size).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})
