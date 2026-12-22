import type { Map } from 'maplibre-gl'

/** Pass a source ID only for sources owned by the layer group. */
export function removeLayerAndSource(map: Map, layerId: string, sourceId?: string): void {
  if (map._removed) return

  try {
    if (map.getLayer(layerId)) map.removeLayer(layerId)
    if (!sourceId || !map.getSource(sourceId)) return

    const style = map.getStyle()
    if (!style || style.terrain?.source === sourceId || map.getTerrain?.()?.source === sourceId)
      return
    const shared = style.layers.some((layer) => 'source' in layer && layer.source === sourceId)
    if (!shared) map.removeSource(sourceId)
  } catch (error) {
    // Unmount may coincide with setStyle() discarding the previous style.
    console.error(`Failed to clean up layer "${layerId}"`, error)
  }
}
