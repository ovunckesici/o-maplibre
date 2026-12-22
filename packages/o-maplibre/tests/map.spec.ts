// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl'
import { beforeEach, expect, it, vi } from 'vite-plus/test'
import { defineComponent, h, inject, onScopeDispose } from 'vue'
import OMap, { injectStrict, MapKey, MapLifecycleKey, OGeoman, useGeoman, useMap } from '../src'

const map = vi.hoisted(() => ({
  on: vi.fn().mockReturnThis(),
  off: vi.fn().mockReturnThis(),
  getCenter: () => ({ lng: 29, lat: 41 }),
  getZoom: () => 8,
  setCenter: vi.fn(),
  setZoom: vi.fn(),
  setStyle: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('maplibre-gl', () => ({
  getWorkerUrl: () => '',
  setWorkerUrl: vi.fn(),
  Map: vi.fn(function () {
    return map
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('updates the existing map and releases its listeners on unmount', async () => {
  const wrapper = mount(OMap, {
    props: { options: { style: '/light.json', center: [29, 41], zoom: 8 } },
  })
  await vi.dynamicImportSettled()

  expect(setWorkerUrl).toHaveBeenCalledWith(expect.stringMatching(/\S/))
  expect(MapLibreMap).toHaveBeenCalledAfter(vi.mocked(setWorkerUrl))
  expect(MapLibreMap).toHaveBeenCalledWith(
    expect.objectContaining({
      container: expect.any(HTMLDivElement),
      style: '/light.json',
      center: [29, 41],
      zoom: 8,
    }),
  )
  await wrapper.setProps({ options: { style: '/dark.json', center: [31, 42], zoom: 10 } })
  expect(MapLibreMap).toHaveBeenCalledTimes(1)
  expect(map.setCenter).toHaveBeenCalledWith([31, 42])
  expect(map.setZoom).toHaveBeenCalledWith(10)
  expect(map.setStyle).toHaveBeenCalledWith('/dark.json')

  wrapper.unmount()
  for (const [type, handler] of map.on.mock.calls) {
    expect(map.off).toHaveBeenCalledWith(type, handler)
  }
  expect(map.remove).toHaveBeenCalledTimes(1)
})

it('uses the supplied container, provides the map and forwards native events unchanged', async () => {
  const container = document.createElement('div')
  let provided: ReturnType<typeof useMap> | undefined
  const Child = defineComponent(() => {
    provided = inject(MapKey)
    expect(useMap()).toBe(provided)
    return () => null
  })
  const wrapper = mount(OMap, {
    props: { options: { container, style: '/light.json' } },
    slots: { default: () => h(Child) },
  })
  await vi.dynamicImportSettled()
  expect(vi.mocked(MapLibreMap).mock.calls[0]?.[0].container).toBe(container)
  expect(provided?.value).toBe(map)

  for (const type of ['load', 'moveend']) {
    const event = { type, target: map }
    map.on.mock.calls.find(([name]) => name === type)?.[1](event)
    expect(wrapper.emitted(type)?.[0]?.[0]).toBe(event)
  }
  expect(wrapper.emitted('loaded')?.[0]?.[0]).toBe(map)
  wrapper.unmount()
  expect(provided?.value).toBeNull()
})

it('skips initialization if unmounted while MapLibre is loading', async () => {
  const wrapper = mount(OMap, { props: { options: { style: '/light.json' } } })
  wrapper.unmount()
  await vi.dynamicImportSettled()
  expect(MapLibreMap).not.toHaveBeenCalled()
})

it('keeps the map alive until a child plugin finishes its asynchronous teardown', async () => {
  let finish!: () => void
  const teardown = new Promise<void>((resolve) => {
    finish = resolve
  })
  const Plugin = defineComponent(() => {
    const { cleanups } = injectStrict(MapLifecycleKey)
    onScopeDispose(() => cleanups.add(teardown))
    return () => null
  })
  const wrapper = mount(OMap, { slots: { default: () => h(Plugin) } })
  await vi.dynamicImportSettled()
  wrapper.unmount()
  expect(map.remove).not.toHaveBeenCalled()
  finish()
  await flushPromises()
  expect(map.remove).toHaveBeenCalledOnce()
})

it('settles Geoman waiters even if the map constructor fails before a map exists', async () => {
  vi.mocked(MapLibreMap).mockImplementationOnce(function () {
    throw new Error('WebGL unavailable')
  })
  let context!: ReturnType<typeof useGeoman>
  const Child = defineComponent(() => {
    context = useGeoman()
    return () => null
  })
  const wrapper = mount(OMap, { slots: { default: () => h(OGeoman, null, () => h(Child)) } })
  const pending = context.whenReady()
  await vi.dynamicImportSettled()
  expect(wrapper.emitted('error')).toHaveLength(1)
  await expect(pending).resolves.toBeNull()
  await expect(context.whenReady()).resolves.toBeNull()
  wrapper.unmount()
})
