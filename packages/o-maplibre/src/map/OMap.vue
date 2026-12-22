<script lang="ts" setup>
import type { Map as MapLibreMap, MapEventType, MapOptions } from 'maplibre-gl'
import { onMounted, onUnmounted, provide, shallowRef, toRaw, watch } from 'vue'
import { mapEvents } from '../constants/events'
import { installMaplibreWorkerUrl } from '../utils/maplibre-worker'
import { MapKey, MapLifecycleKey } from '../utils/symbols'

/** OMap supplies its own element when no container is specified. */
export type OMapOptions = Omit<MapOptions, 'container'> & { container?: MapOptions['container'] }

const props = defineProps<{ options?: OMapOptions }>()
const emit = defineEmits(['loaded', ...mapEvents])

const containerEl = shallowRef<HTMLDivElement>()
const map = shallowRef<MapLibreMap | null>(null)
const closed = shallowRef(false)
const pendingCleanups = new Set<Promise<void>>()
provide(MapKey, map)
provide(MapLifecycleKey, { closed, cleanups: pendingCleanups })

const unlisten: Array<() => void> = []

onMounted(async () => {
  try {
    await installMaplibreWorkerUrl()
    const { Map } = await import('maplibre-gl')
    if (!containerEl.value) return

    const options = toRaw(props.options)
    const instance = new Map({ ...options, container: options?.container ?? containerEl.value })
    map.value = instance

    for (const name of mapEvents) {
      const listener = (event: MapEventType[typeof name]) => {
        emit(name, event)
        if (name === 'load') emit('loaded', instance)
        if (name === 'remove') {
          closed.value = true
          map.value = null
        }
      }
      instance.on(name, listener)
      unlisten.push(() => instance.off(name, listener))
    }
  } catch (error) {
    if (containerEl.value) {
      closed.value = true
      emit('error', {
        type: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      })
    }
  }
})

watch(
  () => props.options?.style,
  (style) => {
    if (style !== undefined) map.value?.setStyle(toRaw(style))
  },
)
watch(
  () => props.options?.center,
  (center) => {
    if (!map.value || !center) return
    const [lng, lat] = Array.isArray(center)
      ? center
      : ['lng' in center ? center.lng : center.lon, center.lat]
    const current = map.value.getCenter()
    if (current.lng !== lng || current.lat !== lat) map.value.setCenter(center)
  },
  { deep: true },
)
watch(
  () => props.options?.zoom,
  (zoom) => {
    if (map.value && zoom !== undefined && map.value.getZoom() !== zoom) map.value.setZoom(zoom)
  },
)

onUnmounted(async () => {
  const instance = map.value
  closed.value = true
  map.value = null
  // Vue does not await child unmount hooks. Plugins can still need the live style here.
  if (pendingCleanups.size) await Promise.allSettled(pendingCleanups)
  if (instance && !instance._removed) instance.remove()
  for (const off of unlisten) off()
})
</script>

<template>
  <div style="position: relative; width: 100%; height: 100%">
    <div
      :id="typeof options?.container === 'string' ? options.container : undefined"
      ref="containerEl"
      style="width: 100%; height: 100%"
    ></div>
    <slot />
  </div>
</template>
