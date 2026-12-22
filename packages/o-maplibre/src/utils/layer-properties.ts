import type { AllLayoutProperties, AllPaintProperties, Map } from 'maplibre-gl'

export type PaintProperties = AllPaintProperties
export type LayoutProperties = AllLayoutProperties
export type PaintPropertyName = keyof PaintProperties
export type PropertyFilter = (name: string, value: unknown) => boolean

export function setPaintProperties(
  map: Map,
  layerId: string,
  paint?: PaintProperties,
  shouldSet?: PropertyFilter,
): void {
  if (!paint) return
  for (const name of Object.keys(paint) as PaintPropertyName[]) {
    const value = paint[name]
    if (!shouldSet || shouldSet(name, value)) map.setPaintProperty(layerId, name, value)
  }
}

export function setLayoutProperties(
  map: Map,
  layerId: string,
  layout?: LayoutProperties,
  shouldSet?: PropertyFilter,
): void {
  if (!layout) return
  for (const name of Object.keys(layout) as (keyof LayoutProperties)[]) {
    const value = layout[name]
    if (!shouldSet || shouldSet(name, value)) map.setLayoutProperty(layerId, name, value)
  }
}
