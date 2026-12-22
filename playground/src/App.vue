<script lang="ts" setup>
import {
  Check,
  ChevronDown,
  CodeXml,
  Copy,
  Crosshair,
  LocateFixed,
  Maximize,
  Minimize,
  SlidersHorizontal,
  X,
} from '@lucide/vue'
import type { Map as MapLibreMap } from 'maplibre-gl'
import OMap, { type GeomanFeatures, OGeoman } from 'o-maplibre'
import { OMapControls } from 'o-maplibre-shadcn'
import { computed, onUnmounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'
import DrawingTools from './DrawingTools.vue'
import { initialCamera, type Place, places, styles } from './istanbul'
import MapSettings from './MapSettings.vue'

const map = shallowRef<MapLibreMap>()
const camera = reactive({ ...initialCamera })
const styleId = ref<string>(styles[0].id)
const mapStyle = computed(() => 'https://tiles.openfreemap.org/styles/' + styleId.value)
const controls = ref(true)
const drawing = ref(true)
const drawingTools = useTemplateRef('drawingTools')
const features = shallowRef<GeomanFeatures | null>(null)
const drawingError = ref(false)
const panelOpen = ref(false)
const expanded = ref(false)
const locations = ref<HTMLDetailsElement>()
const dialog = ref<HTMLDialogElement>()
const mapError = ref(false)
const coordinates = computed(() =>
  camera.center
    .map((n) => n.toFixed(5))
    .reverse()
    .join(', '),
)

function updateCamera(instance: MapLibreMap) {
  camera.center = instance.getCenter().toArray()
  camera.zoom = instance.getZoom()
  camera.bearing = instance.getBearing()
  camera.pitch = instance.getPitch()
}

function loaded(instance: MapLibreMap) {
  map.value = instance
  mapError.value = false
  updateCamera(instance)
}

function adjust(key: 'zoom' | 'bearing' | 'pitch', value: number) {
  camera[key] = value
  if (key === 'bearing') map.value?.setBearing(value)
  if (key === 'pitch') map.value?.setPitch(value)
}

function selectPlace(place: Place) {
  if (locations.value) locations.value.open = false
  map.value?.easeTo({ center: place.position, duration: 500 })
}

function reset() {
  styleId.value = styles[0].id
  controls.value = true
  drawing.value = true
  drawingTools.value?.cancel()
  Object.assign(camera, initialCamera)
  map.value?.jumpTo(initialCamera)
}

const example = computed(() => {
  const imports = drawing.value
    ? [
        "import { shallowRef } from 'vue'",
        "import OMap, { OGeoman, type GeomanFeatures } from 'o-maplibre'",
      ]
    : ["import OMap from 'o-maplibre'"]
  const components = [controls.value && 'OMapControls', drawing.value && 'OGeomanToolbar'].filter(
    Boolean,
  )
  if (components.length)
    imports.push('import { ' + components.join(', ') + " } from 'o-maplibre-shadcn'")
  imports.push(
    components.length
      ? "import 'o-maplibre-shadcn/style.css'"
      : "import 'maplibre-gl/dist/maplibre-gl.css'",
  )
  if (drawing.value) imports.push('', 'const features = shallowRef<GeomanFeatures | null>(null)')
  return [
    '<script setup lang="ts">',
    ...imports,
    '<\/script>',
    '',
    '<template>',
    '  <div style="height: 500px">',
    '    <OMap :options="{',
    "      style: '" + mapStyle.value + "',",
    '      center: [' + camera.center.map((n) => n.toFixed(5)).join(', ') + '],',
    '      zoom: ' + camera.zoom.toFixed(1) + ',',
    '      pitch: ' + Math.round(camera.pitch) + ',',
    '      bearing: ' + Math.round(camera.bearing) + ',',
    '    }">',
    ...(controls.value ? ['      <OMapControls />'] : []),
    ...(drawing.value
      ? ['      <OGeoman v-model="features">', '        <OGeomanToolbar />', '      </OGeoman>']
      : []),
    '    </OMap>',
    '  </div>',
    '</template>',
  ].join('\n')
})

const copied = ref('')
let timer: ReturnType<typeof setTimeout>
async function copy(kind: 'code' | 'coords') {
  const text = kind === 'code' ? example.value : coordinates.value
  try {
    await navigator.clipboard.writeText(text)
    copied.value = kind
    clearTimeout(timer)
    timer = setTimeout(() => {
      copied.value = ''
    }, 1700)
  } catch {
    window.prompt('Kopyalamak için metni seçin', text)
  }
}
onUnmounted(() => clearTimeout(timer))

function dismiss() {
  if (locations.value) locations.value.open = false
  panelOpen.value = false
  expanded.value = false
}
</script>

<template>
  <div :class="{ expanded }" class="workspace" @keydown.esc="dismiss">
    <header>
      <img alt="" height="35" src="./logo.svg" width="35" />
      <h1>o-maplibre</h1>
      <span class="subtitle">Playground</span>
      <button class="primary" @click="dialog?.showModal()">
        <CodeXml :size="17" /> Kodu göster
      </button>
    </header>

    <button
      v-if="panelOpen"
      aria-label="Paneli kapat"
      class="backdrop mobile"
      @click="panelOpen = false"
    ></button>
    <MapSettings
      v-model:controls="controls"
      v-model:drawing="drawing"
      v-model:style-id="styleId"
      :camera="camera"
      :class="{ open: panelOpen }"
      :feature-count="features?.features.length ?? 0"
      @adjust="adjust"
      @close="panelOpen = false"
      @reset="reset"
    />

    <main
      aria-label="Harita önizlemesi"
      @keydown.esc="drawingTools?.cancel() && $event.stopPropagation()"
    >
      <OMap
        :options="{
          style: mapStyle,
          center: camera.center,
          zoom: camera.zoom,
          minZoom: 1,
          maxZoom: 20,
          maxPitch: 60,
        }"
        @error="mapError = !map"
        @loaded="loaded"
        @moveend="updateCamera($event.target)"
      >
        <OMapControls v-if="controls" />
        <OGeoman
          v-if="drawing"
          v-model="features"
          @error="drawingError = true"
          @event="drawingError = false"
          @ready="drawingError = false"
        >
          <DrawingTools ref="drawingTools" />
        </OGeoman>
      </OMap>
      <p v-if="mapError" class="error" role="alert">
        Harita yüklenemedi. İnternet bağlantınızı ve WebGL desteğini kontrol edin.
      </p>
      <p v-else-if="drawing && drawingError" class="error" role="alert">
        Çizim aracı çalıştırılamadı. Araçları kapatıp yeniden açın.
      </p>
      <div class="toolbar">
        <button
          aria-label="Harita ayarları"
          class="mobile floating icon-button"
          @click="panelOpen = true"
        >
          <SlidersHorizontal />
        </button>
        <details
          ref="locations"
          @focusout="
            !locations?.contains($event.relatedTarget as Node) && locations?.removeAttribute('open')
          "
        >
          <summary class="floating">
            <LocateFixed :size="18" /> İstanbul, Türkiye <ChevronDown :size="16" />
          </summary>
          <div class="location-list floating">
            <button v-for="place in places" :key="place.name" @click="selectPlace(place)">
              {{ place.name }}
            </button>
          </div>
        </details>
        <button
          :aria-label="expanded ? 'Paneli göster' : 'Haritayı genişlet'"
          class="floating icon-button"
          @click="expanded = !expanded"
        >
          <Minimize v-if="expanded" /><Maximize v-else />
        </button>
      </div>
      <button
        class="coordinates floating"
        title="Merkez koordinatlarını kopyala"
        @click="copy('coords')"
      >
        <Crosshair :size="15" />
        {{ coordinates }}
        <Check v-if="copied === 'coords'" :size="15" /><Copy v-else :size="14" />
      </button>
    </main>

    <dialog
      ref="dialog"
      aria-labelledby="code-title"
      @click.self="dialog?.close()"
      @keydown.esc.stop
    >
      <div>
        <div class="panel-heading">
          <h2 id="code-title">Vue örneği</h2>
          <button aria-label="Kapat" class="icon-button" @click="dialog?.close()"><X /></button>
        </div>
        <pre><code>{{ example }}</code></pre>
        <button class="primary" @click="copy('code')">
          <Check v-if="copied === 'code'" :size="16" /><Copy v-else :size="16" />
          {{ copied === 'code' ? 'Kopyalandı' : 'Kodu kopyala' }}
        </button>
      </div>
    </dialog>
  </div>
</template>
