let sf = null
let analysisId = 0
let currentResolve = null
let currentMultiPV = 1

// Opponent's last move was this bad, so a weak reply counts as a miss
const MISS_AFTER = ['mistake', 'blunder']

// ---- Engine state -----------------------------------------------------
let searching = false          // true between "go" and "bestmove"
let activeHandler = null       // receives messages for the current search only
let idleWaiters = []
let stopPromise = null
let restartPromise = null
const STOP_TIMEOUT_MS = 1500

// Old eval cache is gone; clean up what it left in localStorage
try { localStorage.removeItem('chesserly_localEvalCache') } catch (e) {}

const STARTPOS_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

// ---- Worker lifecycle ---------------------------------------------------
function notifyIdle() {
    const waiters = idleWaiters
    idleWaiters = []
    for (const fn of waiters) fn()
}

function handleEngineMessage(e) {
    const msg = typeof e.data === 'string' ? e.data : ''
    if (!msg) return
    if (msg.startsWith('bestmove')) {
        // Only ever one outstanding "go", so this bestmove always belongs to it
        const handler = activeHandler
        activeHandler = null
        searching = false
        if (handler) handler(msg)
        notifyIdle()
        return
    }
    if (activeHandler) activeHandler(msg)
}

function createWorker() {
    return new Promise((resolve) => {
        if (sf) {
            try { sf.terminate() } catch (e) {}
        }
        searching = false
        activeHandler = null
        currentMultiPV = 1

        const worker = new Worker('/stockfish/stockfish-17.1-lite-single.js')
        sf = worker
        worker.addEventListener('message', handleEngineMessage)

        const onMessage = (e) => {
            const msg = e.data
            if (msg === 'uciok') {
                worker.postMessage('setoption name MultiPV value 1')
                worker.postMessage('setoption name Hash value 8')
                worker.postMessage('ucinewgame')
                worker.postMessage('isready')
            }
            if (msg === 'readyok') {
                worker.removeEventListener('message', onMessage)
                resolve()
            }
        }
        worker.addEventListener('message', onMessage)
        worker.postMessage('uci')
    })
}

function restartEngine() {
    if (restartPromise) return restartPromise
    restartPromise = (async () => {
        if (currentResolve) {
            const r = currentResolve
            currentResolve = null
            r(null)
        }
        await createWorker()
        notifyIdle()
    })().finally(() => { restartPromise = null })
    return restartPromise
}

// Resolves once no search is running. If Stockfish ignores "stop", restart it.
function stopSearch() {
    if (restartPromise) return restartPromise
    if (!searching) return Promise.resolve()
    if (stopPromise) return stopPromise

    stopPromise = new Promise((resolve) => {
        let done = false
        let timer = null
        const finish = () => {
            if (done) return
            done = true
            clearTimeout(timer)
            resolve()
        }
        idleWaiters.push(finish)
        sf.postMessage('stop')
        timer = setTimeout(async () => {
            if (done) return
            console.warn('Engine did not stop in time, restarting it')
            await restartEngine()
            finish()
        }, STOP_TIMEOUT_MS)
    }).finally(() => { stopPromise = null })

    return stopPromise
}

export async function startEngine() {
    const bookPromise = loadOpeningBook()
    await createWorker()
    await bookPromise
}

export function cancelAnalysis() {
    analysisId++
    activeHandler = null            // no more updates from the old search
    if (currentResolve) {
        const r = currentResolve
        currentResolve = null
        r(null)
    }
    return stopSearch()
}

// ---- Local Opening Book -----------------------------------------------
let openingBookMap = new Map()
let openingBookLoaded = false

export async function loadOpeningBook(url = '/book/openings.json') {
    if (openingBookLoaded) return
    try {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const data = await response.json()
        openingBookMap = new Map()
        if (Array.isArray(data)) {
            for (const line of data) {
                if (!Array.isArray(line)) continue

                let prefix = ""
                for (let i = 0; i < line.length; i++) {
                    const mv = line[i]
                    if (!openingBookMap.has(prefix)) openingBookMap.set(prefix, new Set())
                    openingBookMap.get(prefix).add(mv)
                    prefix = prefix === "" ? mv : `${prefix},${mv}`
                }
            }
        } else if (data && typeof data === 'object') {
            for (const [key, moves] of Object.entries(data)) {
                if (Array.isArray(moves)) openingBookMap.set(key, new Set(moves))
            }
        }
        openingBookLoaded = true
    } catch (error) {
        console.warn('Failed to load opening book:', error)
        openingBookMap = new Map()
        openingBookLoaded = true
    }
}

