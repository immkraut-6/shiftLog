import { useEffect, useState } from 'react'
import { toKey } from '../lib/dates'

/** Today's key, refreshed when the app is reopened or midnight passes. */
export function useToday() {
  const [today, setToday] = useState(() => toKey(new Date()))
  useEffect(() => {
    const update = () => setToday(toKey(new Date()))
    const timer = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}
