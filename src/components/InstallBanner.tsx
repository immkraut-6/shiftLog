import { useState } from 'react'
import { Download, Share, SquarePlus, X } from 'lucide-react'
import { useInstall } from '../hooks/useInstall'

const KEY = 'shiftlog-install-dismissed'

export function InstallSteps() {
  return (
    <p className="text-sm">
      In Safari, tap <Share size={16} className="inline" aria-label="Share" /> <b>Share</b>, then{' '}
      <SquarePlus size={16} className="inline" /> <b>Add to Home Screen</b>.
    </p>
  )
}

export function InstallBanner() {
  const { canPrompt, ios, prompt } = useInstall()
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY) === '1'
    } catch {
      return false
    }
  })
  if (hidden || (!canPrompt && !ios)) return null

  return (
    <aside className="card flex items-center gap-3 !p-3">
      <Download className="shrink-0 text-emerald-700 dark:text-emerald-400" />
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">Install ShiftLog</p>
        {ios ? <InstallSteps /> : <p className="text-sm">Open it from your home screen, even offline.</p>}
      </div>
      {canPrompt && (
        <button className="btn btn-primary px-4" onClick={prompt}>
          Install
        </button>
      )}
      <button
        aria-label="Dismiss"
        className="flex size-11 shrink-0 items-center justify-center"
        onClick={() => {
          setHidden(true)
          try {
            localStorage.setItem(KEY, '1')
          } catch {
            /* ignore */
          }
        }}
      >
        <X size={20} />
      </button>
    </aside>
  )
}
