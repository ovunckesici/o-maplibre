import {
  Circle,
  CircleDot,
  Ellipse,
  MapPin,
  Move,
  Pentagon,
  RectangleHorizontal,
  RotateCw,
  Scissors,
  Trash2,
  Type,
  VectorPolygon,
  Waypoints,
} from '@lucide/vue'
import type { GeomanControl } from 'o-maplibre'
import type { Component } from 'vue'

export const geomanTools = {
  marker: { control: ['draw', 'marker'], icon: MapPin, label: 'Place marker' },
  circle_marker: {
    control: ['draw', 'circle_marker'],
    icon: CircleDot,
    label: 'Place circle marker',
  },
  text_marker: { control: ['draw', 'text_marker'], icon: Type, label: 'Add text' },
  line: { control: ['draw', 'line'], icon: Waypoints, label: 'Draw line' },
  polygon: { control: ['draw', 'polygon'], icon: Pentagon, label: 'Draw polygon' },
  rectangle: { control: ['draw', 'rectangle'], icon: RectangleHorizontal, label: 'Draw rectangle' },
  circle: { control: ['draw', 'circle'], icon: Circle, label: 'Draw circle' },
  ellipse: { control: ['draw', 'ellipse'], icon: Ellipse, label: 'Draw ellipse' },
  change: { control: ['edit', 'change'], icon: VectorPolygon, label: 'Edit vertices' },
  drag: { control: ['edit', 'drag'], icon: Move, label: 'Move shape' },
  rotate: { control: ['edit', 'rotate'], icon: RotateCw, label: 'Rotate shape' },
  cut: { control: ['edit', 'cut'], icon: Scissors, label: 'Cut shape' },
  delete: { control: ['edit', 'delete'], icon: Trash2, label: 'Delete shape' },
} satisfies Record<string, { control: GeomanControl; icon: Component; label: string }>

export type GeomanTool = keyof typeof geomanTools

export const defaultGeomanTools = [
  'marker',
  'line',
  'polygon',
  'rectangle',
  'circle',
  'ellipse',
  'change',
  'drag',
  'rotate',
  'cut',
  'delete',
] as const satisfies readonly GeomanTool[]
