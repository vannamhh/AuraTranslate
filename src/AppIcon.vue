<script setup lang="ts">
export type AppIconName =
  | 'pin'
  | 'pin-on'
  | 'chevron'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'grip'
  | 'info'
  | 'layout-left'
  | 'layout-top'
  | 'review'
  | 'search'
  | 'edit'
  | 'delete'
  | 'font-smaller'
  | 'font-default'
  | 'font-larger'
  | 'line-tighter'
  | 'line-default'
  | 'line-looser'

defineProps<{ name: AppIconName }>()
</script>

<template>
  <svg
    v-if="name === 'layout-left' || name === 'layout-top' || name === 'review'"
    class="app-icon app-icon--wide"
    viewBox="0 0 18 14"
    aria-hidden="true"
    focusable="false"
  >
    <rect x=".75" y=".75" width="16.5" height="12.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
    <path v-if="name === 'layout-left'" d="M10.5 1v12M10.5 7h6.5" fill="none" stroke="currentColor" stroke-width="1.3" />
    <path v-else-if="name === 'review'" d="M9 1v12M3.5 4.5h2.5M3.5 7h2.5M3.5 9.5h2.5M12 4.5h2.5M12 7h2.5M12 9.5h2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
    <path v-else d="M1 8h16M9 8v5" fill="none" stroke="currentColor" stroke-width="1.3" />
  </svg>
  <svg v-else class="app-icon" :class="{ 'app-icon--chevron': name === 'chevron' }" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path
      v-if="name === 'pin'"
      d="M6 1.75h4M6.6 1.75l-.5 4.1-2.35 2.4v1.15h8.5V8.25L9.9 5.85l-.5-4.1M8 9.4v4.85"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g v-else-if="name === 'grip'" fill="currentColor">
      <circle cx="5.75" cy="3.5" r="1.1" />
      <circle cx="10.25" cy="3.5" r="1.1" />
      <circle cx="5.75" cy="8" r="1.1" />
      <circle cx="10.25" cy="8" r="1.1" />
      <circle cx="5.75" cy="12.5" r="1.1" />
      <circle cx="10.25" cy="12.5" r="1.1" />
    </g>
    <template v-else-if="name === 'pin-on'">
      <path d="M6.6 1.75h2.8l.5 4.1 2.35 2.4v1.15h-8.5V8.25L6.1 5.85z" fill="currentColor" />
      <path d="M8 9.4v4.85" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    </template>
    <path
      v-else-if="name === 'chevron'"
      d="M4 6l4 4 4-4"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else-if="name === 'chevron-up'"
      d="M4 10l4-4 4 4"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else-if="name === 'chevron-left'"
      d="M10.25 2L4.75 8l5.5 6"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else-if="name === 'chevron-right'"
      d="M5.75 2l5.5 6-5.5 6"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g
      v-else-if="name === 'font-smaller' || name === 'font-larger'"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M1.5 14L6 4.5l4.5 9.5M3.2 10.75h5.6" />
      <path d="M11 3.5h4" />
      <path v-if="name === 'font-larger'" d="M13 1.5v4" />
    </g>
    <path
      v-else-if="name === 'font-default'"
      d="M2.5 14.5L8 2l5.5 12.5M4.5 10.25h7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g
      v-else-if="name === 'line-tighter' || name === 'line-looser'"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
    >
      <path v-if="name === 'line-tighter'" d="M1.5 6.5h8M1.5 9.5h8M1.5 12.5h8" />
      <path v-else d="M1.5 3.5h8M1.5 8h8M1.5 12.5h8" />
      <path d="M11 3.5h4" />
      <path v-if="name === 'line-looser'" d="M13 1.5v4" />
    </g>
    <path
      v-else-if="name === 'line-default'"
      d="M2 3.5h12M2 8h12M2 12.5h12"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
    />
    <template v-else-if="name === 'edit'">
      <path d="M2.5 13.5l.6-3.1 7.4-7.4a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2l-7.4 7.4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
      <path d="M9.5 4l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
    </template>
    <template v-else-if="name === 'delete'">
      <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.75 6.5v4.5M9.25 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="6.75" cy="6.75" r="4.75" fill="none" stroke="currentColor" stroke-width="1.4" />
      <path d="M10.25 10.25L14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    </template>
    <template v-else>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path d="M8 7.2v4M8 4.9v.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </template>
  </svg>
</template>

<style scoped>
.app-icon {
  width: 14px;
  height: 14px;
  flex: none;
}

/* The chevron's ink sits mid-box, so on a text baseline it reads high; this drops it to the cap-height middle. */
.ui-row > .app-icon--chevron {
  position: relative;
  top: 3px;
}

.app-icon--wide {
  width: 21px;
  height: 14px;
}
</style>
