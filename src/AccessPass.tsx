import { useEffect, useRef, useState } from 'react'
import { apiRequest } from './api'
import { fmt, type Reservation } from './model'
import type { PassResult } from './platform-types'

const button = 'min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-bold disabled:opacity-50'
export default function AccessPass({ booking, minute, onClose, onChanged }: { booking: Reservation; minute: number; onClose: () => void; onChanged: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pass,setPass]=useState<PassResult|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const active=!booking.cancelled && minute>=booking.start && minute<booking.end
  const ended=booking.cancelled || minute>=booking.end
  useEffect(()=>{const element=dialog.current; element?.showModal(); return()=>element?.close()},[])
  async function generate() {
    setBusy(true);setMessage('')
    try { setPass(await apiRequest<PassResult>(`/reservations/${booking.key}/pass`,'POST',{})) }
    catch(error){setMessage(error instanceof Error?error.message:'Unable to create a pass.')}
    finally{setBusy(false)}
  }
  async function unlock() {
    if(!pass)return
    setBusy(true);setMessage('')
    try { const result=await apiRequest<{message:string}>('/access/unlock','POST',{code:pass.code});setMessage(result.message);await onChanged() }
    catch(error){setMessage(error instanceof Error?error.message:'Access could not be verified.')}
    finally{setBusy(false)}
  }
  return <dialog ref={dialog} onCancel={onClose} className="m-auto w-[min(420px,calc(100%_-_2rem))] rounded-3xl border-0 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
    <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-extrabold">Mobile access pass</h2><button className={button} onClick={onClose} aria-label="Close access pass">Close</button></div>
    <p className="mt-3 text-sm font-bold text-blue-700">{booking.id} · {fmt(booking.start)}–{fmt(booking.end)}</p>
    <p className="mt-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Simulated access control. This pass does not operate physical campus locks.</p>
    <p className={`mt-4 font-bold ${active?'text-emerald-700':'text-slate-600'}`}>{booking.cancelled?'Reservation cancelled':ended?'Reservation ended':active?'Pass time window is active':`Valid from ${fmt(booking.start)}`}</p>
    {pass && <div className="mt-4 rounded-xl border-2 border-dashed border-blue-200 bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">TEMPORARY PASS CODE</p><p className="mt-2 break-all font-mono text-xl font-extrabold tracking-wide">{pass.code}</p><p className="mt-2 text-xs text-slate-500">A new pass revokes your previous code.</p></div>}
    {message && <p role="status" className="mt-3 rounded-xl bg-slate-100 p-3 text-sm leading-6">{message}</p>}
    <div className="mt-5 grid gap-2"><button disabled={busy||ended} className={`${button} bg-blue-600 text-white`} onClick={()=>void generate()}>{busy?'Working…':pass?'Generate new pass':'Generate pass'}</button><button disabled={busy||!pass||!active} className={`${button} bg-emerald-50 text-emerald-800`} onClick={()=>void unlock()}>Simulate unlock</button></div>
    <p className="mt-3 text-xs leading-5 text-slate-500">Simulation time: {fmt(minute)}. The server checks the owner, time window, cancellation, maintenance, and access permissions before releasing the simulated lock.</p>
  </dialog>
}
