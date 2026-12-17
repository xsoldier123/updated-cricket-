import { useEffect, useState } from 'react'
import { addBall, inningsOver, line, ov, result, stats, thisOver, undo, legal } from './scoring'

export default function Score({ m, save, rules }) {
  const [x, setX] = useState('')
  const [w, setW] = useState('')
  const [names, setNames] = useState({ s: m.s, ns: m.ns, bw: m.bw })
  const count = m.inns[m.cur].length
  useEffect(() => { setNames({ s: m.s, ns: m.ns, bw: m.bw }) }, [m.cur, count, m.s, m.ns, m.bw])

  const s = stats(m, m.cur)
  const over = inningsOver(m, m.cur)
  const res = result(m)
  const cur = { ...m, s: names.s.trim(), ns: names.ns.trim(), bw: names.bw.trim() }
  const ready = !over && cur.s && cur.ns && cur.bw && cur.s !== cur.ns

  const tap = runs => {
    save(addBall(cur, runs, x, w, rules))
    setX(''); setW('')
  }
  const share = () => {
    const text = [`${m.teams[0]} v ${m.teams[1]}`, line(m, 0), line(m, 1), res].filter(Boolean).join('\n')
    if (navigator.share) navigator.share({ text }).catch(() => {})
    else navigator.clipboard.writeText(text).then(() => alert('Score copied'))
  }
  const field = (k, label) => (
    <label>{label}
      <input value={names[k]} onChange={e => setNames({ ...names, [k]: e.target.value })} onBlur={() => save(cur)} />
    </label>
  )
  const toggle = (value, set, k, label) => (
    <button key={k} className={value === k ? 'on' : ''} onClick={() => set(value === k ? '' : k)}>{label}</button>
  )

  return (
    <>
      <section className="board">
        <div>{m.teams[m.cur]} batting</div>
        <div className="score">{s.runs}/{s.wkts}</div>
        <div>{ov(s.balls)} of {m.overs} overs</div>
        {m.cur === 1 && !res && <div>Need {stats(m, 0).runs + 1 - s.runs} from {m.overs * 6 - s.balls} balls</div>}
        {res && <strong>{res}</strong>}
      </section>
      <div className="balls">
        {thisOver(m.inns[m.cur]).map((b, k) =>
          <span key={k} className={[b.x, b.w && 'out', !b.w && !b.x && b.r >= 4 && 'boundary'].filter(Boolean).join(' ')}>
            {ballText(b)}
          </span>)}
      </div>

      {thisOver(m.inns[m.cur]).some(b => !legal(b)) &&
        <p className="muted">Square Wd and Nb are extra deliveries, not counted in the 6 balls.</p>}

      {over && m.cur === 0 &&
        <button className="primary" onClick={() => save({ ...m, cur: 1, s: '', ns: '', bw: '' })}>Start 2nd innings</button>}
      {!over && <>
        <div className="row">{field('s', 'Striker')}{field('ns', 'Non-striker')}</div>
        {field('bw', 'Bowler')}
        <p className="muted">{!ready ? 'Enter two different batters and a bowler to score.'
          : x === 'wd' ? `Wide adds ${rules.wideRuns}, plus the runs you tap.`
          : x === 'nb' ? `No ball adds ${rules.nbRuns}, plus the runs you tap.`
          : 'For an extra or a wicket, pick it first, then tap the runs.'}</p>
        <div className="grid three">
          {toggle(x, setX, 'wd', 'Wide')}
          {rules.showNb && toggle(x, setX, 'nb', 'No ball')}
          {toggle(x, setX, 'b', 'Bye')}
          {rules.showLb && toggle(x, setX, 'lb', 'Leg bye')}
          {toggle(w, setW, 'W', 'Wicket')}
          {rules.showRo && toggle(w, setW, 'RO', 'Run out')}
        </div>
        <div className="grid pad">
          {[0, 1, 2, 3, 4, 5, 6].map(r => <button key={r} disabled={!ready} onClick={() => tap(r)}>{r}</button>)}
          <button title="Swap batters" onClick={() => save({ ...cur, s: cur.ns, ns: cur.s })}>⇄</button>
        </div>
      </>}
      <div className="row">
        <button onClick={() => save(undo(m))}>Undo last ball</button>
        <button onClick={share}>Share score</button>
      </div>
      <Card m={m} i={0} />
      <Card m={m} i={1} />
    </>
  )
}

function ballText(b) {
  const extra = { wd: 'Wd', nb: 'Nb', b: 'B', lb: 'Lb' }[b.x]
  if (!extra) return b.w ? `W${b.r || ''}` : b.r
  return `${b.w ? 'W ' : ''}${extra}${b.r ? `+${b.r}` : ''}`
}

function Card({ m, i }) {
  if (!m.inns[i].length) return null
  const s = stats(m, i)
  return (
    <section className="card">
      <b>{line(m, i)}</b>
      <table><tbody>
        <tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr>
        {Object.entries(s.bat).map(([n, p]) =>
          <tr key={n}><td>{n}{p.out ? ' (out)' : ''}</td><td>{p.r}</td><td>{p.b}</td><td>{p.f}</td><td>{p.x}</td></tr>)}
      </tbody></table>
      <p className="muted">Extras: {s.extras}</p>
      <table><tbody>
        <tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Wd</th><th>Nb</th><th>Econ</th></tr>
        {Object.entries(s.bowl).map(([n, q]) =>
          <tr key={n}><td>{n}</td><td>{ov(q.balls)}</td><td>{q.r}</td><td>{q.w}</td><td>{q.wd}</td><td>{q.nb}</td><td>{q.balls ? (q.r * 6 / q.balls).toFixed(1) : '-'}</td></tr>)}
      </tbody></table>
    </section>
  )
}
