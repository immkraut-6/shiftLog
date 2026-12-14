import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, CalendarCheck, CalendarDays, CloudOff, RefreshCw, Settings as SettingsIcon } from 'lucide-react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { clearIndexedDbPersistence, terminate, waitForPendingWrites } from 'firebase/firestore'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { DayEditor } from './components/DayEditor'
import { Sheet } from './components/Overlay'
import { useTheme } from './hooks/useTheme'
import { useToday } from './hooks/useToday'
import { format, monthOf } from './lib/dates'
import { buildEntry, isUnchanged, type Draft, type TrashItem } from './lib/entries'
import { auth, db } from './lib/firebase'
import { createGuestRepo } from './lib/guestRepo'
import { createCloudRepo, emptySnapshot, type Repo, type Snapshot } from './lib/repo'
import { History } from './screens/History'
import { Settings } from './screens/Settings'
import { Summary } from './screens/Summary'
import { Today } from './screens/Today'
import { Welcome } from './screens/Welcome'

export interface ScreenProps {
  data: Snapshot
  today: string
}
export interface Actions {
  save(date: string, draft: Draft): void
  remove(date: string): void
  restore(item: TrashItem): void
}
interface Toast {
  message: string
  undo?: () => void
}

const TABS = [
  { id: 'today', label: 'Today', Icon: CalendarCheck },
  { id: 'history', label: 'History', Icon: CalendarDays },
  { id: 'summary', label: 'Summary', Icon: BarChart3 },
  { id: 'settings', label: 'Bin & Settings', Icon: SettingsIcon },
] as const
type Tab = (typeof TABS)[number]['id']

const session = {
  get: () => {
    try {
      return sessionStorage.getItem('shiftlog-guest') === '1'
    } catch {
      return false
    }
  },
  set: (on: boolean) => {
    try {
      if (on) sessionStorage.setItem('shiftlog-guest', '1')
      else sessionStorage.removeItem('shiftlog-guest')
    } catch {
      /* ignore */
    }
  },
}

export default function App() {
  const [theme, setTheme] = useTheme()
  const [user, setUser] = useState<User | null | undefined>(auth ? undefined : null)
  const [guest, setGuestState] = useState(session.get)
  const setGuest = (on: boolean) => {
    session.set(on)
    setGuestState(on)
  }
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      if (u) setGuest(false)
    })
  }, [])

  let screen
  if (user === undefined) screen = <p className="p-10 text-center font-bold">Opening ShiftLog…</p>
  else if (!user && !guest) screen = <Welcome onExplore={() => setGuest(true)} />
  else
    screen = (
      <Shell key={user?.uid ?? 'guest'} user={user} theme={theme} setTheme={setTheme} exitGuest={() => setGuest(false)} />
    )

  return (
    <>
      {screen}
      {needRefresh && (
        <button
          onClick={() => updateServiceWorker(true)}
          className="btn btn-primary fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-50 -translate-x-1/2 whitespace-nowrap shadow-xl"
        >
          <RefreshCw size={18} /> Update available. Tap to refresh
        </button>
      )}
    </>
  )
}