export function isOpeningBookLoaded() {
    return openingBookLoaded && openingBookMap.size > 0
}

// ---- Book Move Lookup (Local) -----------------------------------------
function isBookMove(movesList, move, hasCustomRoot = false) {
    if (hasCustomRoot) return false
    if (!openingBookLoaded || openingBookMap.size === 0) return false
    const key = movesList.join(',')
    const bookMoves = openingBookMap.get(key)
    if (!bookMoves) return false
    return bookMoves.has(move)
}

const CASTLING_UCI_960_TO_STANDARD = {
    'e1h1': 'e1g1',
    'e1a1': 'e1c1',
    'e8h8': 'e8g8',
    'e8a8': 'e8c8',
}

function normalizeCastlingUci(uci) {
    return CASTLING_UCI_960_TO_STANDARD[uci] ?? uci
}

function normalizeLine(line) {
    return line.map(normalizeCastlingUci)
}

// ---- Sacrifice Detection (Static Exchange Evaluation) -------------------
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const ATTACKER_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 2 }

function parseFenBoard(fen) {
    return fen.split(' ')[0].split('/').map((row) => {
        const cells = []
        for (const ch of row) {
            if (/\d/.test(ch)) {
                for (let i = 0; i < Number(ch); i++) cells.push(null)
            } else {
                cells.push({
                    type: ch.toLowerCase(),
                    color: ch === ch.toUpperCase() ? 'w' : 'b'
                })
            }
        }
        return cells
    })
}

function squareToIndices(square) {
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0)
    const rank = Number(square[1])
    return { rankIndex: 8 - rank, file }
}

const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
]

const SLIDING_DIRECTIONS = {
    b: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
    r: [[-1, 0], [1, 0], [0, -1], [0, 1]],
    q: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
}

function pieceAttacksSquare(board, fromRank, fromFile, toRank, toFile, piece) {
    const dr = toRank - fromRank
    const df = toFile - fromFile
    if (piece.type === 'k') return Math.abs(dr) <= 1 && Math.abs(df) <= 1 && (dr !== 0 || df !== 0)
    if (piece.type === 'n') return KNIGHT_OFFSETS.some(([or, of]) => or === dr && of === df)
    if (piece.type === 'p') {
        const dir = piece.color === 'w' ? -1 : 1
        return dr === dir && Math.abs(df) === 1
    }
    if (SLIDING_DIRECTIONS[piece.type]) {
        for (const [dR, dF] of SLIDING_DIRECTIONS[piece.type]) {
            let r = fromRank + dR, f = fromFile + dF
            while (r >= 0 && r < 8 && f >= 0 && f < 8) {
                if (r === toRank && f === toFile) return true
                if (board[r][f]) break
                r += dR
                f += dF
            }
        }
    }
    return false
}

function findAttackers(board, targetRank, targetFile, attackerColor, excludeSquare = null) {
    const attackers = []
    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            if (excludeSquare && r === excludeSquare.rankIndex && f === excludeSquare.file) continue
            const piece = board[r][f]
            if (!piece || piece.color !== attackerColor || !ATTACKER_VALUES[piece.type]) continue
            if (pieceAttacksSquare(board, r, f, targetRank, targetFile, piece)) {
                attackers.push({ value: ATTACKER_VALUES[piece.type], type: piece.type })
            }
        }
    }
    return attackers
}

function resolveExchange(targetValue, attackerValues, defenderValues) {
    if (attackerValues.length === 0) return 0
    const [attackerValue, ...restAttackers] = attackerValues
    let value = targetValue
    if (defenderValues.length > 0) {
        value -= resolveExchange(attackerValue, defenderValues, restAttackers)
    }
    return Math.max(0, value)
}

function isSacrifice(beforeFen, afterFen, move) {
    if (!afterFen || !move) return false
    const board = parseFenBoard(afterFen)
    const { rankIndex, file } = squareToIndices(move.slice(2, 4))
    const piece = board[rankIndex][file]
    if (!piece || !PIECE_VALUES[piece.type] || piece.type === 'p') return false
    let capturedValue = 0
    if (beforeFen) {
        const beforeBoard = parseFenBoard(beforeFen)
        const targetPiece = beforeBoard[rankIndex][file]
        if (targetPiece && PIECE_VALUES[targetPiece.type]) capturedValue = PIECE_VALUES[targetPiece.type]
    }
    const opponentColor = piece.color === 'w' ? 'b' : 'w'
    let attackers = findAttackers(board, rankIndex, file, opponentColor)
    if (attackers.length === 0) return false
    const defenders = findAttackers(board, rankIndex, file, piece.color, { rankIndex, file })
    if (defenders.length > 0) {
        attackers = attackers.filter(a => a.type !== 'k')
        if (attackers.length === 0) return false
    }
    attackers.sort((a, b) => a.value - b.value)
    defenders.sort((a, b) => a.value - b.value)
    const opponentBestResponse = resolveExchange(
        PIECE_VALUES[piece.type],
        attackers.map(a => a.value),
        defenders.map(d => d.value)
    )
    return (capturedValue - opponentBestResponse) < 0
}

