import { flushPromises, mount } from '@vue/test-utils'
import { type Geoman, type GeomanContext, GeomanKey } from 'o-maplibre'
import { expect, it, vi } from 'vite-plus/test'
import { computed, nextTick, shallowRef, triggerRef } from 'vue'
import { OGeomanButton, OGeomanToolbar } from '../src'

function geomanProvider() {
  let active = ''
  const gm = {
    options: { isModeAvailable: (_group: string, mode: string) => mode !== 'delete' },
    isModeEnabled: (group: string, mode: string) => active === `${group}:${mode}`,
    enableMode: vi.fn(async (group: string, mode: string) => {
      active = `${group}:${mode}`
    }),
    disableMode: vi.fn(async () => {
      active = ''
    }),
  }
  const geoman = shallowRef<Geoman | null>(null)
  const context: GeomanContext = {
    geoman,
    isReady: computed(() => !!geoman.value),
    features: shallowRef(null),
    whenReady: async () => geoman.value,
    async run(action) {
      if (!geoman.value) return
      await action(geoman.value)
      triggerRef(geoman)
    },
  }
  const ready = () => {
    geoman.value = gm as unknown as Geoman
  }
  return { gm, geoman, ready, global: { provide: { [GeomanKey]: context } } }
}

it('binds a standalone button to the current draw or edit tool and supports custom content', async () => {
  const { global, gm, ready } = geomanProvider()
  ready()
  const wrapper = mount(OGeomanButton, {
    global,
    props: { tool: 'polygon', label: 'Alan çiz' },
    slots: { default: '<span>Alan</span>' },
  })
  const button = () => wrapper.get('button')
  expect(button().attributes('type')).toBe('button')
  expect(button().attributes('aria-label')).toBe('Alan çiz')
  expect(button().text()).toContain('Alan')
  await button().trigger('click')
  await flushPromises()
  expect(gm.enableMode).toHaveBeenCalledWith('draw', 'polygon')
  expect(button().attributes('aria-pressed')).toBe('true')

  await wrapper.setProps({ tool: 'drag', label: 'Taşı' })
  expect(button().attributes('aria-pressed')).toBe('false')
  await button().trigger('click')
  await flushPromises()
  expect(gm.enableMode).toHaveBeenCalledWith('edit', 'drag')
  await button().trigger('click')
  await flushPromises()
  expect(gm.disableMode).toHaveBeenCalledWith('edit', 'drag')
  expect(button().attributes('aria-pressed')).toBe('false')
  await wrapper.setProps({ disabled: true })
  expect(button().attributes('disabled')).toBeDefined()
  wrapper.unmount()
})

it('preserves toolbar order and follows availability, external mode changes and teardown', async () => {
  const { global, gm, geoman, ready } = geomanProvider()
  const wrapper = mount(OGeomanToolbar, {
    global,
    props: {
      tools: ['line', 'polygon', 'drag', 'delete'],
      labels: { line: 'Hat çiz', polygon: 'Alan çiz', drag: 'Taşı', delete: 'Sil' },
    },
  })
  const buttons = () => wrapper.findAll('button[aria-pressed]')
  const disabled = () => buttons().map((button) => button.attributes('disabled') !== undefined)
  expect(wrapper.attributes('aria-label')).toBeTruthy()
  expect(buttons().map((button) => button.attributes('aria-label'))).toEqual([
    'Hat çiz',
    'Alan çiz',
    'Taşı',
    'Sil',
  ])
  expect(disabled()).toEqual([true, true, true, true])
  ready()
  await nextTick()
  expect(disabled()).toEqual([false, false, false, true])
  await wrapper.get('button[aria-label="Hat çiz"]').trigger('click')
  await flushPromises()
  expect(gm.enableMode).toHaveBeenCalledWith('draw', 'line')
  await gm.enableMode('edit', 'drag')
  triggerRef(geoman)
  await nextTick()
  expect(buttons().map((button) => button.attributes('aria-pressed'))).toEqual([
    'false',
    'false',
    'true',
    'false',
  ])
  geoman.value = null
  await nextTick()
  expect(disabled()).toEqual([true, true, true, true])
  wrapper.unmount()
})
