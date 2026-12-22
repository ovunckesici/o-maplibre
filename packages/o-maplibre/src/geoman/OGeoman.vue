<script lang="ts" setup>
import type { Geoman, GmEvent, GmOptionsPartial } from '@geoman-io/maplibre-geoman-free'
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  shallowReadonly,
  shallowRef,
  toRaw,
  triggerRef,
  watch,
} from 'vue'
import { useMap } from '../useMap'
import { GeomanKey, MapLifecycleKey } from '../utils/symbols'
import type { GeomanContext, GeomanFeatures } from './useGeoman'

const props = defineProps<{ options?: GmOptionsPartial }>()
const features = defineModel<GeomanFeatures | null>()
const emit = defineEmits<{
  ready: [instance: Geoman]
  error: [error: Error]
  event: [event: GmEvent]
}>()

const map = useMap()
const { closed, cleanups } = inject(
  MapLifecycleKey,
  () => ({
    closed: shallowRef(false),
    cleanups: new Set<Promise<void>>(),
  }),
  true,
)
const geoman = shallowRef<Geoman | null>(null)
const styleRevision = shallowRef(0)
const waiters = new Set<(value: Geoman | null) => void>()
let stopped = false
let pending = Promise.resolve()

function whenReady(): Promise<Geoman | null> {
  if (stopped || geoman.value || typeof window === 'undefined') return Promise.resolve(geoman.value)
  return new Promise((resolve) => waiters.add(resolve))
}

function settle(instance: Geoman | null) {
  stopped = !instance
  geoman.value = instance
  for (const resolve of waiters) resolve(instance)
  waiters.clear()
}

function report(error: unknown) {
  emit('error', error instanceof Error ? error : new Error(String(error)))
}

function run(action: (gm: Geoman) => Promise<void>) {
  const gm = geoman.value
  if (!gm) return Promise.resolve()
  pending = pending
    .then(async () => {
      if (geoman.value !== gm || gm.destroyed) return
      await action(gm)
      if (geoman.value === gm) triggerRef(geoman)
    })
    .catch(report)
  return pending
}

const context: GeomanContext = {
  geoman: shallowReadonly(geoman),
  isReady: computed(() => geoman.value !== null),
  features,
  whenReady,
  run,
}
provide(GeomanKey, context)
defineExpose(context)

let lastExport: GeomanFeatures | undefined
async function replaceFeatures(gm: Geoman, value: GeomanFeatures | null | undefined) {
  // GeoJSON can contain nested Vue proxies. Detach them before Geoman adds metadata.
  const data: GeomanFeatures | null | undefined = value && JSON.parse(JSON.stringify(value))
  await gm.features.deleteAll()
  if (data?.features.length) {
    const { stats } = await gm.features.importGeoJson(data)
    if (stats.failed) throw new Error(`Geoman could not import ${stats.failed} feature(s)`)
  }
}

watch(features, (value) => {
  const fromGeoman = lastExport && toRaw(value) === lastExport
  lastExport = undefined
  if (!fromGeoman) void run((gm) => replaceFeatures(gm, value))
})

watch(
  [map, styleRevision, closed],
  async ([instance], _, onCleanup) => {
    if (closed.value) return settle(null)
    if (!instance) return
    stopped = false
    let disposed = false
    let destroyPlugin: ((removeSources: boolean) => Promise<void>) | undefined
    let removeStyleListener: (() => void) | undefined

    const onRemove = () => dispose(false)
    const dispose = (removeSources: boolean) => {
      if (disposed) return
      disposed = true
      instance.off('remove', onRemove)
      removeStyleListener?.()
      settle(null)
      if (!destroyPlugin) return
      const teardown = destroyPlugin(removeSources).catch(report)
      cleanups.add(teardown)
      void teardown.then(() => cleanups.delete(teardown))
    }

    instance.on('remove', onRemove)
    onCleanup(() => dispose(true))

    try {
      const { Geoman, SOURCES } = await import('@geoman-io/maplibre-geoman-free')
      if (cleanups.size) await Promise.allSettled(cleanups)
      if (disposed) return
      if (instance._removed) return dispose(false)
      if ('gm' in instance && instance.gm) throw new Error('This map already has a Geoman instance')

      const options = toRaw(props.options)
      const gm = new Geoman(instance, {
        ...options,
        settings: { ...options?.settings, useControlsUi: false, controlsUiEnabledByDefault: false },
      })
      destroyPlugin = async (removeSources) => {
        gm.setGlobalEventsListener()
        await pending
        try {
          if (!gm.destroyed) {
            await gm.destroy({ removeSources: removeSources && !instance._removed })
          }
        } finally {
          // Headless Geoman skips the toolbar's listener cleanup.
          gm.events.bus.detachAllEvents()
          // Geoman 0.10 keeps retrying throttled updates until a source loads.
          // Drop the dead adapter references so a timer cannot poll a removed map.
          for (const id of Object.values(SOURCES)) gm.features.sources[id] = null
        }
      }
      const loaded = await gm.waitForGeomanLoaded()
      if (disposed) return
      if (!loaded || gm.destroyed) throw new Error('Geoman did not finish loading')

      // A replacement style can drop Geoman's sources. Recreate the plugin
      // against the new style and reapply the current model.
      const onStyleData = () => {
        if (disposed || instance._removed || instance.getSource(SOURCES.main)) return
        dispose(false)
        styleRevision.value++
      }
      instance.on('styledata', onStyleData)
      removeStyleListener = () => instance.off('styledata', onStyleData)

      let initial: typeof features.value
      while (features.value !== initial) {
        initial = features.value
        const importing = replaceFeatures(gm, initial)
        // Teardown waits for the write but must also run when that write fails.
        pending = importing.catch(() => undefined)
        await importing
        if (disposed) return
      }

      gm.setGlobalEventsListener((event) => {
        if (disposed || 'level' in event) return
        if ('enabled' in event) triggerRef(geoman)
        if (
          event.action === 'feature_created' ||
          event.action === 'feature_updated' ||
          event.action === 'feature_removed'
        ) {
          lastExport = gm.features.exportGeoJson()
          features.value = lastExport
        }
        emit('event', event)
      })
      settle(gm)
      emit('ready', gm)
    } catch (error) {
      if (disposed) return
      dispose(true)
      report(error)
    }
  },
  { immediate: true },
)

onScopeDispose(() => settle(null))
</script>

<template>
  <slot />
</template>
