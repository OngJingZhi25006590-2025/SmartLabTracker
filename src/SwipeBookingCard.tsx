import { useRef, useState, type ReactNode } from 'react'

export default function SwipeBookingCard({ children, disabled, onBook, onSkip }: { children: ReactNode; disabled: boolean; onBook: () => void; onSkip: () => void }) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)
  return <div className="mt-3 overflow-hidden rounded-xl bg-blue-50 p-1">
    <div role="group" aria-label="Swipeable booking card" className="select-none rounded-xl border border-slate-200 bg-white p-3 shadow-sm" style={{ touchAction: 'pan-y', transform: `translateX(${drag}px) rotate(${drag*.025}deg)`, transition: start.current ? 'none' : 'transform 180ms ease' }}
      onPointerDown={event => { if (!disabled && event.button === 0) { start.current={x:event.clientX,y:event.clientY}; event.currentTarget.setPointerCapture(event.pointerId) } }}
      onPointerMove={event => { if (start.current && Math.abs(event.clientX-start.current.x) > Math.abs(event.clientY-start.current.y)*1.2) setDrag(Math.max(-110,Math.min(110,event.clientX-start.current.x))) }}
      onPointerCancel={() => { start.current=null; setDrag(0) }}
      onPointerUp={event => {
        const origin=start.current
        start.current=null; setDrag(0)
        if (!origin || disabled) return
        const dx=event.clientX-origin.x, dy=event.clientY-origin.y
        const threshold=Math.min(85,event.currentTarget.clientWidth*.3)
        if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)*1.2) return
        if (dx > 0) onBook(); else onSkip()
      }}>{children}</div>
    <p className="px-2 pt-2 pb-1 text-center text-[11px] font-semibold text-blue-800">{disabled ? 'Choose an available slot below.' : 'Swipe right to book · Swipe left for another room'}</p>
  </div>
}
