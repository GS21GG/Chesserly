<script setup>
  import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
  import Title from '../assets/Title.vue'
  import { Chess } from 'chess.js'
  import { useRouter } from 'vue-router'
  import { auth, db } from '../firebase'
  import { onAuthStateChanged } from 'firebase/auth'
  import {
    collection, addDoc, query, where, getDocs, serverTimestamp,
    deleteDoc, doc, orderBy, limit, startAfter
  } from 'firebase/firestore'

  const router = useRouter()
  const USERNAME_STORAGE_KEY = 'chesslab_username'
  const LIBRARY_PAGE_SIZE = 20
  const username = ref(localStorage.getItem(USERNAME_STORAGE_KEY) || '')

  // --- Apply theme instantly on script load to prevent refresh flashing ---
  const currentTheme = ref(localStorage.getItem('chesslab_theme') || 'midnight')
  watch(currentTheme, (newTheme) => {
    document.documentElement.setAttribute('data-theme', newTheme)
    localStorage.setItem('chesslab_theme', newTheme)
  }, { immediate: true })

  watch(username, (val) => localStorage.setItem(USERNAME_STORAGE_KEY, val))

  const sources = [
    { value: 'chess.com', label: 'Chess.com' },
    { value: 'lichess', label: 'Lichess' },
    { value: 'pgn', label: 'PGN' },
    { value: 'fen', label: 'FEN' },
    { value: 'library', label: 'Library' }
  ]

  // --- Month browser state ---
  const now = new Date()
  const NOW_YEAR = now.getFullYear()
  const NOW_MONTH = now.getMonth() + 1
  const MIN_YEAR = NOW_YEAR - 10

  const periodYear = ref(NOW_YEAR)
  const periodMonth = ref(NOW_MONTH)

  const games = ref([])
  const selectedGame = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const info = ref(null)
  const showChessComDelayWarning = ref(false)
  const gameUci = ref([])
  const reviewMoves = ref([])
  const reviewIndex = ref(0)
  const moveslist = ref([])
  const chess = new Chess()
  const importSite = ref('chess.com')
  const importMode = ref('last')

  const currentUser = ref(null)
  const savedGames = ref([])
  const saveStatus = ref('')

  // --- Library paging (saves Firestore reads) ---
  const lastDoc = ref(null)
  const hasMore = ref(false)
  const libraryLoaded = ref(false)
  const libraryLoading = ref(false)

  // --- Browsing / filtering state (shared by fetched games + library) ---
  const tcFilter = ref('all')
  const opponentSearch = ref('')

  const isOnlineSource = computed(() => importSite.value === 'chess.com' || importSite.value === 'lichess')
  const isLibrary = computed(() => importSite.value === 'library')

  const monthShort = computed(() =>
    new Date(periodYear.value, periodMonth.value - 1, 1).toLocaleString('default', { month: 'short' })
  )
  const monthLabel = computed(() =>
    new Date(periodYear.value, periodMonth.value - 1, 1).toLocaleString('default', { month: 'long' })
  )

  const isLatestPeriod = computed(() =>
    periodYear.value === NOW_YEAR && periodMonth.value === NOW_MONTH
  )

  const canGoPrevMonth = computed(() => periodYear.value > MIN_YEAR || periodMonth.value > 1)
  const canGoNextMonth = computed(() => !isLatestPeriod.value)
  const canGoPrevYear = computed(() => periodYear.value > MIN_YEAR)
  const canGoNextYear = computed(() => periodYear.value < NOW_YEAR)

  function clearSearch() {
    opponentSearch.value = ''
  }

  // --- Time control normalization (Chess.com + Lichess use different names) ---
  const TC_ORDER = ['ultrabullet', 'bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'daily', 'unknown']
  const TC_LABELS = {
    ultrabullet: 'UltraBullet',
    bullet: 'Bullet',
    blitz: 'Blitz',
    rapid: 'Rapid',
    classical: 'Classical',
    correspondence: 'Correspondence',
    daily: 'Daily',
    unknown: 'Other'
  }
  const tcKey = (g) => (g?.time_class || 'unknown').toLowerCase()

  const activeSource = computed(() => isLibrary.value ? savedGames.value : games.value)

  const tcCounts = computed(() => {
    const counts = new Map()
    for (const g of activeSource.value) {
      counts.set(tcKey(g), (counts.get(tcKey(g)) || 0) + 1)
    }
    return counts
  })

  const timeControlTabs = computed(() => {
    const tabs = [{ value: 'all', label: 'All', count: activeSource.value.length }]
    for (const tc of TC_ORDER) {
      if (tcCounts.value.has(tc)) {
        tabs.push({ value: tc, label: TC_LABELS[tc] || tc, count: tcCounts.value.get(tc) })
      }
    }
    return tabs
  })

  const filteredGames = computed(() => {
    let list = activeSource.value
    if (tcFilter.value !== 'all') list = list.filter(g => tcKey(g) === tcFilter.value)
    const q = opponentSearch.value.trim().toLowerCase()
    if (q) {
      list = list.filter(g =>
        (g.white?.username || '').toLowerCase().includes(q) ||
        (g.black?.username || '').toLowerCase().includes(q)
      )
    }
    return list
  })

  // Work out each row once, instead of calling formatResult many times in the template
  const rows = computed(() =>
    filteredGames.value.map((game, i) => ({ game, key: game.id || `g-${i}`, ...formatResult(game) }))
  )

  const overallStats = computed(() => {
    const s = { w: 0, l: 0, d: 0 }
    for (const r of rows.value) {
      if (r.outcome === 'win') s.w++
      else if (r.outcome === 'loss') s.l++
      else s.d++
    }
    return s
  })

  const countLabel = computed(() => {
    const total = activeSource.value.length
    if (total <= 1) return '1 game'
    const plus = isLibrary.value && hasMore.value ? '+' : ''
    return filteredGames.value.length === total
      ? `${total}${plus} games`
      : `${filteredGames.value.length} of ${total}${plus}`
  })

  // --- Library (Firestore) ---
  function mapSavedDoc(d) {
    const data = d.data()
    return {
      id: d.id,
      pgn: data.pgn || '',
      time_class: data.time_class || 'unknown',
      savedAt: data.createdAt?.toMillis?.() || 0,
      date: typeof data.playedAt === 'number' ? new Date(data.playedAt) : null,
      white: {
        username: data.white?.username || 'White',
        rating: data.white?.rating || 0,
        result: data.white?.result || 'unknown'
      },
      black: {
        username: data.black?.username || 'Black',
        rating: data.black?.rating || 0,
        result: data.black?.result || 'unknown'
      }
    }
  }

  // First call loads page 1. fetchSavedGames(true) loads the next page.
  async function fetchSavedGames(more = false) {
    if (!currentUser.value || libraryLoading.value) return
    libraryLoading.value = true
    try {
      const parts = [orderBy('createdAt', 'desc'), limit(LIBRARY_PAGE_SIZE)]
      if (more && lastDoc.value) parts.push(startAfter(lastDoc.value))

      const snap = await getDocs(
        query(collection(db, `users/${currentUser.value.uid}/games`), ...parts)
      )
      const page = snap.docs.map(mapSavedDoc)
      savedGames.value = more ? [...savedGames.value, ...page] : page
      if (snap.docs.length) lastDoc.value = snap.docs[snap.docs.length - 1]
      hasMore.value = snap.docs.length === LIBRARY_PAGE_SIZE
      libraryLoaded.value = true
    } catch (e) {
      console.error('Failed to fetch saved games:', e)
    } finally {
      libraryLoading.value = false
    }
  }

  function resetLibrary() {
    savedGames.value = []
    lastDoc.value = null
    hasMore.value = false
    libraryLoaded.value = false
  }

  function generatePgnHash(pgn) {
    let hash = 0
    for (let i = 0; i < pgn.length; i++) {
      const char = pgn.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash &= hash
    }
    return String(hash)
  }

  async function autoSaveGame() {
    if (!currentUser.value || !selectedGame.value) return
    try {
      const g = selectedGame.value
      const gamesRef = collection(db, `users/${currentUser.value.uid}/games`)
      const pgnHash = generatePgnHash(g.pgn)

      const dupSnap = await getDocs(query(gamesRef, where('pgnHash', '==', pgnHash), limit(1)))
      if (!dupSnap.empty) return

      const created = await addDoc(gamesRef, {
        pgn: g.pgn,
        pgnHash,
        white: g.white,
        black: g.black,
        time_class: g.time_class,
        playedAt: g.date ? g.date.getTime() : null,
        createdAt: serverTimestamp()
      })

      // Add it to the list locally. No need to read the library again.
      if (libraryLoaded.value) {
        savedGames.value = [{
          id: created.id,
          pgn: g.pgn,
          time_class: g.time_class || 'unknown',
          savedAt: Date.now(),
          date: g.date || null,
          white: g.white,
          black: g.black
        }, ...savedGames.value]
      }
    } catch (e) {
      console.error('Auto-save failed:', e)
      saveStatus.value = 'Could not save this game.'
      setTimeout(() => saveStatus.value = '', 2500)
    }
  }

  async function deleteSavedGame(gameId, event) {
    if (event) event.stopPropagation()
    if (!confirm('Delete this game?')) return
    try {
      await deleteDoc(doc(db, `users/${currentUser.value.uid}/games`, gameId))
      savedGames.value = savedGames.value.filter(g => g.id !== gameId)
      if (selectedGame.value?.id === gameId) selectedGame.value = null
    } catch (e) { console.error(e) }
  }

  const pgnText = ref('')
  const fenText = ref('')

  // --- Helper to clean PGNs before chess.js parses them ---
  function cleanPgn(pgn) {
    if (!pgn) return ''
    let cleaned = pgn
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\$\d+/g, ' ')
      .replace(/\s*e\.p\.\s*/g, ' ')

    let prev
    do {
      prev = cleaned
      cleaned = cleaned.replace(/\([^()]*\)/g, ' ')
    } while (cleaned !== prev)

    return cleaned.replace(/\s+/g, ' ').trim()
  }

  function normalizeChessCom(g) {
    return {
      pgn: cleanPgn(g.pgn || ''),
      time_class: g.time_class || 'unknown',
      date: g.end_time ? new Date(g.end_time * 1000) : null,
      white: { username: g.white?.username || 'White', rating: g.white?.rating || 0, result: g.white?.result || 'unknown' },
      black: { username: g.black?.username || 'Black', rating: g.black?.rating || 0, result: g.black?.result || 'unknown' }
    }
  }

  function normalizeLichess(line) {
    const lGame = JSON.parse(line)
    let wRes = 'draw', bRes = 'draw'
    if (lGame.winner === 'white') { wRes = 'win'; bRes = 'lose' }
    else if (lGame.winner === 'black') { wRes = 'lose'; bRes = 'win' }
    const ts = lGame.lastMoveAt || lGame.createdAt
    return {
      pgn: cleanPgn(lGame.pgn || ''),
      time_class: lGame.speed || 'unknown',
      date: ts ? new Date(ts) : null,
      white: { username: lGame.players?.white?.user?.name || 'Anonymous', rating: lGame.players?.white?.rating || 0, result: wRes },
      black: { username: lGame.players?.black?.user?.name || 'Anonymous', rating: lGame.players?.black?.rating || 0, result: bRes }
    }
  }

  function bust(url) {
    return `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`
  }

  async function fetchChessComJson(url) {
    const res = await fetch(bust(url), { cache: 'no-store' })
    if (!res.ok) throw new Error(`Chess.com request failed (${res.status})`)
    return res.json()
  }

  async function fetchChessComRange(user, yr, mo) {
    const paddedMonth = String(mo).padStart(2, '0')
    const data = await fetchChessComJson(`https://api.chess.com/pub/player/${user}/games/${yr}/${paddedMonth}`)
    return (data.games || []).map(normalizeChessCom)
  }

  async function fetchChessComLast(user) {
    const now = new Date()
    let y = now.getUTCFullYear()
    let m = now.getUTCMonth() + 1

    const candidates = [[y, m]]
    m -= 1
    if (m === 0) { m = 12; y -= 1 }
    candidates.push([y, m])

    for (const [yy, mm] of candidates) {
      try {
        const monthGames = await fetchChessComRange(user, yy, mm)
        if (monthGames.length) return [monthGames[monthGames.length - 1]]
      } catch (e) {
        // Month may not exist / no games — try the next candidate.
      }
    }

    const data = await fetchChessComJson(`https://api.chess.com/pub/player/${user}/games/archives`)
    const archives = data.archives || []
    if (!archives.length) throw new Error('No games found for this player.')
    const lastData = await fetchChessComJson(archives[archives.length - 1])
    const monthGames = (lastData.games || []).map(normalizeChessCom)
    if (!monthGames.length) throw new Error('No games found in the latest archive.')
    return [monthGames[monthGames.length - 1]]
  }

  async function fetchLichessRange(user, yr, mo) {
    const startDate = new Date(Date.UTC(yr, mo - 1, 1)).getTime()
    const endDate = new Date(Date.UTC(yr, mo, 1)).getTime()
    const res = await fetch(`https://lichess.org/api/games/user/${user}?since=${startDate}&until=${endDate}&pgnInJson=true`, {
      headers: { 'Accept': 'application/x-ndjson' },
      cache: 'no-store'
    })
    if (!res.ok) throw new Error('Failed to fetch from Lichess')
    const text = await res.text()
    if (!text.trim()) return []
    return text.trim().split('\n').map(normalizeLichess)
  }

  async function fetchLichessLast(user) {
    const res = await fetch(`https://lichess.org/api/games/user/${user}?max=1&pgnInJson=true`, {
      headers: { 'Accept': 'application/x-ndjson' },
      cache: 'no-store'
    })
    if (!res.ok) throw new Error('Failed to fetch from Lichess')
    const text = await res.text()
    if (!text.trim()) throw new Error('No games found for this player.')
    return [normalizeLichess(text.trim().split('\n')[0])]
  }

  function buildGameFromPgn(pgn) {
    const c = new Chess()
    const cleanedPgn = cleanPgn(pgn)

    const extractHeader = (key) => {
      const match = new RegExp(`\\[${key}\\s+"(.*?)"\\]`).exec(pgn)
      return match ? match[1] : ''
    }

    let parsedSuccessfully = false
    try {
      c.loadPgn(cleanedPgn)
      if (c.history().length > 0) parsedSuccessfully = true
    } catch (e) {
      console.warn('Standard loadPgn failed, attempting fallback recovery...', e.message)
    }

    if (parsedSuccessfully) {
      const headers = c.getHeaders?.() || {}
      const whiteName = headers.White || extractHeader('White') || 'White'
      const blackName = headers.Black || extractHeader('Black') || 'Black'
      const whiteElo = headers.WhiteElo || extractHeader('WhiteElo')
      const blackElo = headers.BlackElo || extractHeader('BlackElo')
      const result = headers.Result || extractHeader('Result') || '*'

      return {
        pgn: cleanedPgn,
        time_class: 'unknown',
        date: null,
        white: { username: whiteName, rating: Number(whiteElo) || 0, result: result === '1-0' ? 'win' : (result === '0-1' ? 'lose' : 'draw') },
        black: { username: blackName, rating: Number(blackElo) || 0, result: result === '0-1' ? 'win' : (result === '1-0' ? 'lose' : 'draw') }
      }
    }

    c.reset()
    const movesStr = cleanedPgn.replace(/\[.*?\]/gs, '').replace(/\d+\.(\.\.)?/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)/g, '').trim()
    const moves = movesStr.split(/\s+/).filter(m => m.length > 0)

    let validMovesApplied = 0
    for (let i = 0; i < moves.length; i++) {
      const move = moves[i]
      if (!move) continue
      try {
        c.move(move)
        validMovesApplied++
      } catch (err) {
        const fenParts = c.fen().split(' ')
        fenParts[1] = fenParts[1] === 'w' ? 'b' : 'w'
        fenParts[3] = '-'
        const newFen = fenParts.join(' ')

        try {
          const tempBoard = new Chess(newFen)
          tempBoard.move(move)
          c.load(newFen)
          c.move(move)
          validMovesApplied++
        } catch (err2) {
          console.error(`Skipped unrecoverable invalid move: ${move}`)
          break
        }
      }
    }

    if (validMovesApplied === 0) throw new Error('No valid moves found in that PGN. Please check the format.')

    const whiteName = extractHeader('White') || 'White'
    const blackName = extractHeader('Black') || 'Black'
    const whiteElo = extractHeader('WhiteElo')
    const blackElo = extractHeader('BlackElo')
    const result = extractHeader('Result') || '*'

    const cleanMovesPgn = c.pgn()
    const headerStr = `[White "${whiteName}"]\n[Black "${blackName}"]\n[Result "${result}"]${whiteElo ? `\n[WhiteElo "${whiteElo}"]` : ''}${blackElo ? `\n[BlackElo "${blackElo}"]` : ''}`
    const finalPgn = `${headerStr}\n\n${cleanMovesPgn} ${result}`.trim()

    return {
      pgn: finalPgn,
      time_class: 'unknown',
      date: null,
      white: { username: whiteName, rating: Number(whiteElo) || 0, result: result === '1-0' ? 'win' : (result === '0-1' ? 'lose' : 'draw') },
      black: { username: blackName, rating: Number(blackElo) || 0, result: result === '0-1' ? 'win' : (result === '1-0' ? 'lose' : 'draw') }
    }
  }

  function validateFen(fen) {
    const c = new Chess()
    try { c.load(fen) } catch (e) { throw new Error('Could not read that FEN.') }
    return fen
  }

  // --- Month browser: load games for the chosen month ---
  let requestId = 0

  async function loadMonth() {
    if (!username.value) return
    const id = ++requestId
    loading.value = true
    error.value = null
    info.value = null
    showChessComDelayWarning.value = false
    games.value = []
    selectedGame.value = null
    tcFilter.value = 'all'
    try {
      const fetched = importSite.value === 'chess.com'
        ? await fetchChessComRange(username.value, periodYear.value, periodMonth.value)
        : await fetchLichessRange(username.value, periodYear.value, periodMonth.value)
      if (id !== requestId) return
      games.value = [...fetched].sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0))
      if (games.value.length === 0) {
        error.value = `No games found for ${monthLabel.value} ${periodYear.value}.`
      }
    } catch (e) {
      if (id !== requestId) return
      error.value = e.message
      console.error(e)
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  function shiftMonth(delta) {
    if (delta < 0 && !canGoPrevMonth.value) return
    if (delta > 0 && !canGoNextMonth.value) return
    let m = periodMonth.value + delta
    let y = periodYear.value
    if (m < 1) { m = 12; y -= 1 }
    if (m > 12) { m = 1; y += 1 }
    if (y < MIN_YEAR || y > NOW_YEAR) return
    if (y === NOW_YEAR && m > NOW_MONTH) return
    periodYear.value = y
    periodMonth.value = m
    loadMonth()
  }

  function shiftYear(delta) {
    const y = periodYear.value + delta
    if (y < MIN_YEAR || y > NOW_YEAR) return
    periodYear.value = y
    if (y === NOW_YEAR && periodMonth.value > NOW_MONTH) periodMonth.value = NOW_MONTH
    loadMonth()
  }

  // Arrow keys: ← → change month, ↑ ↓ change year (only in month mode, and not while typing)
  function onArrowKey(e) {
    if (!isOnlineSource.value || importMode.value !== 'range') return
    const tag = e.target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if (e.key === 'ArrowLeft') { e.preventDefault(); shiftMonth(-1) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); shiftMonth(1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); shiftYear(1) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); shiftYear(-1) }
  }

  // Wait a moment after typing a username before searching
  let usernameTimer = null
  watch(username, () => {
    if (importMode.value !== 'range' || !isOnlineSource.value) return
    clearTimeout(usernameTimer)
    usernameTimer = setTimeout(loadMonth, 700)
  })

  // Switching modes clears the old list. Month mode loads right away.
  watch(importMode, (mode) => {
    requestId++
    games.value = []
    selectedGame.value = null
    error.value = null
    info.value = null
    loading.value = false
    if (mode === 'range') loadMonth()
  })

  // Switching source clears the old list. The library loads only when you open it.
  watch(importSite, (site) => {
    tcFilter.value = 'all'
    opponentSearch.value = ''
    error.value = null
    info.value = null
    showChessComDelayWarning.value = false
    requestId++
    loading.value = false
    games.value = []
    selectedGame.value = null
    if (site === 'library' && currentUser.value && !libraryLoaded.value) fetchSavedGames()
    if ((site === 'chess.com' || site === 'lichess') && importMode.value === 'range') loadMonth()
  })

  onMounted(() => {
    onAuthStateChanged(auth, (user) => {
      currentUser.value = user
      resetLibrary()
      if (user && isLibrary.value) fetchSavedGames()
    })
    window.addEventListener('keydown', onArrowKey)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onArrowKey)
    clearTimeout(usernameTimer)
  })

  async function chessImport() {
    loading.value = true
    error.value = null
    info.value = null
    showChessComDelayWarning.value = false
    games.value = []
    selectedGame.value = null
    tcFilter.value = 'all'
    opponentSearch.value = ''
    try {
      if (importSite.value === 'pgn') {
        if (!pgnText.value.trim()) throw new Error('Paste a PGN first.')
        const game = buildGameFromPgn(pgnText.value.trim())
        games.value = [game]
        selectGame(game)
        return
      }
      if (importSite.value === 'fen') {
        if (!fenText.value.trim()) throw new Error('Paste a FEN first.')
        const fen = validateFen(fenText.value.trim())
        router.push({ path: '/', query: { fen } })
        return
      }
      if (!username.value) throw new Error('Enter a username first.')

      const lastGames = importSite.value === 'chess.com'
        ? await fetchChessComLast(username.value)
        : await fetchLichessLast(username.value)
      games.value = lastGames

      if (importSite.value === 'chess.com') {
        const lastDate = lastGames[0]?.date
        const ageMin = lastDate ? (Date.now() - lastDate.getTime()) / 60000 : Infinity
        if (ageMin > 1) {
          showChessComDelayWarning.value = true
          info.value = "Chess.com saves games in its public data for up to an hour. Your latest game may not show up yet."
        }
      }

      if (lastGames.length) selectGame(lastGames[0])

      if (games.value.length === 0) {
        error.value = 'No games found for that search.'
      }
    } catch (e) {
      error.value = e.message
      console.error(e)
    } finally {
      loading.value = false
    }
  }

  function isSelected(game) {
    if (!selectedGame.value) return false
    if (selectedGame.value === game) return true
    return !!game.id && selectedGame.value.id === game.id
  }

  function selectGame(game) {
    if (game && game.pgn) {
      game.pgn = cleanPgn(game.pgn)
    }

    selectedGame.value = game
    gameUci.value = convertPgnToUci(game.pgn)
    reviewMoves.value = gameUci.value
    reviewIndex.value = 0
    chess.reset()

    const tempChess = new Chess()
    moveslist.value = gameUci.value.map(uci => {
      const m = tempChess.move({ from: uci.substring(0, 2), to: uci.substring(2, 4), promotion: uci[4] })
      return m ? m.san : uci
    })
  }

  function convertPgnToUci(pgn) {
    const cleanedPgn = cleanPgn(pgn)
    if (!cleanedPgn) return []
    const c = new Chess()
    try {
      c.loadPgn(cleanedPgn)
    } catch (e) {
      console.error('convertPgnToUci PGN parse error:', e)
      return []
    }
    return c.history({ verbose: true }).map(move => {
      let uci = move.from + move.to
      if (move.promotion) uci += move.promotion
      return uci
    })
  }

  function formatDate(game) {
    if (!game?.date || isNaN(game.date.getTime())) return ''
    const d = game.date
    const sameYear = d.getFullYear() === new Date().getFullYear()
    return d.toLocaleDateString(undefined, sameYear
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: '2-digit' })
  }

  const LOSS_RESULTS = ['resigned', 'checkmated', 'abandoned', 'lose', 'timeout', 'kingofthehill', 'threecheck', 'bughousepartnerlose']

  function formatResult(game) {
    const myUsername = (username.value || '').trim().toLowerCase()
    const whiteUsername = (game.white?.username || '').toLowerCase()
    const blackUsername = (game.black?.username || '').toLowerCase()

    const matched = myUsername && (whiteUsername === myUsername || blackUsername === myUsername)
    const isWhite = matched ? whiteUsername === myUsername : true

    const me = isWhite ? (game.white || {}) : (game.black || {})
    const opponent = isWhite ? (game.black || {}) : (game.white || {})

    let result = '½-½'
    let outcome = 'draw'
    if (me.result === 'win') {
      result = isWhite ? '1-0' : '0-1'
      outcome = 'win'
    } else if (LOSS_RESULTS.includes(me.result)) {
      result = isWhite ? '0-1' : '1-0'
      outcome = 'loss'
    }

    return {
      opponent: opponent.username || 'Unknown',
      result,
      outcome,
      myColor: isWhite ? 'White' : 'Black',
      myRating: me.rating || 0,
      oppRating: opponent.rating || 0
    }
  }

  async function analyseGame() {
    if (!selectedGame.value || gameUci.value.length === 0) return

    if (currentUser.value) {
      saveStatus.value = 'Saving to library…'
      await autoSaveGame()
      saveStatus.value = 'Saved to library ✓'
      setTimeout(() => saveStatus.value = '', 2500)
    }

    const moveString = gameUci.value.join('-')

    const myUsername = (username.value || '').trim().toLowerCase()
    const whiteUsername = (selectedGame.value.white?.username || '').toLowerCase()
    const blackUsername = (selectedGame.value.black?.username || '').toLowerCase()
    const matched = myUsername && (whiteUsername === myUsername || blackUsername === myUsername)
    const myColor = matched ? (whiteUsername === myUsername ? 'white' : 'black') : 'white'

    router.push({
      path: '/',
      query: {
        moves: moveString,
        white: selectedGame.value.white.username,
        black: selectedGame.value.black.username,
        whiteRating: selectedGame.value.white.rating,
        blackRating: selectedGame.value.black.rating,
        pgn: selectedGame.value.pgn,
        myColor
      }
    })
  }
