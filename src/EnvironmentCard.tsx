import type { SensorSample } from './platform-types'

export default function EnvironmentCard({ sample, compact = false }: { sample?: SensorSample; compact?: boolean }) {
  if (!sample) return null
  const colour = sample.comfortScore >= 80 ? 'bg-emerald-500' : sample.comfortScore >= 55 ? 'bg-amber-500' : 'bg-rose-500'
  return <section aria-label={`Environment for ${sample.roomId}`} className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-3' : 'p-4'}`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Room environment</strong><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${sample.stale ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>{sample.stale ? 'Stale reading' : 'Simulated live'}</span></div>
    <div className="mt-3 grid grid-cols-3 gap-2 text-center"><div><p className="text-lg font-extrabold">{sample.temperature.toFixed(1)}°C</p><p className="text-[11px] text-slate-500">Temperature</p></div><div><p className="text-lg font-extrabold">{sample.humidity}%</p><p className="text-[11px] text-slate-500">Humidity</p></div><div><p className="text-lg font-extrabold">{sample.occupancy}/{sample.capacity}</p><p className="text-[11px] text-slate-500">{sample.occupancyLabel}</p></div></div>
    <div className="mt-3 flex justify-between text-xs font-bold"><span>{sample.comfortLabel}</span><span>Comfort {sample.comfortScore}/100</span></div><div role="meter" aria-label="Prototype comfort score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sample.comfortScore} className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${colour}`} style={{ width: `${sample.comfortScore}%` }}/></div>
    <div className="mt-3 flex flex-wrap justify-between gap-1 text-xs text-slate-500"><span>Lock: <strong className="text-slate-700">{sample.lockStatus}</strong></span><span>Updated {new Date(sample.updatedAt).toLocaleTimeString('en-MY',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span></div>
    {!compact && <p className="mt-2 text-[11px] leading-5 text-slate-500">Prototype score based on temperature and humidity. Sensor and lock data are simulated.</p>}
  </section>
}
