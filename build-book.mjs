// build-book.mjs
import { Chess } from 'chess.js'
import { writeFileSync } from 'node:fs'

const BASE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master'
const book = []

for (const file of ['a', 'b', 'c', 'd', 'e']) {
    const res = await fetch(`${BASE}/${file}.tsv`)
    if (!res.ok) throw new Error(`${file}.tsv: HTTP ${res.status}`)
    const rows = (await res.text()).trim().split('\n').slice(1) // skip header

    for (const row of rows) {
        const [, , pgn] = row.split('\t')
        const chess = new Chess()
        chess.loadPgn(pgn)
        book.push(chess.history({ verbose: true })
            .map(m => m.from + m.to + (m.promotion ?? '')))
    }
}

writeFileSync('public/book/openings.json', JSON.stringify(book))
console.log(`${book.length} lines saved`)