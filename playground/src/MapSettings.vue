<script lang="ts" setup>
import { Check, MousePointer2, RotateCcw, VectorPolygon, X } from '@lucide/vue'
import { styles } from './istanbul'
import StyleThumbnail from './StyleThumbnail.vue'

const styleId = defineModel<string>('styleId', { required: true })
const controls = defineModel<boolean>('controls', { required: true })
const drawing = defineModel<boolean>('drawing', { required: true })
const sliders = [
  { key: 'zoom', label: 'Yakınlaştırma', min: 1, max: 20, step: 0.1 },
  { key: 'pitch', label: 'Eğim', min: 0, max: 60, step: 1 },
  { key: 'bearing', label: 'Dönüş', min: -180, max: 180, step: 1 },
] as const

type Slider = (typeof sliders)[number]['key']
defineProps<{ camera: Record<Slider, number>; featureCount: number }>()
defineEmits<{ adjust: [key: Slider, value: number]; reset: []; close: [] }>()
</script>

<template>
  <aside>
    <div class="panel-heading">
      <h2>Harita ayarları</h2>
      <button aria-label="Ayarları kapat" class="icon-button mobile" @click="$emit('close')">
        <X />
      </button>
    </div>
    <fieldset>
      <legend>Harita stili</legend>
      <div class="style-options">
        <button
          v-for="style in styles"
          :key="style.id"
          :aria-pressed="styleId === style.id"
          @click="styleId = style.id"
        >
          <span class="preview">
            <StyleThumbnail :class="style.id" />
            <span v-if="styleId === style.id" class="check"
              ><Check :size="12" :stroke-width="3"
            /></span>
          </span>
          {{ style.label }}
        </button>
      </div>
    </fieldset>
    <label v-for="slider in sliders" :key="slider.key" class="slider">
      {{ slider.label }}
      <output>{{
        slider.key === 'zoom' ? camera.zoom.toFixed(1) : Math.round(camera[slider.key]) + '°'
      }}</output>
      <input
        :aria-label="slider.label"
        :max="slider.max"
        :min="slider.min"
        :step="slider.step"
        :style="{
          '--fill': ((camera[slider.key] - slider.min) / (slider.max - slider.min)) * 100 + '%',
        }"
        :value="camera[slider.key]"
        type="range"
        @input="$emit('adjust', slider.key, ($event.target as HTMLInputElement).valueAsNumber)"
      />
    </label>
    <section class="components">
      <h2>Bileşenler</h2>
      <label
        ><MousePointer2 /> Harita kontrolleri
        <input v-model="controls" role="switch" type="checkbox"
      /></label>
      <label>
        <VectorPolygon /> Çizim araçları
        <input v-model="drawing" role="switch" type="checkbox" />
      </label>
      <p v-if="featureCount" class="drawing-count" role="status">{{ featureCount }} çizim</p>
    </section>
    <div class="reset">
      <button class="secondary" @click="$emit('reset')">
        <RotateCcw :size="16" /> Ayarları sıfırla
      </button>
    </div>
  </aside>
</template>
