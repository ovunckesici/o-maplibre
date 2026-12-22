import type { Map } from 'maplibre-gl'
import type { InjectionKey, ShallowRef } from 'vue'
import type { GeomanContext } from '../geoman/useGeoman'

export const MapKey: InjectionKey<ShallowRef<Map | null>> = Symbol('o-maplibre')
export const GeomanKey: InjectionKey<GeomanContext> = Symbol('o-geoman')
export const MapLifecycleKey: InjectionKey<{
  closed: Readonly<ShallowRef<boolean>>
  cleanups: Set<Promise<void>>
}> = Symbol('o-maplibre-lifecycle')
