export { default, default as OMap, type OMapOptions } from './map/OMap.vue'
export { useMap } from './useMap'
export { MapKey, MapLifecycleKey, GeomanKey } from './utils/symbols'
export { default as OGeoman } from './geoman/OGeoman.vue'
export { useGeoman, type GeomanContext, type GeomanFeatures } from './geoman/useGeoman'
export { useGeomanControl, type GeomanControl } from './geoman/controls/useGeomanControl'
export type { Geoman, GmOptionsPartial, GmEvent } from '@geoman-io/maplibre-geoman-free'
export { injectStrict } from './utils/injects'
export { installMaplibreWorkerUrl } from './utils/maplibre-worker'
export { isStyleReady, waitForStyleReady } from './utils/style-ready'
export { removeLayerAndSource } from './utils/layer-cleanup'
export {
  setPaintProperties,
  setLayoutProperties,
  type PaintProperties,
  type LayoutProperties,
  type PaintPropertyName,
  type PropertyFilter,
} from './utils/layer-properties'
export {
  isProjectionExpression,
  projectionForZoom,
  PROJECTION_HYSTERESIS_ZOOM,
  type ZoomProjectionType,
} from './utils/projection'
export { mapEvents } from './constants/events'
export type { MapOptions, MapEventType } from 'maplibre-gl'
