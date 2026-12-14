import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, monthTitle } from '../lib/dates'

export function MonthSwitcher({ month, max, onChange }: { month: string; max: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button aria-label="Previous month" className="btn btn-quiet size-12 px-0" onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeft />
      </button>
      <h2 className="text-lg font-extrabold" aria-live="polite">
        {monthTitle(month)}
      </h2>
      <button
        aria-label="Next month"
        className="btn btn-quiet size-12 px-0"
        disabled={month >= max}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight />
      </button>
    </div>
  )
}
