<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef } from 'vue'
import DropdownMenu from './DropdownMenu.vue'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

const props = defineProps<{
  modelValue: string
  options: SelectOption[]
  variant: 'chip' | 'field'
  size?: 'md'
  label: string
  placeholder?: string
  triggerText?: string
  active?: boolean
  disabled?: boolean
  fillSurface?: boolean
  name?: string
  optionAttr?: string
  columns?: 2 | 3
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const menu = useTemplateRef<InstanceType<typeof DropdownMenu>>('menu')
const fallbackName = `select-menu-${useId()}`
const groupName = computed(() => props.name ?? fallbackName)

const pickedLabel = computed(() => props.options.find((option) => option.value === props.modelValue)?.label ?? null)
const shownText = computed(() => props.triggerText ?? pickedLabel.value ?? props.placeholder ?? '')
const triggerAria = computed(() =>
  shownText.value === '' || shownText.value === props.label ? props.label : `${props.label}: ${shownText.value}`,
)

function optionAttrs(value: string): Record<string, string> {
  return props.optionAttr === undefined ? {} : { [props.optionAttr]: value }
}

function onPick(value: string): void {
  emit('update:modelValue', value)
  emit('change', value)
}

async function focusPicked(): Promise<void> {
  await nextTick()
  const root = menu.value?.$el as HTMLElement | undefined
  if (root === undefined) return
  const radios = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="radio"]:not(:disabled)'))
  const target = radios.find((radio) => radio.checked) ?? radios.at(0)
  target?.focus()
}
</script>

<template>
  <DropdownMenu
    ref="menu"
    :variant="variant"
    :size="size"
    :label="shownText === '' && variant === 'field' ? ' ' : shownText"
    :aria-label="triggerAria"
    :active="active"
    :disabled="disabled"
    :fill-surface="fillSurface"
    :class="{ 'menu--columns': columns !== undefined }"
    @open="focusPicked"
  >
    <div class="select-options" :class="columns === undefined ? undefined : `select-options--cols-${columns}`">
      <label
        v-for="option in options"
        :key="option.value"
        class="select-item ui-menu-item ui-check"
        :class="{ 'select-item--disabled': option.disabled === true }"
        :data-menu-close="option.disabled === true ? undefined : ''"
      >
        <input
          type="radio"
          :name="groupName"
          :value="option.value"
          :checked="option.value === modelValue"
          :disabled="option.disabled === true"
          data-select-option
          v-bind="optionAttrs(option.value)"
          @change="onPick(option.value)"
        />
        <!-- aura-allow-text: option label is the output of t() or user data. -->
        <span>{{ option.label }}</span>
      </label>
    </div>
  </DropdownMenu>
</template>

<style scoped>
.select-options {
  display: flex;
  flex-direction: column;
}

.select-options--cols-2,
.select-options--cols-3 {
  display: block;
  column-gap: 0;
}

.select-options--cols-2 {
  columns: 2 175px;
}

.select-options--cols-3 {
  columns: 3 175px;
}

.select-options--cols-2 .select-item,
.select-options--cols-3 .select-item {
  break-inside: avoid;
}

.select-item--disabled {
  cursor: not-allowed;
}
</style>
