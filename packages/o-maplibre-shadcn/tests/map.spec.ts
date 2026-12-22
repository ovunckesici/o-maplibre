import { mount } from '@vue/test-utils'
import { MapKey, OMap } from 'o-maplibre'
import { expect, it, vi } from 'vite-plus/test'
import { nextTick, shallowRef } from 'vue'
import { Map as RegistryMap, MapMarker, MapPopup } from '../registry/new-york/map'

const createOverlay = vi.hoisted(() => () => {
  const listeners = new Map<string, () => void>()
  return {
    listeners,
    on: (name: string, listener: () => void) => {
      listeners.set(name, listener)
      return { unsubscribe: () => listeners.delete(name) }
    },
    setLngLat: vi.fn().mockReturnThis(),
    setDraggable: vi.fn(),
    getLngLat: () => ({ lng: 30, lat: 42 }),
    addTo: vi.fn().mockReturnThis(),
    setDOMContent: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  }
})
const marker = createOverlay()
const popup = createOverlay()
vi.mock('maplibre-gl', () => ({
  Marker: vi.fn(function () {
    return marker
  }),
  Popup: vi.fn(function () {
    return popup
  }),
}))

it('maps theme, camera, overrides and the load event to the core map', async () => {
  const wrapper = mount(RegistryMap, {
    props: {
      theme: 'dark',
      styles: { light: 'light.json', dark: 'dark.json' },
      center: [29, 41],
      zoom: 12,
    },
    global: { stubs: { OMap: true } },
  })
  const core = wrapper.getComponent(OMap)
  expect(core.props('options')).toMatchObject({ style: 'dark.json', center: [29, 41], zoom: 12 })
  await wrapper.setProps({ theme: 'light' })
  expect(core.props('options')?.style).toBe('light.json')
  await wrapper.setProps({ options: { zoom: 15, style: 'custom.json' } })
  expect(core.props('options')).toMatchObject({ style: 'custom.json', zoom: 15 })
  const instance = {}
  core.vm.$emit('loaded', instance)
  expect(wrapper.emitted('load')?.[0]?.[0]).toBe(instance)
  wrapper.unmount()
})

it('keeps marker and popup slots reactive and releases both when the map disappears', async () => {
  const instance = {}
  const map = shallowRef<object | null>(instance)
  const global = { provide: { [MapKey]: map } }
  const { Marker } = await import('maplibre-gl')
  const pin = mount(MapMarker, {
    global,
    props: { coordinates: [29, 41] },
    slots: { default: 'Pin' },
  })
  const bubble = mount(MapPopup, {
    global,
    props: { coordinates: [29, 41] },
    slots: { default: 'Popup' },
  })
  await vi.dynamicImportSettled()
  expect(vi.mocked(Marker).mock.calls[0]?.[0]?.element?.textContent).toBe('Pin')
  expect(popup.setDOMContent.mock.calls[0]?.[0].textContent).toBe('Popup')
  expect(marker.addTo).toHaveBeenCalledWith(instance)
  expect(popup.addTo).toHaveBeenCalledWith(instance)

  await pin.setProps({ coordinates: [30, 42], draggable: true })
  await bubble.setProps({ coordinates: [30, 42] })
  expect(marker.setLngLat).toHaveBeenLastCalledWith([30, 42])
  expect(marker.setDraggable).toHaveBeenCalledWith(true)
  expect(popup.setLngLat).toHaveBeenLastCalledWith([30, 42])
  marker.listeners.get('dragend')?.()
  popup.listeners.get('close')?.()
  expect(pin.emitted('dragend')).toEqual([[{ lngLat: { lng: 30, lat: 42 } }]])
  expect(bubble.emitted('close')).toHaveLength(1)
  map.value = null
  await nextTick()
  pin.unmount()
  bubble.unmount()
  for (const overlay of [marker, popup]) {
    expect(overlay.remove).toHaveBeenCalledOnce()
    expect(overlay.listeners.size).toBe(0)
  }
})
