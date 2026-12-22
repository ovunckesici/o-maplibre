// @vitest-environment jsdom
import type { GeoJsonImportFeatureCollection } from '@geoman-io/maplibre-geoman-free'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vite-plus/test'
import { defineComponent, h, shallowRef } from 'vue'
import { MapKey, OGeoman, useGeoman, useGeomanControl } from '../src'

const Geoman = vi.hoisted(() => vi.fn())
vi.mock('@geoman-io/maplibre-geoman-free', () => ({ Geoman, SOURCES: { main: 'gm_main' } }))

async function mountGeoman(modelValue?: GeoJsonImportFeatureCollection) {
  const map = { on: vi.fn(), off: vi.fn(), getSource: vi.fn() }
  let load!: () => void
  let fail!: (error: Error) => void
  const loading = new Promise<void>((resolve, reject) => {
    load = resolve
    fail = reject
  })
  let enabled = false
  const gm = {
    async waitForGeomanLoaded() {
      await loading
      return this
    },
    destroy: vi.fn().mockResolvedValue(undefined),
    setGlobalEventsListener: vi.fn(),
    events: { bus: { detachAllEvents: vi.fn() } },
    features: {
      sources: { gm_main: {} },
      deleteAll: vi.fn().mockResolvedValue(undefined),
      importGeoJson: vi.fn().mockResolvedValue({ stats: { failed: 0 } }),
      exportGeoJson: vi.fn((): GeoJsonImportFeatureCollection => ({
        type: 'FeatureCollection',
        features: [],
      })),
    },
    options: { isModeAvailable: () => true },
    isModeEnabled: () => enabled,
    enableMode: vi.fn(async () => {
      enabled = true
    }),
    disableMode: vi.fn(async () => {
      enabled = false
    }),
  }
  Geoman.mockReset().mockImplementation(function () {
    return gm
  })
  let context!: ReturnType<typeof useGeoman>
  let polygon!: ReturnType<typeof useGeomanControl>
  const Child = defineComponent(() => {
    context = useGeoman()
    polygon = useGeomanControl('draw', 'polygon')
    return () => null
  })
  const options = { settings: { snapDistance: 24, useControlsUi: true } }
  const wrapper = mount(OGeoman, {
    global: { provide: { [MapKey]: shallowRef(map) } },
    props: { options, modelValue },
    slots: { default: () => h(Child) },
  })
  await vi.dynamicImportSettled()
  return { wrapper, map, gm, context, polygon, load, fail }
}

it('shares one headless instance with descendants only after Geoman loads', async () => {
  const { wrapper, map, gm, context, load } = await mountGeoman()
  expect(Geoman).toHaveBeenCalledExactlyOnceWith(
    map,
    expect.objectContaining({
      settings: expect.objectContaining({ useControlsUi: false, snapDistance: 24 }),
    }),
  )
  const pending = context.whenReady()
  expect(context.isReady.value).toBe(false)
  expect(context.geoman.value).toBeNull()
  load()
  await expect(pending).resolves.toBe(gm)
  await expect(context.whenReady()).resolves.toBe(gm)
  expect(context.isReady.value).toBe(true)
  expect(context.geoman.value).toBe(gm)
  expect(wrapper.emitted('ready')?.[0]?.[0]).toBe(gm)

  wrapper.unmount()
  await flushPromises()
  expect(context.geoman.value).toBeNull()
  expect(gm.destroy).toHaveBeenCalledExactlyOnceWith({ removeSources: true })
})

it('keeps a headless draw control in sync with toggles, input bindings and external mode changes', async () => {
  const { wrapper, gm, context, polygon, load } = await mountGeoman()
  expect(polygon.disabled.value).toBe(true)
  await polygon.toggle()
  expect(gm.enableMode).not.toHaveBeenCalled()
  load()
  await context.whenReady()
  expect(polygon.disabled.value).toBe(false)
  expect(polygon.active.value).toBe(false)

  await polygon.toggle()
  expect(gm.enableMode).toHaveBeenCalledExactlyOnceWith('draw', 'polygon')
  expect(polygon.active.value).toBe(true)
  polygon.active.value = false
  await flushPromises()
  expect(gm.disableMode).toHaveBeenCalledExactlyOnceWith('draw', 'polygon')
  expect(polygon.active.value).toBe(false)

  await gm.enableMode()
  const listener = gm.setGlobalEventsListener.mock.calls.at(-1)?.[0]
  listener({
    name: 'gm:globaldrawmodetoggled',
    action: 'mode_start',
    shape: 'polygon',
    enabled: true,
  })
  expect(polygon.active.value).toBe(true)
  wrapper.unmount()
  expect(polygon.disabled.value).toBe(true)
})

