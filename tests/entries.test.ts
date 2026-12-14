import { describe, expect, it } from 'vitest'
import { addDays, addMonths, monthCells, toKey } from '../src/lib/dates'
import { buildEntry, daysLeft, formatDuration, fromTrash, isExpired, summarize, toTrash } from '../src/lib/entries'

const DAY = 86_400_000
const draft = (status: 'P' | 'A', otMinutes = 0) => ({ status, otMinutes, note: '' })

describe('entries', () => {
  it('adds minutes into hours', () => {
    const list = [
      buildEntry('2026-12-01', draft('P', 45), undefined, '2026-12-01'),
      buildEntry('2026-12-02', draft('P', 830), undefined, '2026-12-02'),
      buildEntry('2026-12-03', draft('P', 10), undefined, '2026-12-03'),
      buildEntry('2026-12-04', draft('A'), undefined, '2026-12-04'),
      buildEntry('2026-11-30', draft('P', 60), undefined, '2026-11-30'),
    ]
    const s = summarize(list, '2026-12')
    expect(s).toEqual({ present: 3, absent: 1, otMinutes: 885, otDays: 3 })
    expect(formatDuration(s.otMinutes)).toBe('14h 45m')
  })
  it('never keeps overtime on an absent day', () => {
    expect(buildEntry('2026-12-01', draft('A', 120), undefined, '2026-12-01').otMinutes).toBe(0)
  })
  it('marks only changes to past days as edited', () => {
    const first = buildEntry('2026-12-01', draft('P'), undefined, '2026-12-05', 1000)
    expect(first.editedAt).toBeNull()
    expect(buildEntry('2026-12-01', draft('A'), first, '2026-12-05', 2000).editedAt).toBe(2000)
    expect(buildEntry('2026-12-05', draft('A'), { ...first, date: '2026-12-05' }, '2026-12-05', 2000).editedAt).toBeNull()
  })
  it('keeps bin items for exactly 7 days', () => {
    const item = toTrash(buildEntry('2026-12-01', draft('P'), undefined, '2026-12-01', 1000), 1000)
    expect(daysLeft(item, 1000 + DAY)).toBe(6)
    expect(isExpired(item, 1000 + 7 * DAY - 1)).toBe(false)
    expect(isExpired(item, 1000 + 7 * DAY)).toBe(true)
  })
  it('restores to the original date with a new version number', () => {
    const e = buildEntry('2026-12-01', draft('P', 90), undefined, '2026-12-01', 1000)
    const back = fromTrash(toTrash(e, 2000), 1000)
    expect(back).toEqual({ ...e, updatedAt: 1001 })
  })
})

describe('dates', () => {
  it('uses local calendar days', () => {
    expect(toKey(new Date(2026, 11, 14, 0, 5))).toBe('2026-12-14')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    const cells = monthCells('2026-12') // 1 Dec 2026 is a Tuesday
    expect(cells.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(cells).toHaveLength(32)
  })
})
