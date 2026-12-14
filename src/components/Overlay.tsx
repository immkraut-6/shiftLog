import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/** Native <dialog>: gives focus trapping, Escape to close and correct stacking for free. */
function Dialog({ label, onClose, className, children }: { label: string; onClose: () => void; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`w-full max-w-md overflow-y-auto bg-slate-100 p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-slate-100 ${className}`}
    >
      {children}
    </dialog>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog label={title} onClose={onClose} className="mx-auto mt-auto mb-0 max-h-[90dvh] rounded-t-3xl">
      <div className="p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="btn btn-quiet size-12 px-0">
            <X />
          </button>
        </div>
        {children}
      </div>
    </Dialog>
  )
}

export function Confirm(props: { title: string; body: string; action: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Dialog label={props.title} onClose={props.onCancel} className="m-auto w-[calc(100%-2rem)] rounded-3xl">
      <div className="p-5">
        <h2 className="text-lg font-extrabold">{props.title}</h2>
        <p className="mt-2 text-slate-600 dark:text-slate-300">{props.body}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn btn-quiet" onClick={props.onCancel}>
            Cancel
          </button>
          <button className="btn bg-rose-600 text-white" onClick={props.onConfirm}>
            {props.action}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
