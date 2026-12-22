import type { Map } from 'maplibre-gl'
import type { ShallowRef } from 'vue'
import { injectStrict } from './utils/injects'
import { MapKey } from './utils/symbols'

/** The nearest OMap instance, available once MapLibre has initialized on the client. */
export function useMap(): ShallowRef<Map | null> {
  return injectStrict(MapKey)
}
