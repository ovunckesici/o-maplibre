<script lang="ts" setup>
import type { LngLatLike, Popup, PopupOptions } from 'maplibre-gl'
import { useMap } from 'o-maplibre'
import { computed, shallowRef, watch } from 'vue'

export interface MapPopupProps {
  coordinates: LngLatLike
  closeButton?: boolean
  closeOnClick?: boolean
  closeOnMove?: boolean
  anchor?: PopupOptions['anchor']
  offset?: number | [number, number]
  maxWidth?: string
  className?: string
}

const props = withDefaults(defineProps<MapPopupProps>(), {
  closeButton: true,
  closeOnClick: true,
  closeOnMove: false,
  anchor: 'bottom',
  maxWidth: '240px',
  className: '',
})
const emit = defineEmits<{ open: []; close: [] }>()
const map = useMap()
const popup = shallowRef<Popup>()
const content = shallowRef<HTMLElement>()
const options = computed<PopupOptions>(() => ({
  anchor: props.anchor,
  closeButton: props.closeButton,
  closeOnClick: props.closeOnClick,
  closeOnMove: props.closeOnMove,
  className: ('om-map-popup ' + props.className).trim(),
}))

watch(
  [map, options],
  async ([instance, config], _, onCleanup) => {
    if (!instance) return
    let disposed = false
    onCleanup(() => {
      disposed = true
    })
    const { Popup } = await import('maplibre-gl')
    if (disposed || instance._removed) return
    const element = document.createElement('div')
    const current = new Popup({ ...config, offset: props.offset, maxWidth: props.maxWidth })
    const open = current.on('open', () => emit('open'))
    const close = current.on('close', () => emit('close'))
    content.value = element
    popup.value = current
    current.setLngLat(props.coordinates).setDOMContent(element).addTo(instance)
    onCleanup(() => {
      open.unsubscribe()
      close.unsubscribe()
      current.remove()
      popup.value = undefined
      content.value = undefined
    })
  },
  { immediate: true },
)

watch(
  () => props.coordinates,
  (value) => popup.value?.setLngLat(value),
  { deep: true },
)
watch(
  () => props.maxWidth,
  (value) => popup.value?.setMaxWidth(value),
)
watch(
  () => props.offset,
  (value) => popup.value?.setOffset(value),
  { deep: true },
)
</script>

<template>
  <Teleport v-if="content" :to="content"><slot /></Teleport>
</template>

<style>
.om-map-popup .maplibregl-popup-content {
  padding: 0.875rem 1.25rem 0.875rem 1rem;
  border: 1px solid var(--border, #e4e4e7);
  border-radius: var(--radius, 0.625rem);
  background: var(--popover, #fff);
  color: var(--popover-foreground, #18181b);
  box-shadow: 0 4px 12px rgb(0 0 0 / 12%);
}
.om-map-popup .maplibregl-popup-close-button {
  color: inherit;
}
.om-map-popup .maplibregl-popup-tip {
  border-color: transparent;
}
.om-map-popup[class*='maplibregl-popup-anchor-bottom'] .maplibregl-popup-tip {
  border-top-color: var(--popover, #fff);
}
.om-map-popup[class*='maplibregl-popup-anchor-top'] .maplibregl-popup-tip {
  border-bottom-color: var(--popover, #fff);
}
.om-map-popup.maplibregl-popup-anchor-left .maplibregl-popup-tip {
  border-right-color: var(--popover, #fff);
}
.om-map-popup.maplibregl-popup-anchor-right .maplibregl-popup-tip {
  border-left-color: var(--popover, #fff);
}
</style>
