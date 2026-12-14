/** All dates are local-time "YYYY-MM-DD" keys. Never use toISOString(): it shifts the day in UTC+ zones. */
const pad = (n: number) => String(n).padStart(2, '0')

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (key: string, n: number) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}
export const monthOf = (key: string) => key.slice(0, 7)
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  return monthOf(toKey(new Date(y, m - 1 + n, 1)))
}
/** Calendar cells for a month, Monday first. `null` is a leading blank. */
export const monthCells = (month: string): (string | null)[] => {
  const first = fromKey(`${month}-01`)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`),
  ]
}
export const format = (key: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', options).format(fromKey(key))
export const shortDay = (key: string) => format(key, { day: 'numeric', month: 'short' })
export const monthTitle = (month: string) => format(`${month}-01`, { month: 'long', year: 'numeric' })
