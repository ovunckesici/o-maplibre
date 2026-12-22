export type Position = [number, number]

export interface Place {
  name: string
  position: Position
}

export const places: Place[] = [
  { name: 'Kız Kulesi', position: [29.0041, 41.0211] },
  { name: 'Galata Kulesi', position: [28.9741, 41.0256] },
  { name: 'Ayasofya', position: [28.9802, 41.0086] },
  { name: 'Ortaköy Camii', position: [29.0269, 41.0472] },
  { name: 'Haydarpaşa Garı', position: [29.0184, 40.9968] },
]

export const initialCamera = {
  center: [29.002, 41.025] as Position,
  zoom: 12.2,
  pitch: 0,
  bearing: 0,
}

export const styles = [
  { id: 'liberty', label: 'Standart' },
  { id: 'positron', label: 'Açık' },
  { id: 'dark', label: 'Koyu' },
] as const
