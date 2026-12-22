<script lang="ts" setup>
import { usePreferredDark } from '@vueuse/core'
import type { Map as MapLibreMap, MapEventType, StyleSpecification } from 'maplibre-gl'
import { OMap, type OMapOptions } from 'o-maplibre'
import { computed, type HTMLAttributes, type StyleValue } from 'vue'
import { cn } from '@/lib/utils'
import 'maplibre-gl/dist/maplibre-gl.css'

defineOptions({ name: 'MapView', inheritAttrs: false })

export interface MapProps {
  center?: [number, number]
  zoom?: number
  pitch?: number
  bearing?: number
  minZoom?: number
  maxZoom?: number
  theme?: 'light' | 'dark' | 'auto'
  styles?: { light?: string | StyleSpecification; dark?: string | StyleSpecification }
  options?: OMapOptions
  class?: HTMLAttributes['class']
  style?: StyleValue
}

const props = withDefaults(defineProps<MapProps>(), {
  center: () => [0, 0],
  zoom: 2,
  theme: 'auto',
})
const emit = defineEmits<{
  load: [map: MapLibreMap]
  click: [event: MapEventType['click']]
  move: [event: MapEventType['move']]
  zoom: [event: MapEventType['zoom']]
}>()

const prefersDark = usePreferredDark()
const options = computed<OMapOptions>(() => {
  const dark = props.theme === 'auto' ? prefersDark.value : props.theme === 'dark'
  return {
    style: dark
      ? (props.styles?.dark ?? 'https://tiles.openfreemap.org/styles/dark')
      : (props.styles?.light ?? 'https://tiles.openfreemap.org/styles/liberty'),
    center: props.center,
    zoom: props.zoom,
    ...(props.bearing != null && { bearing: props.bearing }),
    ...(props.pitch != null && { pitch: props.pitch }),
    ...(props.minZoom != null && { minZoom: props.minZoom }),
    ...(props.maxZoom != null && { maxZoom: props.maxZoom }),
    ...props.options,
  }
})
</script>

<template>
  <div :class="cn('relative h-full w-full', props.class)" :style="props.style">
    <OMap
      :options="options"
      v-bind="$attrs"
      @click="emit('click', $event)"
      @loaded="emit('load', $event)"
      @move="emit('move', $event)"
      @zoom="emit('zoom', $event)"
    >
      <slot />
    </OMap>
  </div>
</template>
