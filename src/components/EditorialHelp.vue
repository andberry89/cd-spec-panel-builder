<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ label: string; note: string }>()
const id = useId()
</script>

<template>
  <span class="editorial-help">
    <button
      type="button"
      :aria-label="`C/D guidance for ${label}`"
      :aria-describedby="id"
      :popovertarget="id"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none">
        <circle cx="10" cy="10" r="8.5" stroke="currentColor" stroke-width="1.5" />
        <path d="M10 9v5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        <circle cx="10" cy="6" r="1.2" fill="currentColor" />
      </svg>
    </button>
    <span :id="id" popover="auto" role="note">{{ note }}</span>
  </span>
</template>

<style scoped>
.editorial-help {
  display: inline-flex;
  vertical-align: middle;
}

button {
  display: grid;
  place-items: center;
  width: 1.5rem;
  min-height: 1.5rem;
  padding: 0;
  border: none;
  border-radius: 50%;
  color: #526f60;
  background: transparent;
  cursor: pointer;
}

button:hover,
button:focus-visible,
button:has(+ :popover-open) {
  background: #315443;
  color: white;
}

[popover] {
  width: min(20rem, calc(100vw - 2rem));
  padding: 0.7rem 0.85rem;
  border: 1px solid #bdc9bf;
  border-radius: 0.35rem;
  background: white;
  color: #262724;
  box-shadow: 0 3px 12px #17251b1c;
  font: 400 0.85rem/1.45 Inter, system-ui, sans-serif;
  text-align: left;
  white-space: normal;
}

/* Browsers without anchor positioning use the native centered popover. */
@supports (position-area: bottom span-right) {
  [popover] {
    position-area: bottom span-right;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
    margin: 0.25rem 0;
    justify-self: start;
  }
}
</style>