function isHangingCapture(beforeFen, move) {
    if (!beforeFen || !move) return false
    const board = parseFenBoard(beforeFen)
    const { rankIndex, file } = squareToIndices(move.slice(2, 4))
    const capturedPiece = board[rankIndex][file]
    if (!capturedPiece || !PIECE_VALUES[capturedPiece.type]) return false
    const defenders = findAttackers(board, rankIndex, file, capturedPiece.color)
    return defenders.length === 0
}

// ---- Engine Search ------------------------------------------------------
// Returns null if this analysis was cancelled / superseded (myId is stale).
async function analyzePosition(moves, depth, onUpdate = null, multiPV = 1, rootFen = null, myId = analysisId) {
    // Make sure the previous search is fully finished before sending "go"
    await stopSearch()
    if (analysisId !== myId) return null

    const effectiveRoot = (rootFen && rootFen !== STARTPOS_FEN) ? rootFen : null

    return new Promise((resolve) => {
        currentResolve = resolve
        let topMoves = [], evaluation = null
        const rootSideIsWhite = effectiveRoot ? effectiveRoot.split(' ')[1] !== 'b' : true
        const isBlackToMove = rootSideIsWhite ? (moves.length % 2 === 1) : (moves.length % 2 === 0)

        activeHandler = (msg) => {
            if (analysisId !== myId) return

            if (msg.startsWith("bestmove")) {
                currentResolve = null
                resolve({ evaluation, topMoves, currentDepth: depth })
                return
            }

            if (msg.includes("score")) {
                const mp = msg.match(/multipv (\d+)/)
                const depthMatch = msg.match(/\bdepth (\d+)\b/)
                const cp = msg.match(/score cp (-?\d+)/)
                const mate = msg.match(/score mate (-?\d+)/)

                let score = cp ? { type: "cp", value: parseInt(cp[1]) } : mate ? { type: "mate", value: parseInt(mate[1]) } : null

                if (score) {
                    if (isBlackToMove) score.value = -score.value
                    score.Centipawn = score.type === "cp" ? score.value : null
                    score.Mate = score.type === "mate" ? score.value : null

                    if (!mp || mp[1] === "1") evaluation = score

                    if (msg.includes("pv")) {
                        const pv = msg.match(/ pv (.+)/)
                        if (pv) {
                            const info = {
                                Move: pv[1].split(" ")[0],
                                Centipawn: score.Centipawn,
                                Mate: score.Mate,
                                score,
                                line: pv[1].split(" ")
                            }
                            if (mp) topMoves[parseInt(mp[1]) - 1] = info
                            else topMoves[0] = info
                        }
                    }

                    const mpNum = mp ? parseInt(mp[1]) : 1
                    const currentDepth = depthMatch ? parseInt(depthMatch[1]) : 0
                    const isLastLine = mpNum === multiPV
                    const hasOnlyOneLine = mpNum === 1 && topMoves.length < 2 && multiPV >= 2
                    const hasOnlyTwoLines = mpNum === 2 && topMoves.length < 3 && multiPV >= 3

                    if (onUpdate && evaluation && currentDepth >= 10 && (isLastLine || hasOnlyOneLine || hasOnlyTwoLines)) {
                        onUpdate({ evaluation: { ...evaluation }, topMoves: [...topMoves], currentDepth })
                    }
                }
            }
        }

        if (currentMultiPV !== multiPV) {
            sf.postMessage(`setoption name MultiPV value ${multiPV}`)
            currentMultiPV = multiPV
        }
        const posCommand = effectiveRoot ?
            (moves.length > 0 ? `position fen ${effectiveRoot} moves ${moves.join(" ")}` : `position fen ${effectiveRoot}`) :
            (moves.length > 0 ? `position startpos moves ${moves.join(" ")}` : "position startpos")
        searching = true
        sf.postMessage(posCommand)
        sf.postMessage(`go depth ${depth}`)
    })
}

