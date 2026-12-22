import { mount } from '@vue/test-utils'
import { type IControl, type Map as MapInstance, setWorkerUrl } from 'maplibre-gl'
import { OMap } from 'o-maplibre'
import { expect, it, vi } from 'vite-plus/test'
import { h, nextTick } from 'vue'
import { OMapControls } from '../src'

let container: HTMLElement
const map = {
  addControl: vi.fn((control: IControl) =>
    container.append(control.onAdd(map as unknown as MapInstance)),
  ),
  hasControl: () => true,
  removeControl: vi.fn((control: IControl) => control.onRemove(map as unknown as MapInstance)),
  on: vi.fn(),
  off: vi.fn(),
  getZoom: vi.fn(() => 10),
  getMaxZoom: () => 20,
  getMinZoom: () => 1,
  getBearing: () => 25,
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  resetNorth: vi.fn(),
  remove: vi.fn(),
}

vi.mock('maplibre-gl', () => ({
  getWorkerUrl: () => '/custom-worker.mjs',
  setWorkerUrl: vi.fn(),
  Map: function (options: { container: HTMLElement }) {
    container = options.container
    return map
  },
}))

it('controls the parent map, respects zoom limits and releases the move listener', async () => {
  const wrapper = mount(OMap, {
    props: { options: { style: '/style.json' } },
    slots: { default: () => h(OMapControls) },
  })
  await vi.dynamicImportSettled()
  expect(setWorkerUrl).not.toHaveBeenCalled()
  const zoomIn = wrapper.get('button[aria-label="Zoom in"]')
  await zoomIn.trigger('click')
  await wrapper.get('button[aria-label="Zoom out"]').trigger('click')
  await wrapper.get('button[aria-label="Reset bearing to north"]').trigger('click')
  expect(map.addControl).toHaveBeenCalledWith(expect.any(Object), 'bottom-right')
  expect(map.zoomIn).toHaveBeenCalledOnce()
  expect(map.zoomOut).toHaveBeenCalledOnce()
  expect(map.resetNorth).toHaveBeenCalledOnce()

  const moves = map.on.mock.calls.filter(([name]) => name === 'move')
  map.getZoom.mockReturnValue(20)
  for (const [, move] of moves) move({ type: 'move', target: map })
  await nextTick()
  expect(zoomIn.attributes('disabled')).toBeDefined()

  wrapper.unmount()
  expect(map.removeControl).toHaveBeenCalledOnce()
  for (const [, move] of moves) expect(map.off).toHaveBeenCalledWith('move', move)
})
