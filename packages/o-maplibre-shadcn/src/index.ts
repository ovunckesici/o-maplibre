import './style.css'

export * from '../registry/new-york/map'
export * from '../registry/new-york/map-geoman'

// Preserve the package imports used by existing applications.
export { MapControls as OMapControls } from '../registry/new-york/map'
export {
  MapGeomanButton as OGeomanButton,
  MapGeomanToolbar as OGeomanToolbar,
} from '../registry/new-york/map-geoman'
