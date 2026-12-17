export const STANDARD = { wideRuns: 1, nbRuns: 1, showNb: true, showLb: true, showRo: true, swapRuns: true, swapByes: true, swapWide: true, swapNb: true }
export const rulesFor = settings => settings.mode === 'custom'
  ? { ...settings, wideRuns: settings.wideRuns ? 1 : 0, nbRuns: settings.nbRuns ? 1 : 0 }
  : STANDARD

export const legal = b => b.x !== 'wd' && b.x !== 'nb'
export const ov = n => `${Math.floor(n / 6)}.${n % 6}`

export function stats(m, i) {
  let runs = 0, wkts = 0, balls = 0, extras = 0
  const bat = {}, bowl = {}
  const batter = n => (bat[n] ||= { r: 0, b: 0, f: 0, x: 0, out: false })
  for (const b of m.inns[i]) {
    const total = b.r + (b.p ?? (b.x === 'wd' ? m.wideRuns : b.x === 'nb' ? m.nbRuns : 0))
    const offBat = b.x === '' || b.x === 'nb' ? b.r : 0
    const p = batter(b.s)
    batter(b.ns)
    const q = (bowl[b.bw] ||= { balls: 0, r: 0, w: 0, wd: 0, nb: 0 })
    runs += total
    extras += total - offBat
    p.r += offBat
    if (b.x !== 'wd') p.b++
    if (offBat === 4) p.f++
    if (offBat === 6) p.x++
    if (b.x !== 'b' && b.x !== 'lb') q.r += total
    if (legal(b)) { balls++; q.balls++ }
    if (b.x === 'wd') q.wd++
    if (b.x === 'nb') q.nb++
    if (b.w) { wkts++; p.out = true; if (b.w === 'W') q.w++ }
  }
  return { runs, wkts, balls, extras, bat, bowl }
}

export const line = (m, i) => {
  const s = stats(m, i)
  return `${m.teams[i]} ${s.runs}/${s.wkts} (${ov(s.balls)})`
}

export function inningsOver(m, i) {
  const s = stats(m, i)
  return s.wkts >= m.players - 1 || s.balls >= m.overs * 6 || (i === 1 && s.runs > stats(m, 0).runs)
}

export function result(m) {
  if (m.cur !== 1 || !inningsOver(m, 1)) return ''
  const first = stats(m, 0).runs, second = stats(m, 1)
  if (second.runs > first) return `${m.teams[1]} won by ${m.players - 1 - second.wkts} wickets`
  if (second.runs === first) return 'Match tied'
  return `${m.teams[0]} won by ${first - second.runs} runs`
}

export function addBall(m, r, x, w, rules) {
  if (x === 'nb' && w === 'W') w = 'RO' // only a run out counts on a no ball
  // p = penalty runs, saved per ball so a rule change never rewrites old balls
  const p = x === 'wd' ? rules.wideRuns : x === 'nb' ? rules.nbRuns : 0
  const ball = { r, x, w, p, s: m.s, ns: m.ns, bw: m.bw }
  let { s, ns, bw } = m
  const swap = x === 'wd' ? rules.swapWide : x === 'nb' ? rules.swapNb : x ? rules.swapByes : rules.swapRuns
  if (swap && r % 2) [s, ns] = [ns, s]
  if (w) { if (s === m.s) s = ''; else ns = '' }
  const next = { ...m, inns: { ...m.inns, [m.cur]: [...m.inns[m.cur], ball] } }
  if (legal(ball) && stats(next, m.cur).balls % 6 === 0) { [s, ns] = [ns, s]; bw = '' }
  return { ...next, s, ns, bw }
}

export function undo(m) {
  const list = m.inns[m.cur], b = list[list.length - 1]
  if (!b) return m
  return { ...m, s: b.s, ns: b.ns, bw: b.bw, inns: { ...m.inns, [m.cur]: list.slice(0, -1) } }
}

export function thisOver(list) {
  let over = [], n = 0
  for (const b of list) {
    if (n === 6) { over = []; n = 0 }
    over.push(b)
    if (legal(b)) n++
  }
  return over
}