// ---- Classification (expected points) -----------------------------------
// Score is always from White's point of view. These helpers turn it into
// the mover's point of view.
const WIN_CURVE_K = 0.00368208 // Lichess win-chance curve (chess.com's is not public)

// Points lost (0 to 1) limits. Change these to tune.
// "best" is not here: it is only given when the move is the engine's top choice.
const LIMIT_EXCELLENT = 0.02
const LIMIT_GOOD = 0.05
const LIMIT_INACCURACY = 0.10
const LIMIT_MISTAKE = 0.20

// Great / Brilliant limits
const GREAT_MIN_GAP = 0.10        // best move must beat 2nd best by this much win chance
const BRILLIANT_MAX_BEFORE = 0.85 // not already winning big
const BRILLIANT_MIN_AFTER = 0.40  // position must not get bad
const BRILLIANT_MAX_DROP = 0.10   // must not lose much win chance

function scoreToCpComparable(score) {
    if (!score) return 0
    if (score.type === 'cp') return score.value
    if (score.type === 'mate') {
        const mateIn = Math.abs(score.value)
        return score.value > 0 ? (10000 - mateIn * 100) : (-10000 + mateIn * 100)
    }
    return 0
}

function toMoverCp(score, moverIsWhite) {
    const cp = scoreToCpComparable(score)
    return moverIsWhite ? cp : -cp
}

// Win chance (0 to 1) for the mover. Mate scores end up near 0 or 1.
function winChance(score, moverIsWhite) {
    if (!score) return 0.5
    const cp = Math.max(-1500, Math.min(1500, toMoverCp(score, moverIsWhite)))
    return 1 / (1 + Math.exp(-WIN_CURVE_K * cp))
}

// Used only for moves that are NOT the engine's top choice.
function classifyByPoints(lost) {
    if (lost <= LIMIT_EXCELLENT) return "excellent"
    if (lost <= LIMIT_GOOD) return "good"
    if (lost <= LIMIT_INACCURACY) return "inaccuracy"
    if (lost <= LIMIT_MISTAKE) return "mistake"
    return "blunder"
}

function checkBrilliant({ isBest, isBook, isSac, eval_before, eval_after, moverIsWhite, movesList, move }) {
    if (!isBest || isBook || !isSac) return false
    if (!eval_before || !eval_after) return false
    const winBefore = winChance(eval_before, moverIsWhite)
    const winAfter = winChance(eval_after, moverIsWhite)
    if (winBefore > BRILLIANT_MAX_BEFORE) return false
    if (winAfter < BRILLIANT_MIN_AFTER) return false
    if (winAfter < winBefore - BRILLIANT_MAX_DROP) return false
    if (movesList && movesList.length > 0) {
        const opponentLastMove = movesList[movesList.length - 1]
        if (opponentLastMove.slice(2, 4) === move.slice(2, 4)) return false // recapture
    }
    return true
}

