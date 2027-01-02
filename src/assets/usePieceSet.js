import { ref, watch } from 'vue'

export const PIECE_SETS = [
  { id: 'chesserly-soft', label: 'Chesserly' },
  { id: 'spatial', label: 'Spatial' },
  { id: 'celtic', label: 'Celtic' }
]

const KEY = 'chesslab_pieceSet'
const saved = localStorage.getItem(KEY)

export const pieceSet = ref(PIECE_SETS.some(s => s.id === saved) ? saved : 'chesserly-soft')

watch(pieceSet, id => localStorage.setItem(KEY, id))
