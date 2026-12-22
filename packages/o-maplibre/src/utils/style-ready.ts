import type { Map } from 'maplibre-gl'

/** MapLibre 6 allows style mutations once parsed, even while tiles are loading. */
export function isStyleReady(map: Map | null | undefined): boolean {
  if (!map || map._removed) return false
  // MapLibre's style._checkLoaded() uses this flag. isStyleLoaded() also waits for tiles.
  return map.style?._loaded ?? Boolean(map.isStyleLoaded())
}

export function waitForStyleReady(map: Map, timeoutMs = 10_000): Promise<boolean> {
  if (isStyleReady(map)) return Promise.resolve(true)
  if (map._removed || timeoutMs <= 0) return Promise.resolve(false)

  return new Promise((resolve) => {
    const onLoad = () => finish(true)
    const onRemove = () => finish(false)
    // A style update can finish without a new style.load event.
    const poll = setInterval(() => {
      if (isStyleReady(map)) finish(true)
    }, 100)
    const timeout = setTimeout(() => finish(false), timeoutMs)

    function finish(ready: boolean) {
      clearInterval(poll)
      clearTimeout(timeout)
      map.off('style.load', onLoad)
      map.off('remove', onRemove)
      resolve(ready)
    }

    map.on('style.load', onLoad)
    map.on('remove', onRemove)
  })
}
