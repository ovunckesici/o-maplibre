<script lang="ts" setup>
import {
  ToolbarButton,
  ToolbarRoot,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from 'reka-ui'
import { computed, type HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import MapGeomanButton from './MapGeomanButton.vue'
import { defaultGeomanTools, type GeomanTool, geomanTools } from './tools'

export interface MapGeomanToolbarProps {
  tools?: readonly GeomanTool[]
  labels?: Partial<Record<GeomanTool, string>>
  class?: HTMLAttributes['class']
}

const props = defineProps<MapGeomanToolbarProps>()

// Keep the requested order, separating adjacent drawing and editing groups.
const groups = computed(() => {
  const result: GeomanTool[][] = []
  for (const tool of props.tools ?? defaultGeomanTools) {
    const group = result.at(-1)
    const previous = group?.at(-1)
    if (group && previous && geomanTools[previous].control[0] === geomanTools[tool].control[0]) {
      group.push(tool)
    } else result.push([tool])
  }
  return result
})
</script>

<template>
  <ToolbarRoot
    v-if="groups.length"
    :class="
      cn(
        'absolute top-4 left-1/2 z-10 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-solid border-border bg-background p-1 shadow-md',
        props.class,
      )
    "
    aria-label="Drawing and editing tools"
    loop
  >
    <TooltipProvider :delay-duration="300" disable-hoverable-content>
      <div
        v-for="(group, index) in groups"
        :key="index"
        class="relative flex flex-wrap justify-center gap-0.5"
        data-slot="geoman-group"
      >
        <span
          v-if="index"
          aria-hidden="true"
          class="absolute inset-y-1.5 -left-1.5 w-px bg-border"
          data-slot="geoman-separator"
        />
        <TooltipRoot v-for="tool in group" :key="tool">
          <TooltipTrigger as-child>
            <MapGeomanButton
              :as="ToolbarButton"
              :label="labels?.[tool]"
              :title="undefined"
              :tool="tool"
            />
          </TooltipTrigger>
          <TooltipPortal>
            <TooltipContent
              :collision-padding="8"
              :side-offset="10"
              class="z-50 rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md"
              side="bottom"
            >
              {{ labels?.[tool] ?? geomanTools[tool].label }}
            </TooltipContent>
          </TooltipPortal>
        </TooltipRoot>
      </div>
    </TooltipProvider>
  </ToolbarRoot>
</template>

<style>
.maplibregl-canvas-container.gm-cursor-crosshair {
  cursor: crosshair;
}
.maplibregl-canvas-container.gm-cursor-pointer {
  cursor: pointer;
}
.maplibregl-canvas-container.gm-cursor-move {
  cursor: move;
}
.maplibregl-canvas-container.gm-cursor-grab {
  cursor: grab;
}
</style>
