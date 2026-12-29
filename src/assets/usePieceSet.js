import { ref, watch } from 'vue'

export const PIECE_SETS = [
  { id: 'spatial-soft', label: 'Soft' },
  { id: 'spatial', label: 'Spatial' },
  { id: 'celtic', label: 'Celtic' }
]

const KEY = 'chesslab_pieceSet'
const saved = localStorage.getItem(KEY)

export const pieceSet = ref(PIECE_SETS.some(s => s.id === saved) ? saved : 'spatial-soft')

watch(pieceSet, id => localStorage.setItem(KEY, id))
