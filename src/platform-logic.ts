export function comfortScore(temperature: number, humidity: number) {
  // A transparent prototype heuristic, not a validated PMV/medical index.
  const temperaturePenalty = Math.max(0, 22 - temperature, temperature - 25) * 12
  const humidityPenalty = Math.max(0, 40 - humidity, humidity - 60) * 1.4
  const score = Math.round(Math.max(0, 100 - temperaturePenalty - humidityPenalty))
  return { score, label: score >= 80 ? 'Comfortable' : score >= 55 ? 'Fair' : 'Uncomfortable' }
}

export function mergeMinutes(intervals: { start: number; end: number }[], from = 480, to = 1200) {
  const sorted = intervals.map(i => ({ start: Math.max(from, i.start), end: Math.min(to, i.end) })).filter(i => i.end > i.start).sort((a,b) => a.start-b.start)
  let total = 0, end = from
  for (const interval of sorted) { total += Math.max(0, interval.end - Math.max(end, interval.start)); end = Math.max(end, interval.end) }
  return total
}

export function occupancyLabel(people: number, capacity: number) {
  return people >= capacity ? 'Full' : people / capacity >= .5 ? 'Semi-Occupied' : 'Available'
}
