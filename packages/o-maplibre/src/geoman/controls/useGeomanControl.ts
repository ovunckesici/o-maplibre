import type { DrawModeName, EditModeName, HelperModeName } from '@geoman-io/maplibre-geoman-free'
import { computed } from 'vue'
import { useGeoman } from '../useGeoman'

export type GeomanControl =
  | [group: 'draw', name: DrawModeName]
  | [group: 'edit', name: EditModeName]
  | [group: 'helper', name: HelperModeName]

/** Headless state for a toggle button, switch or checkbox under OGeoman. */
export function useGeomanControl(...control: GeomanControl | [getControl: () => GeomanControl]) {
  const { geoman, run } = useGeoman()
  const resolve = (): [GeomanControl[0], GeomanControl[1]] =>
    control.length === 1 ? control[0]() : control
  const disabled = computed(() => !geoman.value?.options.isModeAvailable(...resolve()))

  function setActive(enabled?: boolean) {
    // A queued click belongs to the tool selected when the user clicked.
    const [group, name] = resolve()
    return run(async (gm) => {
      if (!gm.options.isModeAvailable(group, name)) return
      const current = gm.isModeEnabled(group, name)
      if (current === enabled) return
      if (enabled ?? !current) await gm.enableMode(group, name)
      else await gm.disableMode(group, name)
    })
  }

  const active = computed({
    get: () => geoman.value?.isModeEnabled(...resolve()) ?? false,
    set: (value: boolean) => {
      void setActive(value)
    },
  })

  return { active, disabled, toggle: () => setActive() }
}