// ---- Main: Evaluate One Move --------------------------------------------
export async function getEvaluation(move, movesList, depth, onUpdate = null, beforeFen = null, afterFen = null, rootFen = null, multiPV = 1, deliversMate = false, deliversStalemate = false, parentData = null) {
    const stopping = cancelAnalysis()
    const myId = analysisId
    await stopping
    if (analysisId !== myId) return null

    const hasCustomRoot = !!(rootFen && rootFen !== STARTPOS_FEN)
    const afterMoves = move ? [...movesList, move] : movesList
    const rootSideIsWhite = hasCustomRoot ? (rootFen.split(' ')[1] !== 'b') : true
    const moverIsWhite = rootSideIsWhite ? (afterMoves.length % 2 === 1) : (afterMoves.length % 2 === 0)

    const BEFORE_DEPTH = 12
    const beforeDepth = Math.min(depth, BEFORE_DEPTH)

    // ---- "Before" info: reuse the parent's analysis, search only if we must ----
    // beforeInfo = { eval, best_move, second_eval }
    let beforeInfo = null
    if (move) {
        const canReuse = !!parentData?.eval && !!parentData.best_line?.[0] && parentData.depth >= beforeDepth
        if (canReuse) {
            beforeInfo = {
                eval: parentData.eval,
                best_move: parentData.best_line[0],
                second_eval: parentData.excellent_eval ?? null,
            }
        } else {
            const before = await analyzePosition(movesList, beforeDepth, null, 1, rootFen, myId)
            if (analysisId !== myId || !before) return null
            beforeInfo = {
                eval: before.evaluation,
                best_move: before.topMoves?.[0]?.Move ?? "",
                second_eval: null,
            }
        }
    }
    const eval_before = beforeInfo?.eval ?? null
    const best_move = beforeInfo?.best_move ?? ""

    // The game ended with this move (checkmate or stalemate): the engine gives no score.
    if (deliversMate || deliversStalemate) {
        let accuracy = "none"
        let eval_after = null
        if (move) {
            if (deliversMate) {
                accuracy = "best"
            } else {
                eval_after = { type: "cp", value: 0, Centipawn: 0, Mate: null }
                const mine = eval_before ? toMoverCp(eval_before, moverIsWhite) : 0
                const lost = Math.max(0, winChance(eval_before, moverIsWhite) - 0.5)
                accuracy = mine <= -300 ? "great" : classifyByPoints(lost)
            }
        }
        const result = {
            depth, move_played: move, best_move, eval: eval_after,
            excellent_eval: null, third_eval: null, move_accuracy: accuracy, is_sacrifice: false,
            best_line: [], excellent_line: [], third_line: [], moves_list: afterMoves,
        }
        if (onUpdate) onUpdate(result)
        return result
    }

    const isBook = isBookMove(movesList, move, hasCustomRoot)
    const isBest = !!move && best_move === move

    // Extra checks only when the best move was played
    let is_sacrifice = false
    let isGreat = false
    if (isBest && !isBook) {
        is_sacrifice = isSacrifice(beforeFen, afterFen, move)
        const opponentLastMove = movesList.length > 0 ? movesList[movesList.length - 1] : null
        const isSimpleRecapture = !!opponentLastMove && opponentLastMove.slice(2, 4) === move.slice(2, 4)
        const isFreeCapture = isHangingCapture(beforeFen, move)
        if (!isSimpleRecapture && !isFreeCapture) {
            let bestScore = eval_before
            let secondScore = beforeInfo.second_eval
            // Parent had no 2nd line: do the small MultiPV 2 search (as before)
            if (!secondScore) {
                const top2Result = await analyzePosition(movesList, 10, null, 2, rootFen, myId)
                if (analysisId !== myId || !top2Result) return null
                const t = top2Result.topMoves || []
                bestScore = t[0]?.score ?? null
                secondScore = t[1]?.score ?? null
            }
            if (bestScore && secondScore) {
                const gap = winChance(bestScore, moverIsWhite) - winChance(secondScore, moverIsWhite)
                isGreat = gap >= GREAT_MIN_GAP
            }
        }
    }

    function buildResult(eval_after, topMovesAfter, currentDepth) {
        let accuracy = "none"
        if (move) {
            if (isBook) {
                accuracy = "book"
            } else if (isBest) {
                if (checkBrilliant({ isBest, isBook, isSac: is_sacrifice, eval_before, eval_after, moverIsWhite, movesList, move })) accuracy = "brilliant"
                else accuracy = isGreat ? "great" : "best"
            }   else if (eval_after) {
                const lost = Math.max(0, winChance(eval_before, moverIsWhite) - winChance(eval_after, moverIsWhite))
                accuracy = classifyByPoints(lost)
                if ((accuracy === 'inaccuracy' || accuracy === 'mistake' || accuracy === 'blunder') &&
                    MISS_AFTER.includes(parentData?.move_accuracy)) {
                    accuracy = 'miss'
                }
            }
        }
        return {
            depth: currentDepth, move_played: move,
            // no move played (start position): the best move comes from this same search
            best_move: move ? best_move : (topMovesAfter[0]?.Move ?? ""),
            eval: eval_after,
            excellent_eval: topMovesAfter[1]?.score ?? null, third_eval: topMovesAfter[2]?.score ?? null,
            move_accuracy: accuracy, is_sacrifice: isBest ? is_sacrifice : false,
            best_line: topMovesAfter[0]?.line ?? [],
            excellent_line: topMovesAfter[1]?.line ?? [],
            third_line: topMovesAfter[2]?.line ?? [],
            moves_list: afterMoves,
        }
    }

    const afterFinal = await analyzePosition(
        afterMoves, depth,
        onUpdate ? (data) => onUpdate(buildResult(data.evaluation, data.topMoves, data.currentDepth)) : null,
        multiPV, rootFen, myId
    )
    if (analysisId !== myId || !afterFinal) return null
    return buildResult(afterFinal.evaluation, afterFinal.topMoves, depth)
}