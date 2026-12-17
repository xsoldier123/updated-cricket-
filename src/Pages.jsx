import { useState } from 'react'
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInAnonymously, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth'
import { auth } from './firebase'
import { line, result, STANDARD } from './scoring'

const DEFAULTS = { overs: 6, players: 11, theme: 'dark', mode: 'default', ...STANDARD }
export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('cs-settings')) } } catch { return DEFAULTS }
}

export function Login() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const run = promise => promise.catch(e => setError(e.code || e.message))
  return (
    <main className="stack">
      <h1>Cricket Scorer</h1>
      <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" placeholder="Password (6+ characters)" value={pass} onChange={e => setPass(e.target.value)} />
      <button className="primary" onClick={() => run(signInWithEmailAndPassword(auth, email, pass))}>Sign in</button>
      <button onClick={() => run(createUserWithEmailAndPassword(auth, email, pass))}>Create account</button>
      <button onClick={() => run(signInWithPopup(auth, new GoogleAuthProvider()))}>Continue with Google</button>
      <button onClick={() => run(signInAnonymously(auth))}>Score as guest</button>
      <p className="muted">The first sign-in needs internet. After that the app works offline.</p>
      <p className="danger">{error}</p>
    </main>
  )
}

export function NewMatch({ settings, onCreate }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [overs, setOvers] = useState(settings.overs)
  const [players, setPlayers] = useState(settings.players)
  const start = () => onCreate({
    id: Date.now().toString(36), createdAt: Date.now(),
    teams: [a.trim() || 'Team A', b.trim() || 'Team B'],
    overs: Math.max(1, Math.floor(overs) || 1), players: Math.max(2, Math.floor(players) || 11),
    cur: 0, s: '', ns: '', bw: '', inns: { 0: [], 1: [] }
  })
  return (
    <section className="card">
      <label>Batting first<input placeholder="Team A" value={a} onChange={e => setA(e.target.value)} /></label>
      <label>Bowling first<input placeholder="Team B" value={b} onChange={e => setB(e.target.value)} /></label>
      <div className="row">
        <label>Overs<input type="number" value={overs} onChange={e => setOvers(e.target.value)} /></label>
        <label>Players per team<input type="number" value={players} onChange={e => setPlayers(e.target.value)} /></label>
      </div>
      <button className="primary" onClick={start}>Start match</button>
    </section>
  )
}

export function History({ matches, onOpen, onDelete }) {
  if (!matches.length) return <p className="center">No matches yet. Start one from New.</p>
  return matches.map(m => (
    <article className="card" key={m.id}>
      <b>{m.teams[0]} v {m.teams[1]}</b>
      <div>{line(m, 0)}</div>
      <div>{line(m, 1)}</div>
      <p className="muted">{result(m) || 'In progress'}, {new Date(m.createdAt).toLocaleDateString()}</p>
      <div className="row">
        <button onClick={() => onOpen(m.id)}>Open match</button>
        <button className="danger" onClick={() => confirm('Delete this match?') && onDelete(m.id)}>Delete</button>
      </div>
    </article>
  ))
}

export function Settings({ settings, set, matches, save, onLogout }) {
  const number = (k, label) => (
    <label>{label}<input type="number" min="0" value={settings[k]} onChange={e => set({ ...settings, [k]: Number(e.target.value) })} /></label>
  )
  const check = (k, label) => (
    <label><input type="checkbox" checked={settings[k]} onChange={e => set({ ...settings, [k]: e.target.checked })} /> {label}</label>
  )
  const penalty = (k, label) => (
    <label><input type="checkbox" checked={settings[k] > 0} onChange={e => set({ ...settings, [k]: e.target.checked ? 1 : 0 })} /> {label}</label>
  )
  const backup = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'cricket-scorer', matches })], { type: 'application/json' }))
    a.download = `cricket-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const restore = async e => {
    const input = e.target
    try {
      const data = JSON.parse(await input.files[0].text())
      const valid = data.matches.filter(m => m.id && m.teams && m.inns)
      valid.forEach(save)
      alert(`Restored ${valid.length} matches`)
    } catch { alert('That file is not a Cricket Scorer backup.') }
    input.value = ''
  }
  return (
    <>
      <section className="card">
        {number('overs', 'Default overs')}
        {number('players', 'Default players per team')}
        <label>Theme
          <select value={settings.theme} onChange={e => set({ ...settings, theme: e.target.value })}>
            <option value="dark">Dark</option><option value="light">Light</option>
          </select>
        </label>
      </section>
      <section className="card">
        <b>Match rules</b>
        <div className="row">
          {[['default', 'Default'], ['custom', 'Custom']].map(([v, label]) =>
            <button key={v} className={settings.mode === v ? 'on' : ''} onClick={() => set({ ...settings, mode: v })}>{label}</button>)}
        </div>
        {settings.mode !== 'custom'
          ? <p className="muted">Wide and no ball add 1 run, all buttons show, and odd runs change strike.</p>
          : <>
              {penalty('wideRuns', 'Wide adds 1 run')}
              {penalty('nbRuns', 'No ball adds 1 run')}
              <p className="muted">Show buttons</p>
              {check('showNb', 'No ball')}
              {check('showLb', 'Leg bye')}
              {check('showRo', 'Run out')}
              <p className="muted">Change strike on odd runs</p>
              {check('swapRuns', 'Number only')}
              {check('swapByes', 'Bye or leg bye + number')}
              {check('swapWide', 'Wide + number')}
              {check('swapNb', 'No ball + number')}
            </>}
      </section>
      <section className="card stack">
        <b>Backup</b>
        <button onClick={backup}>Export backup file</button>
        <label>Restore from file<input type="file" accept=".json,application/json" onChange={restore} /></label>
      </section>
      <button className="danger" onClick={onLogout}>Sign out</button>
    </>
  )
}
