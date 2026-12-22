<script lang="ts" setup>
import { useGeomanControl } from 'o-maplibre'
import { computed } from 'vue'
import { Button } from '@/registry/new-york/ui/button'
import { type GeomanTool, geomanTools } from './tools'

export interface MapGeomanButtonProps {
  tool: GeomanTool
  label?: string
  disabled?: boolean
}

const props = defineProps<MapGeomanButtonProps>()

const item = computed(() => geomanTools[props.tool])
const { active, disabled: unavailable, toggle } = useGeomanControl(() => item.value.control)
</script>

<template>
  <Button
    :aria-label="label ?? item.label"
    :aria-pressed="active"
    :data-tool="tool"
    :disabled="disabled || unavailable"
    :size="$slots.default ? 'default' : 'icon'"
    :title="label ?? item.label"
    :variant="active ? 'default' : 'ghost'"
    type="button"
    @click="toggle"
  >
    <slot :active="active">
      <component :is="item.icon" :size="18" aria-hidden="true" />
    </slot>
  </Button>
</template>
