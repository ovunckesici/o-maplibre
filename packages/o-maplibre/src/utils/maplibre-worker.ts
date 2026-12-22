/** Resolve the worker from the consuming app's MapLibre 6 installation. */
export async function installMaplibreWorkerUrl(): Promise<void> {
  if (typeof window === 'undefined') return

  const { getWorkerUrl, setWorkerUrl } = await import('maplibre-gl')
  if (getWorkerUrl()) return

  const { default: url } = await import('maplibre-gl/dist/maplibre-gl-worker.mjs?url')
  // Another map or the host application may have installed a URL while loading.
  if (!getWorkerUrl()) setWorkerUrl(url)
}
