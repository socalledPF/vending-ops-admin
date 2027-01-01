<script setup lang="ts">
import { ElInputNumber } from 'element-plus'

/** `[下限, 上限]`，可以只填一边；两边都空时是 undefined。 */
export type NumberRangeValue = [number | undefined, number | undefined]

const props = withDefaults(defineProps<{ label: string; min?: number; max?: number }>(), {
  min: 0,
  max: 100
})
const range = defineModel<NumberRangeValue>()

function update(side: 0 | 1, value: number | null | undefined) {
  const next: NumberRangeValue = [range.value?.[0], range.value?.[1]]
  next[side] = value ?? undefined
  range.value = next.every((item) => item === undefined) ? undefined : next
}
</script>

<template>
  <div class="number-range">
    <ElInputNumber
      :model-value="range?.[0]"
      :min="props.min"
      :max="range?.[1] ?? props.max"
      :controls="false"
      :aria-label="`${props.label}下限`"
      :placeholder="String(props.min)"
      @update:model-value="update(0, $event)"
    />
    <span aria-hidden="true">至</span>
    <ElInputNumber
      :model-value="range?.[1]"
      :min="range?.[0] ?? props.min"
      :max="props.max"
      :controls="false"
      :aria-label="`${props.label}上限`"
      :placeholder="String(props.max)"
      @update:model-value="update(1, $event)"
    />
  </div>
</template>

<style scoped>
.number-range {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 8px;
  width: 100%;
}

.number-range .el-input-number {
  width: 100%;
}
</style>
