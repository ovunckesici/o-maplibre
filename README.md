# o-maplibre

Vue 3 ve MapLibre GL JS ile harita bileşenleri geliştirmek için pnpm çalışma alanı.

| Dizin                        | Görevi                                                                                                                      |
|------------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| `packages/o-maplibre`        | `OMap`, `OGeoman`, çizim kontrolleri ve stil, katman ve projeksiyon yardımcılarını sağlar.                                  |
| `packages/o-maplibre-shadcn` | `map` ve `map-geoman` bileşenlerini shadcn-vue registry üzerinden ve npm paketi olarak sunar.                               |
| `playground`                 | Yerel paketleri kullanan Vue uygulaması. Harita stilini, kamerayı ve kontrolleri değiştirip örnek kodu kopyalayabilirsiniz. |
| `apps/*`                     | Sonraki aşamada eklenecek Nuxt gibi uygulamalar için çalışma alanına dahildir.                                              |

## Geliştirme

Kökteki `package.json` pnpm sürümünü ve Node çalışma zamanını sabitler. pnpm ilk kurulumda Node 26.15.1'i proje için
indirir.

```sh
pnpm install
pnpm dev
```

Vite+ terminalde yerel adresi gösterir. Haritanın çizilmesi için WebGL ve [OpenFreeMap](https://openfreemap.org/)
servislerine erişim gerekir. API anahtarı gerekmez.

| Komut                 | İşlem                                                                                                             |
|-----------------------|-------------------------------------------------------------------------------------------------------------------|
| `pnpm dev`            | Playground'u başlatır. `omap-source` koşulu sayesinde paketlerdeki düzenlemeler ön derleme gerektirmeden görünür. |
| `pnpm build:packages` | Sırasıyla çekirdek ve shadcn paketlerinin ESM, CSS ve tip dosyalarını üretir.                                     |
| `pnpm registry:build` | shadcn-vue CLI ile `packages/o-maplibre-shadcn/public/r` altındaki JSON dosyalarını üretir.                       |
| `pnpm build`          | Paketleri derler, ardından playground'u paketlerin `dist` çıktılarıyla oluşturur.                                 |
| `pnpm preview`        | Derlenmiş playground'u sunar. Önce `pnpm build` çalıştırın.                                                       |
| `pnpm test`           | Vite+ üzerinden Vue bileşen ve SSR testlerini çalıştırır.                                                         |
| `pnpm typecheck`      | Tüm paketleri ve playground'u `vue-tsc` ile kontrol eder.                                                         |
| `pnpm check`          | Prettier, ESLint, tip kontrolü ve testleri sırayla çalıştırır.                                                    |
| `pnpm format`         | Kaynak dosyalarını Prettier ile biçimlendirir.                                                                    |

## shadcn-vue registry ile kurulum

Bu çalışma alanında `pnpm registry:build` ve ardından `pnpm dev` çalıştırın. Önceki `pnpm build:registry` komutu da
çalışır. Playground registry dizinini `/r/registry.json` adresinden sunar. Aşağıdaki komutu shadcn-vue kurulmuş hedef
projenin kökünde çalıştırın. Vite başka bir port gösteriyorsa adresi güncelleyin.

```sh
pnpm dlx shadcn-vue@2.9.0 add http://localhost:5173/r/map.json http://localhost:5173/r/map-geoman.json
```

Yalnızca temel harita için ilk adres yeterlidir. Mevcut bir `OMap` üzerinde çizim araçlarını kullanacaksanız yalnızca
ikinci adresi kurabilirsiniz. Hedef projede `o-maplibre` bağımlılığının paket yöneticisi tarafından çözülebilmesi
gerekir. Yerel geliştirmede çalışma alanındaki çekirdeği bağlayabilirsiniz.

### Ad alanıyla kurulum

URL'leri her kurulumda yazmamak için hedef projenin `components.json` dosyasındaki `registries` alanına `@omap`
ekleyebilirsiniz. Bu örnekte adres yerel Playground'a aittir.

```json
{
  "registries": {
    "@omap": "http://localhost:5173/r/{name}.json"
  }
}
```

```sh
pnpm dlx shadcn-vue@2.9.0 add @omap/map @omap/map-geoman
```

CLI, `button` bağımlılığını ve seçilen öğeleri `components.json` içindeki `aliases.ui` dizinine kurar. `cn` yardımcısını
`aliases.utils` üzerinden bulur. Aşağıdaki örnekte varsayılan UI yolu `@/components/ui` kullanılıyor.

### Bileşenleri kullanma

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { Map, MapControls, MapMarker, MapPopup } from '@/components/ui/map'
import { MapGeoman, MapGeomanToolbar, type GeomanFeatures } from '@/components/ui/map-geoman'

const point: [number, number] = [29.0041, 41.0211]
const features = shallowRef<GeomanFeatures | null>(null)
</script>

<template>
  <Map class="h-[480px]" :center="point" :zoom="12">
    <MapControls position="bottom-right" show-scale />
    <MapMarker :coordinates="point" />
    <MapPopup :coordinates="point" :offset="42">Kız Kulesi</MapPopup>
    <MapGeoman v-model="features">
      <MapGeomanToolbar :tools="['line', 'polygon', 'change', 'drag', 'delete']" />
    </MapGeoman>
  </Map>
</template>
```

`Map` sistemin renk tercihini izler. İsterseniz `theme="light"` veya `theme="dark"` ile temayı seçin. `styles` ile iki
temanın harita stillerini değiştirebilirsiniz. `options` içinde verdiğiniz MapLibre değerleri önceliklidir. `@load`
harita örneğini iletir. `Map` MapLibre stil dosyasını yükler. Registry ile kurulumda ayrıca `o-maplibre-shadcn` paketini
kurmanız gerekmez.

## npm paketleriyle Vue kullanımı

Uygulamada `vue`, `maplibre-gl` ve `o-maplibre` bulunmalıdır. Harita kontrolleri için `o-maplibre-shadcn` eklenir.
Çekirdek Tailwind veya shadcn-vue gerektirmez.

`OMap` tarayıcıda ilk haritayı oluşturmadan önce MapLibre 6 worker adresini Vite ile çözer. Uygulama `setWorkerUrl()`
ile kendi adresini ayarlamışsa bu değer korunur.

```vue
<script setup lang="ts">
import OMap, { type OMapOptions } from 'o-maplibre'
import { OMapControls } from 'o-maplibre-shadcn'
import 'o-maplibre-shadcn/style.css'

const options: OMapOptions = {
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [29.0041, 41.0211],
  zoom: 12,
}
</script>

<template>
  <div style="height: 480px">
    <OMap :options="options">
      <OMapControls />
    </OMap>
  </div>
</template>
```

- Harita kapsayıcısı bir yüksekliğe sahip olmalıdır. Koordinat sırası `[boylam, enlem]` şeklindedir.
- `options`, MapLibre'ın `MapOptions` alanlarını kabul eder. `container` verilmezse her harita kendi DOM öğesini
  kullanır. `options.style`, `options.center` ve `options.zoom` değişiklikleri mevcut haritaya uygulanır. Diğer alanlar
  başlangıçta okunur.
- `@loaded` doğrudan harita örneğini iletir. `mapEvents` listesindeki `@load`, `@moveend`, `@click` ve diğer olaylar
  MapLibre olay nesnesini iletir. Örneğin `@moveend` içinde haritaya `$event.target` ile erişilir.
- Alt bileşenler `MapKey` üzerinden sağlanan haritaya `useMap()` ile erişir. Dönen `ShallowRef<Map | null>` harita
  oluşturulana kadar `null` kalır.

## Geoman ile çizim

Her haritada bir `OGeoman` kullanın. Bileşen Geoman Free'yi tarayıcıda yükler. Yerleşik araç çubuğu kapalıdır ve Geoman
CSS'i yüklenmez. Özel butonlar ve form alanları aynı `OGeoman` altında yer alabilir.

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import OMap, { OGeoman, type GeomanFeatures } from 'o-maplibre'
import { OGeomanToolbar, OGeomanButton } from 'o-maplibre-shadcn'
import 'o-maplibre-shadcn/style.css'

const features = shallowRef<GeomanFeatures | null>(null)
</script>

<template>
  <div style="height: 480px">
    <OMap :options="{ style: 'https://tiles.openfreemap.org/styles/liberty' }">
      <OGeoman v-model="features">
        <OGeomanToolbar
          aria-label="Çizim araçları"
          :tools="['line', 'polygon', 'change', 'drag']"
          :labels="{ line: 'Çizgi', polygon: 'Poligon', change: 'Düzenle', drag: 'Taşı' }"
        />
        <div style="position: absolute; bottom: 40px; left: 16px">
          <OGeomanButton tool="delete" label="Şekli sil">Şekli sil</OGeomanButton>
        </div>
      </OGeoman>
    </OMap>
  </div>
</template>
```

`<OGeomanToolbar />` varsayılan olarak altı çizim aracı (`marker`, `line`, `polygon`, `rectangle`, `circle`, `ellipse`)
ve beş düzenleme aracı (`change`, `drag`, `rotate`, `cut`, `delete`) gösterir. `tools` ile sıralamayı değiştirebilir,
`circle_marker` ve `text_marker` ekleyebilirsiniz. Paket varsayılan listeyi `defaultGeomanTools` ve araç adlarının
tipini `GeomanTool` olarak dışa aktarır.

`OGeomanButton` tek başına da kullanılabilir. Varsayılan simgeyi değiştirmek için slotuna içerik verin. Aynı araca bağlı
bütün butonlar etkinlik durumunu paylaşır. Silme aracı seçildiğinde haritada tıkladığınız şekil silinir.

Playground'da **Çizim araçları** anahtarıyla araç çubuğunu açıp kapatabilirsiniz. Çizimler sayfa yenilenene kadar
korunur. Araç çubuğunda sağ ve sol oklarla gezinebilir, Enter ile araç seçebilir ve haritadayken Esc ile etkin araçtan
çıkabilirsiniz.

### Kendi form alanınızı bağlama

`OGeoman` altındaki bir bileşende `active` değerini bir giriş alanına bağlayabilir veya özel butonun tıklama olayında
`toggle()` çağırabilirsiniz.

```vue
<script setup lang="ts">
import { useGeoman, useGeomanControl } from 'o-maplibre'

const { features, isReady } = useGeoman()
const { active, disabled } = useGeomanControl('draw', 'polygon')
</script>

<template>
  <div style="position: absolute; top: 12px; left: 12px">
    <label><input v-model="active" type="checkbox" :disabled="disabled" /> Poligon çiz</label>
    <button type="button" :disabled="!isReady" @click="features = null">Çizimleri temizle</button>
  </div>
</template>
```

- `v-model` bir GeoJSON `FeatureCollection` taşır. Çizim, düzenleme ve silme işlemleri modeli günceller. Formdan
  değişiklik yaparken yeni bir koleksiyon atayın. `null` tüm çizimleri temizler.
- `useGeoman()` en yakın `GeomanKey` sağlayıcısına bağlanır. `await whenReady()` ilk model yüklendiğinde Geoman
  örneğini, başlatma başarısız olursa veya bileşen kaldırılırsa `null` döndürür. `geoman.value` geçerli örneği tutar.
- `useGeomanControl(grup, mod)` çizim (`draw`), düzenleme (`edit`) ve yardımcı (`helper`) modları için `active`,
  `disabled` ve `toggle()` sağlar. Geoman hazır olana kadar ve desteklenmeyen modlarda `disabled` değeri `true` olur.
- `OGeoman` başlangıçta `options` alır. `@ready` hazır örneği, `@event` Geoman olaylarını ve `@error` hataları iletir.
  Stil değişikliği çizim kaynağını kaldırırsa bileşen modeli yeni stile aktarır ve yeniden `ready` olayı gönderir.
  Harita kaldırılırken devam eden işlemler tamamlanır ve Geoman kaynakları temizlenir.

## Katman yaşam döngüsü

- `useMap()`, `injectStrict(MapKey)` üzerinden en yakın harita referansını alır.
- Katman eklemeden önce `await waitForStyleReady(map)` sonucunu kontrol edin. Harita kaldırılırsa veya varsayılan 10
  saniyelik süre dolarsa sonuç `false` olur. `isStyleReady(map)` anlık kontrol sağlar. MapLibre 6'da tüm karolar
  yüklenmeden stilin değiştirilebildiği anı belirlemek için `style._loaded` kullanılır.
- `setPaintProperties` ve `setLayoutProperties` belirtilen özellikleri uygular. İsteğe bağlı dördüncü parametre ile
  özellikleri ada ve değere göre süzebilirsiniz.
- `removeLayerAndSource(map, layerId, sourceId)` önce katmanı kaldırır. Kaynak başka bir katman veya arazi tarafından
  kullanılıyorsa korunur. Dışarıdan yönetilen kaynaklar için `sourceId` vermeyin.
- `projectionForZoom(zoom, eşik, mevcut)` eşikte Mercator'a, eşiğin 0,4 seviye altında küreye geçiş önerir.
  `isProjectionExpression` stilin projeksiyonu bir ifadeyle yönettiğini saptar. Bu yardımcılar haritanın projeksiyonunu
  kendiliğinden değiştirmez.

## Paket geliştirme

Harici bağımlılık sürümleri `pnpm-workspace.yaml` içindeki `catalog` bölümünde tutulur. Paket manifestlerinde harici
paketler için `catalog:`, yerel bağımlılıklar için `workspace:*` kullanılır. `o-maplibre-shadcn` çekirdeği `workspace:^`
ile eş bağımlılık olarak bildirir. pnpm paketleme sırasında bu ifadeleri sürümlere dönüştürür.

Vite+ ile Vite eklentilerinin aynı çekirdeği kullanması için `vite` katalogda `@voidzero-dev/vite-plus-core` paketine
yönlendirilir. Vite+ güncellenirken bu sürümü de Vite+ bağımlılıklarıyla eşleştirin. Katalog değişikliklerinden sonra
`pnpm install` ile kilit dosyasını güncelleyin.

Yeni çekirdek bileşenlerini `packages/o-maplibre/src/index.ts` üzerinden dışa aktarın. shadcn bileşenlerini
`packages/o-maplibre-shadcn/registry/new-york/<öğe>` altına ekleyin. Her öğenin `index.ts` dosyasında bileşenleri ve
prop tiplerini dışa aktarın.

[Registry tanımında](https://shadcn-vue.com/docs/registry/registry-json) her öğenin npm paketlerini `dependencies`,
shadcn öğelerini `registryDependencies` altında listeleyin. UI bileşenlerini `@/registry/new-york/ui/button` örneğindeki
gibi içe aktarın. CLI bu yolu hedef projenin UI dizinine
dönüştürür. [Dosya türlerine](https://shadcn-vue.com/docs/registry/registry-item-json) göre `registry:ui` dosyalarında
`target` kullanmadan kurulum yolunu CLI'a bırakın. Kaynakları değiştirdikten sonra `pnpm registry:build` çalıştırın.
`public/r` çıktıları otomatik üretilir.

`components.json` New York stilini ve standart shadcn-vue yollarını tanımlar. Bileşenler öneksiz Tailwind sınıflarını ve
uygulamanın renk değişkenlerini kullanır. npm paketi de bu kaynakları derler. `o-maplibre-shadcn/style.css` MapLibre
stillerini içerir ve Tailwind Preflight eklemez. Yalnızca çekirdeği kullanan uygulamalarda
`maplibre-gl/dist/maplibre-gl.css` dosyasını içe aktarın.

## Nuxt için hazırlık

Nuxt modülü henüz yok. `OMap` yalnızca `onMounted` içinde MapLibre yükler. Sunucuda kapsayıcıyı üretme davranışı
`packages/o-maplibre/tests/ssr.spec.ts` ile denetlenir.

Nuxt uygulaması eklendiğinde CSS dosyalarını `nuxt.config.ts` içindeki `css` dizisine ekleyebilirsiniz.
