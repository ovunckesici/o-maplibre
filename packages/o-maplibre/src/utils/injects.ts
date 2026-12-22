import { inject, type InjectionKey } from 'vue'

export function injectStrict<T>(key: InjectionKey<T>, fallback?: T): T {
  const value = inject(key, fallback)
  if (value === undefined) throw new Error(`Missing provider for ${key.description ?? String(key)}`)
  return value
}
