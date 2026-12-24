type Section = 'explore' | 'book' | 'reservations'
type Props = { active: Section; onExplore: () => void; onBook: () => void; onReservations: () => void }

export default function StudentNav({ active, onExplore, onBook, onReservations }: Props) {
  const items = [
    { id: 'explore', label: 'Map', action: onExplore, drawing: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></> },
    { id: 'book', label: 'Book a space', action: onBook, drawing: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-6 3v5m-2.5-2.5h5"/></> },
    { id: 'reservations', label: 'My bookings', action: onReservations, drawing: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 11l2 2 4-4m-6 8h6"/></> },
  ]
  return <nav aria-label="Student navigation" className="sticky bottom-0 z-20 mt-auto grid shrink-0 grid-cols-3 gap-1 border-t border-slate-200 bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_#0f172a06]">
    {items.map(item => <button key={item.id} type="button" onClick={item.action} aria-current={active === item.id ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-bold transition-colors ${active === item.id ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50 hover:text-blue-700'}`}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.drawing}</svg>
      {item.label}
    </button>)}
  </nav>
}