function Shell(props: { user: User | null; theme: ReturnType<typeof useTheme>[0]; setTheme: ReturnType<typeof useTheme>[1]; exitGuest: () => void }) {
  const { user } = props
  const today = useToday()
  const [data, setData] = useState<Snapshot>(emptySnapshot)
  const [tab, setTab] = useState<Tab>('today')
  const [month, setMonth] = useState(() => monthOf(today))
  const [editing, setEditing] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const latest = useRef(data)

  const repo = useMemo<Repo>(
    () => (user && db ? createCloudRepo(db, user.uid, (message) => setToast({ message })) : createGuestRepo()),
    [user],
  )
  useEffect(
    () =>
      repo.subscribe((s) => {
        latest.current = s
        setData(s)
      }),
    [repo],
  )
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? 6000 : 3000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const saved = useCallback(
    () => (!user ? 'Preview only. Sign in to keep it.' : navigator.onLine ? 'Saved' : 'Saved on phone. Will sync later.'),
    [user],
  )

  const actions: Actions = {
    save(date, draft) {
      const prev = latest.current.entries.get(date)
      if (isUnchanged(draft, prev)) return
      const next = buildEntry(date, draft, prev, today)
      repo.save(next)
      // Switching P <-> A can wipe overtime, so offer a way back.
      const undo =
        prev && prev.status !== next.status
          ? () => {
              repo.save(buildEntry(date, prev, latest.current.entries.get(date), today))
              setToast({ message: 'Change undone' })
            }
          : undefined
      setToast({ message: saved(), undo })
    },
    remove(date) {
      const entry = latest.current.entries.get(date)
      if (!entry) return
      const item = repo.remove(entry)
      setToast({ message: 'Moved to Recovery Bin', undo: () => actions.restore(item) })
    },
    restore(item) {
      repo.restore(item, latest.current.entries.get(item.date))
      setToast({ message: 'Record restored' })
    },
  }

  const account = async () => {
    if (!user) return props.exitGuest()
    if (!auth || !db) return
    // Signing out wipes this phone's offline copy (phones get shared), so check nothing is unsent.
    const synced = await Promise.race([
      waitForPendingWrites(db).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
    ])
    if (!synced && !window.confirm('Some changes have not reached the cloud yet. Signing out now will lose them. Sign out anyway?')) return
    try {
      await signOut(auth)
      await terminate(db)
      await clearIndexedDbPersistence(db)
    } catch (error) {
      console.warn('Could not clear the offline copy (is ShiftLog open in another tab?)', error)
    }
    window.location.reload()
  }

  const screen = { data, today }
  const status = !online ? 'Offline' : data.pending ? 'Syncing…' : null

  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-32">
      <header className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-lg font-extrabold">
          <img src="/icons/icon-192.png" alt="" className="size-8 rounded-xl" /> ShiftLog
        </p>
        {status && (
          <p role="status" className="flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 text-xs font-bold dark:bg-white/10">
            {online ? <RefreshCw size={14} /> : <CloudOff size={14} />} {status}
          </p>
        )}
      </header>

      {!user && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-50 p-3 text-sm dark:bg-sky-500/10">
          <p className="flex-1">Preview Mode — Sign in to save and back up your attendance safely.</p>
          <button onClick={props.exitGuest} className="btn btn-primary min-h-11 px-4">
            Sign in
          </button>
        </div>
      )}

      <main>
        {data.loading ? (
          <p className="card text-center font-bold">Loading your records…</p>
        ) : tab === 'today' ? (
          <Today {...screen} actions={actions} onEdit={setEditing} />
        ) : tab === 'history' ? (
          <History {...screen} month={month} setMonth={setMonth} onEdit={setEditing} />
        ) : tab === 'summary' ? (
          <Summary {...screen} month={month} setMonth={setMonth} />
        ) : (
          <Settings {...screen} actions={actions} email={user?.email ?? null} theme={props.theme} setTheme={props.setTheme} onAccount={account} />
        )}
      </main>

      {editing && (
        <Sheet title={format(editing, { weekday: 'long', day: 'numeric', month: 'long' })} onClose={() => setEditing(null)}>
          <DayEditor
            key={editing}
            entry={data.entries.get(editing)}
            onSave={(draft) => actions.save(editing, draft)}
            onRemove={() => {
              actions.remove(editing)
              setEditing(null)
            }}
          />
          <button onClick={() => setEditing(null)} className="btn btn-primary mt-3 w-full">
            Done
          </button>
          {toast && <ToastView toast={toast} onDone={() => setToast(null)} className="sticky bottom-0 mt-3" />}
        </Sheet>
      )}

      {toast && !editing && (
        <ToastView toast={toast} onDone={() => setToast(null)} className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto max-w-sm" />
      )}

      <nav className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex min-h-18 flex-col items-center justify-center gap-1 text-xs font-bold ${
                tab === id ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className={`rounded-full px-4 py-1 ${tab === id ? 'bg-emerald-500/15' : ''}`}>
                <Icon size={22} />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

function ToastView({ toast, onDone, className }: { toast: Toast; onDone: () => void; className: string }) {
  return (
    <div role="status" className={`flex min-h-13 items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 text-sm font-bold text-white shadow-xl dark:bg-white dark:text-slate-900 ${className}`}>
      {toast.message}
      {toast.undo && (
        <button
          className="min-h-11 px-3 text-amber-300 underline dark:text-amber-700"
          onClick={() => {
            onDone()
            toast.undo!()
          }}
        >
          Undo
        </button>
      )}
    </div>
  )
}
