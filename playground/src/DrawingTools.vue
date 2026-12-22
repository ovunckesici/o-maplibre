<script lang="ts" setup>
import { X } from '@lucide/vue'
import { type GeomanControl, useGeoman } from 'o-maplibre'
import { type GeomanTool, OGeomanToolbar } from 'o-maplibre-shadcn'
import { computed } from 'vue'

const labels: Partial<Record<GeomanTool, string>> = {
  marker: 'İşaretçi ekle',
  line: 'Çizgi çiz',
  polygon: 'Poligon çiz',
  rectangle: 'Dikdörtgen çiz',
  circle: 'Daire çiz',
  ellipse: 'Elips çiz',
  change: 'Köşeleri düzenle',
  drag: 'Şekli taşı',
  rotate: 'Şekli döndür',
  cut: 'Şekli kes',
  delete: 'Şekli sil',
}

const hints: Partial<Record<GeomanControl[1], string>> = {
  marker: 'İşaretçi eklemek için haritaya tıklayın.',
  line: 'Noktaları seçin. Bitirmek için son noktaya tekrar tıklayın.',
  polygon: 'Köşeleri seçin. Kapatmak için ilk noktaya tıklayın.',
  rectangle: 'Dikdörtgenin karşılıklı iki köşesini seçin.',
  circle: 'Merkezi, ardından çemberin üzerindeki bir noktayı seçin.',
  ellipse: 'Merkezi ve iki eksenin uçlarını seçin.',
  change: 'Düzenlemek istediğiniz köşeyi sürükleyin.',
  drag: 'Taşımak istediğiniz şekli sürükleyin.',
  rotate: 'Döndürmek istediğiniz şekli sürükleyin.',
  cut: 'Kesilecek alanı çizin ve ilk noktaya tıklayın.',
  delete: 'Silmek istediğiniz şekle tıklayın.',
}

const { geoman, run } = useGeoman()
const mode = computed<GeomanControl | undefined>(() => {
  const gm = geoman.value
  const draw = gm?.getActiveDrawModes()[0]
  if (draw) return ['draw', draw]
  const edit = gm?.getActiveEditModes()[0]
  if (edit) return ['edit', edit]
  return undefined
})

function cancel() {
  if (!mode.value) return false
  const [group, name] = mode.value
  void run((gm) => gm.disableMode(group, name))
  return true
}

defineExpose({ cancel })
</script>

<template>
  <div class="drawing-tools">
    <OGeomanToolbar
      :labels="labels"
      aria-label="Çizim ve düzenleme araçları"
      class="drawing-bar floating"
    />
    <div v-if="mode" class="drawing-hint floating">
      <span role="status">{{ hints[mode[1]] }}</span>
      <button
        aria-label="Aracı kapat"
        class="icon-button"
        title="Aracı kapat (Esc)"
        type="button"
        @click="cancel"
      >
        <X />
      </button>
    </div>
  </div>
</template>
