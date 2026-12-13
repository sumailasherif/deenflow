export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dayNumber(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) return null
  const [, year, month, day] = match
  const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day))
  const date = new Date(timestamp)
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null
  }
  return Math.floor(timestamp / 86_400_000)
}

export function getCurrentStreak(
  activityDates: readonly string[],
  todayKey = getLocalDateKey()
): number {
  const today = dayNumber(todayKey)
  if (today === null) return 0

  const activeDays = new Set(
    activityDates
      .map(dayNumber)
      .filter((day): day is number => day !== null && day <= today)
  )
  let currentDay = activeDays.has(today) ? today : today - 1
  if (!activeDays.has(currentDay)) return 0

  let streak = 0
  while (activeDays.has(currentDay)) {
    streak += 1
    currentDay -= 1
  }
  return streak
}

export function getRecentLocalDateKeys(
  count: number,
  today = new Date()
): string[] {
  const dates: string[] = []
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12)
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(date)
    day.setDate(day.getDate() - offset)
    dates.push(getLocalDateKey(day))
  }
  return dates
}

export function localDateKeyFromTimestamp(timestamp: string | null): string | null {
  if (!timestamp) return null
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date)
}
