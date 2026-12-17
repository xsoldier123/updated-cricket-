import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { History, loadSettings, Login, NewMatch, Settings } from './Pages'
import Score from './Score'
import { rulesFor } from './scoring'

export default function App() {
  const [user, setUser] = useState(undefined)
  const [matches, setMatches] = useState([])
  const [pending, setPending] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [tab, setTab] = useState('new')
  const [openId, setOpenId] = useState(null)
  const [settings, setSettings] = useState(loadSettings)

  useEffect(() => onAuthStateChanged(auth, setUser), [])
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => { removeEventListener('online', update); removeEventListener('offline', update) }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    try { localStorage.setItem('cs-settings', JSON.stringify(settings)) } catch {}
  }, [settings])
  useEffect(() => {
    setMatches([])
    setOpenId(null)
    if (!user) return
    return onSnapshot(collection(db, 'users', user.uid, 'matches'), { includeMetadataChanges: true }, snap => {
      setMatches(snap.docs.map(d => d.data()).sort((a, b) => b.createdAt - a.createdAt))
      setPending(snap.metadata.hasPendingWrites)
    }, e => alert(e.message))
  }, [user])

  if (user === undefined) return <p className="center">Loading…</p>
  if (!user) return <Login />

  const ref = id => doc(db, 'users', user.uid, 'matches', id)
  // Not awaited: offline writes are saved on the phone and sync later
  const save = m => { setDoc(ref(m.id), m).catch(e => alert(e.message)) }
  const remove = id => { deleteDoc(ref(id)).catch(e => alert(e.message)) }
  const open = id => { setOpenId(id); setTab('score') }
  const logout = () => {
    const warning = user.isAnonymous ? 'Guest matches will be lost. Export a backup first. Sign out?'
      : pending ? 'Some changes are not synced yet. Sign out?' : 'Sign out?'
    if (confirm(warning)) signOut(auth)
  }
  const match = matches.find(m => m.id === openId)

  return (
    <main>
      <header>
        <h1>Cricket Scorer</h1>
        <span className="muted">{!online ? 'Offline, saved on phone' : pending ? 'Syncing…' : 'Online'}</span>
      </header>
      {tab === 'new' && <NewMatch settings={settings} onCreate={m => { save(m); open(m.id) }} />}
      {tab === 'score' && (match
        ? <Score key={match.id} m={match} save={save} rules={rulesFor(settings)} />
        : <p className="center">Start a new match or open one from History.</p>)}
      {tab === 'history' && <History matches={matches} onOpen={open} onDelete={remove} />}
      {tab === 'settings' && <Settings settings={settings} set={setSettings} matches={matches} save={save} onLogout={logout} />}
      <nav>
        {['new', 'score', 'history', 'settings'].map(t =>
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}
      </nav>
    </main>
  )
}
