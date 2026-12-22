import type { ProjectionSpecification } from 'maplibre-gl'

export type ZoomProjectionType = 'globe' | 'mercator'

/** Keep small zoom gestures near the threshold from repeatedly rebuilding the projection. */
export const PROJECTION_HYSTERESIS_ZOOM = 0.4

export function projectionForZoom(
  zoom: number,
  mercatorAboveZoom: number,
  current: ZoomProjectionType,
): ZoomProjectionType {
  if (zoom >= mercatorAboveZoom) return 'mercator'
  if (zoom <= mercatorAboveZoom - PROJECTION_HYSTERESIS_ZOOM) return 'globe'
  return current
}

export function isProjectionExpression(projection?: ProjectionSpecification): boolean {
  return Array.isArray(projection?.type)
}
