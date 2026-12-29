<script setup>
  import { PIECE_SETS, pieceSet } from './usePieceSet.js'
  const base = import.meta.env.BASE_URL
</script>

<template>
  <div class="piece-picker" role="group" aria-label="Piece style">
    <button
      v-for="s in PIECE_SETS"
      :key="s.id"
      type="button"
      :class="{ active: pieceSet === s.id }"
      :aria-pressed="pieceSet === s.id"
      @click="pieceSet = s.id"
    >
      <img :src="`${base}pieces/${s.id}/wN.svg`" alt="" />
      {{ s.label }}
    </button>
  </div>
</template>

<style scoped>
  .piece-picker { display: flex; gap: 8px; }
  button {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px;
    padding: 8px; border: 2px solid transparent; border-radius: 8px;
    background: var(--list-1); color: inherit;
  }
  button.active { border-color: var(--text-highlight); }
  img { width: 40px; height: 40px; }
</style>