it('cancels initialization without touching sources after external map removal', async () => {
  const { wrapper, map, gm, context, load } = await mountGeoman()
  const pending = context.whenReady()
  const remove = map.on.mock.calls.find(([name]) => name === 'remove')?.[1]
  remove()
  await expect(pending).resolves.toBeNull()
  load()
  await flushPromises()
  expect(map.off).toHaveBeenCalledWith('remove', remove)
  expect(context.geoman.value).toBeNull()
  expect(wrapper.emitted('ready')).toBeUndefined()
  wrapper.unmount()
  await flushPromises()
  expect(gm.destroy).toHaveBeenCalledExactlyOnceWith({ removeSources: false })
})

it('settles waiters on early unmount and ignores a late load', async () => {
  const { wrapper, gm, context, load } = await mountGeoman()
  const pending = context.whenReady()
  wrapper.unmount()
  await expect(pending).resolves.toBeNull()
  load()
  await flushPromises()
  expect(context.isReady.value).toBe(false)
  expect(wrapper.emitted('ready')).toBeUndefined()
  expect(gm.destroy).toHaveBeenCalledOnce()
})

it('reports initialization errors and releases the failed instance', async () => {
  const { wrapper, gm, context, fail } = await mountGeoman()
  const error = new Error('Geoman initialization failed')
  const pending = context.whenReady()
  fail(error)
  await expect(pending).resolves.toBeNull()
  await flushPromises()
  expect(wrapper.emitted('error')?.[0]?.[0]).toBe(error)
  expect(context.geoman.value).toBeNull()
  wrapper.unmount()
  await flushPromises()
  expect(gm.destroy).toHaveBeenCalledOnce()
})

it('imports the model and does not reimport its own drawing updates', async () => {
  const initial: GeoJsonImportFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', geometry: { type: 'Point', coordinates: [29, 41] }, properties: {} },
    ],
  }
  const { wrapper, gm, context, load } = await mountGeoman(initial)
  load()
  await context.whenReady()
  await flushPromises()
  expect(gm.features.importGeoJson.mock.calls[0]?.[0]).toEqual(initial)
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()

  const changed: GeoJsonImportFeatureCollection = {
    ...initial,
    features: [
      ...initial.features,
      { type: 'Feature', geometry: { type: 'Point', coordinates: [30, 42] }, properties: {} },
    ],
  }
  gm.features.exportGeoJson.mockReturnValue(changed)
  const listener = gm.setGlobalEventsListener.mock.calls.at(-1)?.[0]
  listener({ name: 'gm:create', action: 'feature_created' })
  await flushPromises()
  expect(wrapper.emitted('update:modelValue')).toEqual([[changed]])
  await wrapper.setProps({ modelValue: changed })
  await flushPromises()
  expect(gm.features.importGeoJson).toHaveBeenCalledOnce()

  await wrapper.setProps({ modelValue: null })
  await flushPromises()
  expect(gm.features.deleteAll).toHaveBeenCalledTimes(2)
  await wrapper.setProps({ modelValue: changed })
  await flushPromises()
  expect(gm.features.importGeoJson).toHaveBeenCalledTimes(2)
  expect(gm.features.importGeoJson).toHaveBeenLastCalledWith(changed)
  wrapper.unmount()
})

it('restores a drawing only when a style replacement has removed the Geoman source', async () => {
  const initial: GeoJsonImportFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', geometry: { type: 'Point', coordinates: [29, 41] }, properties: {} },
    ],
  }
  const { wrapper, map, gm, context, load } = await mountGeoman(initial)
  load()
  await context.whenReady()
  const onStyleData = map.on.mock.calls.find(([name]) => name === 'styledata')?.[1]
  map.getSource.mockReturnValueOnce({})
  onStyleData()
  expect(gm.destroy).not.toHaveBeenCalled()
  onStyleData()
  await vi.dynamicImportSettled()
  await flushPromises()
  expect(map.off).toHaveBeenCalledWith('styledata', onStyleData)
  expect(gm.destroy).toHaveBeenCalledExactlyOnceWith({ removeSources: false })
  expect(Geoman).toHaveBeenCalledTimes(2)
  expect(gm.features.importGeoJson).toHaveBeenCalledTimes(2)
  expect(gm.features.importGeoJson).toHaveBeenLastCalledWith(initial)
  expect(context.isReady.value).toBe(true)
  wrapper.unmount()
})

it('waits for an in-flight command and drops queued commands during teardown', async () => {
  const { wrapper, gm, context, load } = await mountGeoman()
  load()
  await context.whenReady()
  let finish!: () => void
  const running = context.run(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve
      }),
  )
  await flushPromises()
  const queued = vi.fn()
  void context.run(queued)
  wrapper.unmount()
  expect(gm.destroy).not.toHaveBeenCalled()
  await expect(context.whenReady()).resolves.toBeNull()
  finish()
  await running
  await flushPromises()
  expect(queued).not.toHaveBeenCalled()
  expect(gm.destroy).toHaveBeenCalledOnce()
  expect(gm.events.bus.detachAllEvents).toHaveBeenCalledOnce()
  expect(gm.features.sources.gm_main).toBeNull()
})
