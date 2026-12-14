import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Check } from 'lucide-react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth'
import { auth, isConfigured } from '../lib/firebase'
import { authMessage, passwordChecks } from '../lib/auth'

type Mode = 'login' | 'signup' | 'reset'

export function Welcome({ onExplore }: { onExplore: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const checks = passwordChecks(password)

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await task()
    } catch (e) {
      setError(authMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!auth) return
    const a = auth
    if (mode === 'signup') {
      if (!checks.every((c) => c.ok)) return setError('Choose a password that meets all the rules below.')
      if (password !== confirm) return setError('The two passwords do not match.')
      return void run(() => createUserWithEmailAndPassword(a, email.trim(), password))
    }
    if (mode === 'reset') {
      return void run(async () => {
        await sendPasswordResetEmail(a, email.trim())
        setInfo('If an account exists for this email, a reset link is on its way. Check spam too.')
      })
    }
    return void run(() => signInWithEmailAndPassword(a, email.trim(), password))
  }

  const switchTo = (m: Mode) => {
    setMode(m)
    setError('')
    setInfo('')
    setPassword('')
    setConfirm('')
  }

  const passwordInput = (label: string, value: string, set: (v: string) => void, autoComplete: string) => (
    <label className="block">
      <span className="mb-1 block text-sm font-bold">{label}</span>
      <span className="relative block">
        <input
          className="field pr-14"
          type={show ? 'text' : 'password'}
          required
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => set(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-13 items-center justify-center text-slate-500"
        >
          {show ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </span>
    </label>
  )

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4 py-8">
      <header className="text-center">
        <img src="/icons/icon-192.png" alt="" className="mx-auto mb-3 size-20 rounded-3xl shadow-lg" />
        <h1 className="text-3xl font-extrabold tracking-tight">ShiftLog</h1>
        <p className="text-slate-600 dark:text-slate-400">Your attendance and overtime, safely saved.</p>
      </header>

      <section className="card space-y-4">
        {!isConfigured && (
          <p role="status" className="rounded-2xl bg-amber-100 p-3 text-sm font-bold text-amber-900">
            Sign-in is not set up yet. Add the Firebase variables (see README). You can still explore the app.
          </p>
        )}
        {mode !== 'reset' && (
          <>
            <button
              className="btn w-full border border-slate-300 bg-white text-slate-900"
              disabled={busy || !isConfigured}
              onClick={() => auth && run(() => signInWithPopup(auth!, new GoogleAuthProvider()))}
            >
              <span aria-hidden className="text-xl font-extrabold text-sky-600">G</span> Continue with Google
            </button>
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-white/10">
              {(['login', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => switchTo(m)}
                  className={`min-h-11 rounded-xl text-sm font-bold ${mode === m ? 'bg-white shadow dark:bg-slate-700' : ''}`}
                >
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </button>
              ))}
            </div>
          </>
        )}

        <form onSubmit={submit} className="space-y-3">
          {mode === 'reset' && <h2 className="text-lg font-extrabold">Reset your password</h2>}
          <label className="block">
            <span className="mb-1 block text-sm font-bold">Email</span>
            <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode !== 'reset' &&
            passwordInput(mode === 'signup' ? 'Create password' : 'Password', password, setPassword, mode === 'signup' ? 'new-password' : 'current-password')}
          {mode === 'signup' && (
            <>
              <ul className="space-y-1 text-sm">
                {checks.map((c) => (
                  <li key={c.label} className={`flex items-center gap-2 ${c.ok ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}>
                    <Check size={16} className={c.ok ? '' : 'opacity-30'} /> {c.label}
                  </li>
                ))}
              </ul>
              {passwordInput('Repeat password', confirm, setConfirm, 'new-password')}
            </>
          )}
          {error && <p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">{error}</p>}
          {info && <p role="status" className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{info}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={busy || !isConfigured}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
          </button>
        </form>

        {mode === 'login' && (
          <button onClick={() => switchTo('reset')} className="min-h-11 w-full text-sm font-bold underline">
            Forgot password?
          </button>
        )}
        {mode === 'reset' && (
          <button onClick={() => switchTo('login')} className="min-h-11 w-full text-sm font-bold underline">
            Back to log in
          </button>
        )}
      </section>

      <button onClick={onExplore} className="btn btn-quiet w-full">
        Explore App (no account)
      </button>
    </main>
  )
}