</script>
<template>
  <div class="page-layout">
    <Title/>

    <main class="import">
      <section class="intake">
        <nav class="tabs" role="tablist" aria-label="Game source">
          <button v-for="s in sources" :key="s.value" type="button" role="tab"
            :class="{ on: importSite === s.value }" :aria-selected="importSite === s.value"
            @click="importSite = s.value">{{ s.label }}</button>
        </nav>

        <div class="intake-body">
          <template v-if="isOnlineSource">
            <div class="row">
              <input v-model.trim="username" class="field grow" placeholder="Username" aria-label="Username"
                autocomplete="off" spellcheck="false"
                @keyup.enter="importMode === 'range' ? loadMonth() : chessImport()" />
              <button v-if="importMode === 'last'" class="btn" :disabled="loading" @click="chessImport">
                {{ loading ? 'Loading…' : 'Get game' }}
              </button>
            </div>

            <div class="row spread">
              <div class="seg">
                <button type="button" :class="{ on: importMode === 'last' }" @click="importMode = 'last'">Latest game</button>
                <button type="button" :class="{ on: importMode === 'range' }" @click="importMode = 'range'">By month</button>
              </div>

              <div v-if="importMode === 'range'" class="period">
                <button type="button" :disabled="!canGoPrevMonth || loading" aria-label="Previous month" title="Previous month (←)" @click="shiftMonth(-1)">‹</button>
                <b>{{ monthLabel }}</b>
                <button type="button" :disabled="!canGoNextMonth || loading" aria-label="Next month" title="Next month (→)" @click="shiftMonth(1)">›</button>
                <span class="sep"></span>
                <button type="button" :disabled="!canGoPrevYear || loading" aria-label="Previous year" title="Previous year (↓)" @click="shiftYear(-1)">‹</button>
                <b>{{ periodYear }}</b>
                <button type="button" :disabled="!canGoNextYear || loading" aria-label="Next year" title="Next year (↑)" @click="shiftYear(1)">›</button>
              </div>
            </div>
          </template>

          <template v-else-if="importSite === 'pgn'">
            <textarea v-model="pgnText" class="field" rows="6" aria-label="PGN" placeholder="Paste your PGN here"></textarea>
            <div class="row end">
              <button class="btn" :disabled="loading" @click="chessImport">{{ loading ? 'Reading…' : 'Load game' }}</button>
            </div>
          </template>

          <div v-else-if="importSite === 'fen'" class="row">
            <input v-model="fenText" class="field grow" placeholder="Paste a FEN position" aria-label="FEN" spellcheck="false" @keyup.enter="chessImport" />
            <button class="btn" :disabled="loading" @click="chessImport">Open board</button>
          </div>

          <p v-else-if="!currentUser" class="note">Log in at the top right to see your saved games.</p>
          <p v-else-if="libraryLoading && !savedGames.length" class="note">Loading your games…</p>
          <p v-else-if="libraryLoaded && !savedGames.length" class="note">No saved games yet. Analyse a game and it will show up here.</p>

          <p v-if="error" class="note bad">{{ error }}</p>
          <p v-if="info" class="note">
            {{ info }}
            <button v-if="showChessComDelayWarning" type="button" class="text-action" @click="importSite = 'pgn'">Paste a PGN instead</button>
          </p>
          <p v-if="saveStatus" class="note ok">{{ saveStatus }}</p>
        </div>
      </section>

      <section v-if="activeSource.length" class="results">
        <div v-if="timeControlTabs.length > 2" class="chips">
          <button v-for="tab in timeControlTabs" :key="tab.value" type="button"
            :class="{ on: tcFilter === tab.value }" @click="tcFilter = tab.value">
            {{ tab.label }} <small>{{ tab.count }}</small>
          </button>
        </div>

        <div class="games-panel">
          <header class="games-head">
            <span class="record">
              <b class="w">{{ overallStats.w }}</b> won
              <b class="l">{{ overallStats.l }}</b> lost
              <b class="d">{{ overallStats.d }}</b> drawn
              <small>· {{ countLabel }}</small>
            </span>
            <input v-if="activeSource.length > 1" v-model="opponentSearch" type="search" class="field small"
              placeholder="Find a player" aria-label="Find a player" spellcheck="false" />
          </header>

          <ul class="games">
            <li v-for="r in rows" :key="r.key" role="button" tabindex="0"
              @click="selectGame(r.game); analyseGame()"
              @keydown.enter.prevent="selectGame(r.game); analyseGame()">
              <span class="piece" :class="r.myColor.toLowerCase()" :title="'You played ' + r.myColor">{{ r.myColor === 'White' ? '♔' : '♚' }}</span>

              <span class="who">
                <span class="name"><b>{{ r.opponent }}</b> <small>{{ r.oppRating || '—' }}</small></span>
                <small class="meta">{{ TC_LABELS[tcKey(r.game)] }}<template v-if="formatDate(r.game)"> · {{ formatDate(r.game) }}</template></small>
              </span>

              <span class="score">{{ r.result }}</span>
              <span class="tag" :class="r.outcome">{{ r.outcome === 'win' ? 'Won' : r.outcome === 'loss' ? 'Lost' : 'Draw' }}</span>

              <button v-if="r.game.id" type="button" class="del" aria-label="Delete game" title="Delete game"
                @click.stop="deleteSavedGame(r.game.id, $event)">×</button>
              <span v-else class="del-spacer"></span>
            </li>
          </ul>

          <p v-if="!rows.length" class="note pad">No games match. Try another name or filter.</p>
          <button v-if="isLibrary && hasMore" type="button" class="more" :disabled="libraryLoading" @click="fetchSavedGames(true)">
            {{ libraryLoading ? 'Loading…' : 'Show more games' }}
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
  .page-layout {
    --ink: var(--text-main, #eeeae0);
    --ink-soft: rgba(238, 234, 224, 0.7);
    --ink-faint: rgba(238, 234, 224, 0.45);
    --line: rgba(255, 255, 255, 0.07);
    --line-strong: rgba(255, 255, 255, 0.15);
    --panel: var(--panel-1, #22211e);
    --gold: var(--text-highlight, #e5b85c);
    --win: #9bc77c;
    --loss: #d98a80;
    --draw: #d4b77a;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    align-content: start;
    align-items: start;
    min-height: 100dvh;
    width: 100%;
    max-width: 100vw;
    overflow-x: hidden;
    color: var(--ink);
    box-sizing: border-box;
  }

  @media (min-width: 768px) {
    .page-layout {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-rows: auto;
      align-items: start;
    }
  }

  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  button:disabled { opacity: 0.35; cursor: default; }
  :focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  small { color: var(--ink-faint); }
  .note { margin: 0; color: var(--ink-soft); font-size: 0.9rem; line-height: 1.4; }
  .note.bad { color: var(--loss); }
  .note.ok { color: var(--win); }
  .note.pad { padding: 1.25rem; text-align: center; }

  .text-action {
    color: var(--gold);
    font-size: 0.88rem;
    font-weight: 600;
    transition: color 0.15s ease;
  }
  .text-action:hover:not(:disabled) { color: #f5d98a; }

  /* ---------- Page ---------- */
  .import {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
    width: 100%;
    max-width: 52rem;
    padding: 0.75rem clamp(0.75rem, 2.5vw, 2.25rem) clamp(1.25rem, 3vw, 2.25rem);
    margin: 0;
    box-sizing: border-box;
    align-self: start;
  }

  @media (min-width: 768px) {
    .import {
      gap: 1.25rem;
      padding: clamp(1rem, 2.5vw, 2.25rem);
    }
  }

  /* ---------- Intake card ---------- */
  .intake {
    width: 100%;
    min-width: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    overflow: hidden;
  }

  .tabs {
    display: flex;
    gap: 0.25rem;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding: 0.4rem;
    background: rgba(0, 0, 0, 0.18);
    border-bottom: 1px solid var(--line);
  }
  .tabs::-webkit-scrollbar { display: none; }
  .tabs button {
    flex: 1 0 auto;
    padding: 0.55rem 0.85rem;
    border-radius: 9px;
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--ink-faint);
    white-space: nowrap;
    transition: color 0.15s ease, background 0.15s ease;
  }
  .tabs button:hover { color: var(--ink-soft); background: rgba(255, 255, 255, 0.04); }
  .tabs .on { background: rgba(255, 255, 255, 0.1); color: var(--ink); }

  .intake-body {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1rem;
  }

  @media (min-width: 641px) {
    .intake-body { padding: 1.25rem; gap: 0.9rem; }
  }

  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; min-width: 0; }
  .row.spread { justify-content: space-between; }
  .row.end { justify-content: flex-end; }

  .field {
    box-sizing: border-box;
    font: inherit;
    font-size: 1rem; /* 16px prevents iOS auto-zoom on focus */
    color: var(--ink);
    padding: 0.65rem 0.85rem;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: rgba(0, 0, 0, 0.25);
    transition: border-color 0.15s ease;
    max-width: 100%;
  }
  .field::placeholder { color: var(--ink-faint); }
  .field:focus { outline: none; border-color: var(--line-strong); }
  .field.grow { flex: 1 1 12rem; min-width: 0; }
  .field.small { padding: 0.45rem 0.75rem; font-size: 0.9rem; width: 12rem; max-width: 100%; }
  textarea.field { width: 100%; resize: vertical; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; line-height: 1.55; }

  .btn {
    padding: 0.65rem 1.25rem;
    border-radius: 10px;
    background: var(--btn-active, #4a5a32);
    color: #f5f5dc;
    font-weight: 700;
    font-size: 0.9rem;
    white-space: nowrap;
    transition: background 0.15s ease, transform 0.1s ease;
  }
  .btn:hover:not(:disabled) { background: var(--btn-idle, #5d7140); }
  .btn:active:not(:disabled) { transform: translateY(1px); }

  .seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: rgba(0, 0, 0, 0.25); }
  .seg button {
    padding: 0.4rem 0.85rem;
    border-radius: 8px;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--ink-faint);
    white-space: nowrap;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .seg button:hover { color: var(--ink-soft); }
  .seg .on { background: rgba(255, 255, 255, 0.1); color: var(--ink); }

  .period { display: flex; align-items: center; gap: 0.25rem; font-size: 0.88rem; }
  .period b { min-width: 4.2rem; text-align: center; font-weight: 600; }
  .period button {
    width: 2rem;
    height: 2rem;
    border-radius: 8px;
    font-size: 1.2rem;
    line-height: 1;
    color: var(--ink-soft);
    transition: background 0.15s ease;
  }
  .period button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.07); color: var(--ink); }
  .period .sep { width: 0.5rem; }

  /* ---------- Results ---------- */
  .results { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; min-width: 0; }

  .chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .chips button {
    padding: 0.32rem 0.7rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--ink-faint);
    background: rgba(255, 255, 255, 0.04);
    transition: color 0.15s ease, background 0.15s ease;
  }
  .chips button:hover { color: var(--ink-soft); }
  .chips button.on { color: var(--ink); background: rgba(255, 255, 255, 0.1); }
  .chips small { margin-left: 0.25rem; opacity: 0.7; }

  .games-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    width: 100%;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    overflow: hidden;
  }

  .games-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    padding: 0.85rem 1rem;
    border-bottom: 1px solid var(--line);
    font-size: 0.88rem;
    color: var(--ink-soft);
  }
  .record b { font-weight: 700; margin: 0 0.15rem; }
  .record .w { color: var(--win); }
  .record .l { color: var(--loss); }
  .record .d { color: var(--draw); }
  .record small { margin-left: 0.25rem; }

  .games {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 60vh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
  }

  .games li {
    display: grid;
    grid-template-columns: 1.8rem minmax(0, 1fr) 3.4rem 4.8rem 1.4rem;
    align-items: center;
    gap: 1rem;
    min-height: 4.2rem;
    padding: 0.75rem 1.1rem;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background 0.12s ease;
  }
  .games li:last-child { border-bottom: 0; }
  .games li:hover { background: rgba(255, 255, 255, 0.04); }
  .games li:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }

  .piece {
    font-size: 1.8rem;
    line-height: 1;
    text-align: center;
    color: var(--ink);
    transition: transform 0.15s ease;
  }
  .piece.black { color: var(--ink-soft); }
  .games li:hover .piece { transform: rotate(-8deg); }

  .who { min-width: 0; display: flex; flex-direction: column; gap: 0.2rem; }
  .name { display: flex; align-items: baseline; gap: 0.45rem; min-width: 0; }
  .name b { font-size: 0.96rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name small { font-size: 0.78rem; flex: none; }
  .meta { font-size: 0.76rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .score {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.84rem;
    color: var(--ink-soft);
    text-align: center;
  }

  .tag {
    justify-self: end;
    padding: 0.22rem 0.65rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.08);
    color: var(--ink-soft);
    white-space: nowrap;
  }
  .tag.win { background: rgba(155, 199, 124, 0.18); color: var(--win); }
  .tag.loss { background: rgba(217, 138, 128, 0.16); color: var(--loss); }
  .tag.draw { background: rgba(212, 183, 122, 0.15); color: var(--draw); }

  .del {
    font-size: 1.25rem;
    line-height: 1;
    color: var(--ink-faint);
    opacity: 0;
    padding: 0.25rem;
    transition: opacity 0.15s ease, color 0.15s ease;
  }
  .games li:hover .del, .games li:focus-within .del { opacity: 1; }
  .del:hover { color: var(--loss); }
  @media (hover: none) { .del { opacity: 1; } }

  .more {
    padding: 0.85rem;
    border-top: 1px solid var(--line);
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--gold);
    transition: background 0.15s ease, color 0.15s ease;
  }
  .more:hover:not(:disabled) { background: rgba(255, 255, 255, 0.03); color: #f5d98a; }

  /* Phones: clean, full-width, zero overflow */
  @media (max-width: 640px) {
    .row.spread {
      flex-direction: column;
      align-items: stretch;
    }
    .seg {
      width: 100%;
    }
    .seg button {
      flex: 1;
      text-align: center;
    }
    .period {
      justify-content: center;
      width: 100%;
    }
    .field.small {
      width: 100%;
    }
    .games-head {
      flex-direction: column;
      align-items: stretch;
    }
    .games li {
      grid-template-columns: 1.6rem minmax(0, 1fr) auto auto;
      gap: 0.6rem;
      padding: 0.7rem 0.85rem;
    }
    .score, .del-spacer {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .piece, .games li, .btn, .tabs button, .seg button, .text-action, .more { transition: none; }
  }
</style>
