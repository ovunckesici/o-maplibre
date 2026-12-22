import type { GeoJsonImportFeatureCollection, Geoman } from '@geoman-io/maplibre-geoman-free'
import type { ComputedRef, Ref, ShallowRef } from 'vue'
import { injectStrict } from '../utils/injects'
import { GeomanKey } from '../utils/symbols'

export type GeomanFeatures = GeoJsonImportFeatureCollection

export interface GeomanContext {
  geoman: Readonly<ShallowRef<Geoman | null>>
  isReady: ComputedRef<boolean>
  features: Ref<GeomanFeatures | null | undefined>
  /** Resolves to null if initialization fails or the map goes away. */
  whenReady(): Promise<Geoman | null>
  /** Serialize mutations so teardown never races a command from a control. */
  run(action: (gm: Geoman) => Promise<void>): Promise<void>
}

export function useGeoman(): GeomanContext {
  return injectStrict(GeomanKey)
}
