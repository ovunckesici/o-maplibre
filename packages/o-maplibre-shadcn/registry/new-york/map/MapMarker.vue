<script lang="ts" setup>
import type { LngLatLike, Marker, MarkerOptions } from 'maplibre-gl'
import { useMap } from 'o-maplibre'
import { shallowRef, useSlots, watch } from 'vue'

export interface MapMarkerProps {
  coordinates: LngLatLike
  draggable?: boolean
  anchor?: MarkerOptions['anchor']
  offset?: [number, number]
  color?: string
  scale?: number
  class?: string
}

const props = withDefaults(defineProps<MapMarkerProps>(), {
  draggable: false,
  anchor: 'bottom',
  scale: 1,
})
type DragEvent = { lngLat: { lng: number; lat: number } }
const emit = defineEmits<{
  click: [event: MouseEvent]
  dragstart: [event: DragEvent]
  drag: [event: DragEvent]
  dragend: [event: DragEvent]
}>()

const map = useMap()
const slots = useSlots()
const marker = shallowRef<Marker>()
const content = shallowRef<HTMLElement>()

watch(
  [map, () => props.anchor, () => props.color, () => props.scale, () => props.class],
  async ([instance], _, onCleanup) => {
    if (!instance) return
    let disposed = false
    onCleanup(() => {
      disposed = true
    })
    const { Marker } = await import('maplibre-gl')
    if (disposed || instance._removed) return

    const element = slots.default ? document.createElement('div') : undefined
    const current = new Marker({
      element,
      anchor: props.anchor,
      color: props.color,
      offset: props.offset,
      scale: props.scale,
      className: props.class,
      draggable: props.draggable,
    })
    current.setLngLat(props.coordinates).addTo(instance)
    const subscriptions = [
      current.on('click', (event) => emit('click', event.originalEvent)),
      current.on('dragstart', () => emit('dragstart', { lngLat: current.getLngLat() })),
      current.on('drag', () => emit('drag', { lngLat: current.getLngLat() })),
      current.on('dragend', () => emit('dragend', { lngLat: current.getLngLat() })),
    ]
    content.value = element
    marker.value = current
    onCleanup(() => {
      for (const subscription of subscriptions) subscription.unsubscribe()
      current.remove()
      marker.value = undefined
      content.value = undefined
    })
  },
  { immediate: true },
)
watch(
  () => props.coordinates,
  (value) => marker.value?.setLngLat(value),
  { deep: true },
)
watch(
  () => props.draggable,
  (value) => marker.value?.setDraggable(value),
)
watch(
  () => props.offset,
  (value) => marker.value?.setOffset(value ?? [0, 0]),
  { deep: true },
)
</script>

<template>
  <Teleport v-if="content" :to="content"><slot /></Teleport>
</template>
