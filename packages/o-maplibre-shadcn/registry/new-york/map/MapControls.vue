<script lang="ts" setup>
import type {
  ControlPosition,
  GeolocateErrorEvent,
  GeolocatePositionEvent,
  IControl,
} from 'maplibre-gl'
import { useMap } from 'o-maplibre'
import { ref, shallowRef, watch } from 'vue'
import { Button } from '@/registry/new-york/ui/button'

export interface MapControlsProps {
  position?: ControlPosition
  showNavigation?: boolean
  showScale?: boolean
  showGeolocate?: boolean
  showFullscreen?: boolean
}

const props = withDefaults(defineProps<MapControlsProps>(), {
  position: 'bottom-right',
  showNavigation: true,
})
const emit = defineEmits<{
  geolocate: [event: GeolocatePositionEvent]
  geolocateError: [error: GeolocateErrorEvent]
}>()

const map = useMap()
const navigation = shallowRef<HTMLElement>()
const bearing = ref(0)
const canZoomIn = ref(false)
const canZoomOut = ref(false)

// Use MapLibre's control positions so additional controls and attribution stack together.
watch(
  [map, () => props.position, () => props.showNavigation],
  ([instance, position, visible], _, onCleanup) => {
    if (!instance || !visible) return
    const host = document.createElement('div')
    host.className = 'maplibregl-ctrl'
    const control: IControl = { onAdd: () => host, onRemove: () => host.remove() }
    instance.addControl(control, position)
    navigation.value = host

    const syncCamera = () => {
      const zoom = instance.getZoom()
      bearing.value = instance.getBearing()
      canZoomIn.value = zoom < instance.getMaxZoom()
      canZoomOut.value = zoom > instance.getMinZoom()
    }
    syncCamera()
    instance.on('move', syncCamera)
    onCleanup(() => {
      instance.off('move', syncCamera)
      if (!instance._removed && instance.hasControl(control)) instance.removeControl(control)
      navigation.value = undefined
    })
  },
  { immediate: true },
)

watch(
  [
    map,
    () => props.position,
    () => props.showScale,
    () => props.showGeolocate,
    () => props.showFullscreen,
  ],
  async ([instance, position, scale, geolocate, fullscreen], _, onCleanup) => {
    if (!instance || !(scale || geolocate || fullscreen)) return
    let disposed = false
    onCleanup(() => {
      disposed = true
    })
    const { ScaleControl, GeolocateControl, FullscreenControl } = await import('maplibre-gl')
    if (disposed || instance._removed) return
    const controls: IControl[] = []
    if (scale) controls.push(new ScaleControl())
    if (geolocate) {
      const locator = new GeolocateControl({})
      const success = locator.on('geolocate', (event) => emit('geolocate', event))
      const error = locator.on('error', (event) => emit('geolocateError', event))
      onCleanup(() => {
        success.unsubscribe()
        error.unsubscribe()
      })
      controls.push(locator)
    }
    if (fullscreen) controls.push(new FullscreenControl())
    onCleanup(() => {
      if (instance._removed) return
      for (const control of controls) {
        if (instance.hasControl(control)) instance.removeControl(control)
      }
    })
    for (const control of controls) instance.addControl(control, position)
  },
  { immediate: true },
)
</script>

<template>
  <Teleport v-if="navigation" :to="navigation">
    <div
      aria-label="Map controls"
      class="flex flex-col gap-px overflow-hidden rounded-[10px] border border-solid border-border bg-border shadow-md"
      role="group"
    >
      <Button
        :disabled="!map || !canZoomIn"
        aria-label="Zoom in"
        class="rounded-none bg-background"
        size="icon"
        title="Zoom in"
        type="button"
        variant="ghost"
        @click="map?.zoomIn()"
      >
        <svg aria-hidden="true" height="18" viewBox="0 0 18 18" width="18">
          <path d="M3 9h12M9 3v12" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
      </Button>
      <Button
        :disabled="!map || !canZoomOut"
        aria-label="Zoom out"
        class="rounded-none bg-background"
        size="icon"
        title="Zoom out"
        type="button"
        variant="ghost"
        @click="map?.zoomOut()"
      >
        <svg aria-hidden="true" height="18" viewBox="0 0 18 18" width="18">
          <path d="M3 9h12" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
      </Button>
      <Button
        :disabled="!map"
        aria-label="Reset bearing to north"
        class="rounded-none bg-background"
        size="icon"
        title="Reset bearing to north"
        type="button"
        variant="ghost"
        @click="map?.resetNorth()"
      >
        <svg
          :style="{ transform: `rotate(${-bearing}deg)` }"
          aria-hidden="true"
          height="20"
          viewBox="0 0 20 20"
          width="20"
        >
          <path d="M10 1 14 10H6Z" fill="#dc4040" />
          <path d="M10 19 14 10H6Z" fill="currentColor" />
        </svg>
      </Button>
    </div>
  </Teleport>
</template>
