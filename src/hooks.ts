import { useCallback, useEffect, useState } from 'react'
import { defaultNavigation, navigationHash, parseNavigation, type Navigation } from './navigation'
import { createAppData, isAppData, type AppData } from './model'

export function useNavigation() {
  const [navigation, setNavigation] = useState(() => parseNavigation(window.location.hash))
  useEffect(() => {
    const sync = () => setNavigation(parseNavigation(window.location.hash))
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  const navigate = useCallback((next: Navigation, replace = false) => {
    const hash = navigationHash(next)
    if (hash !== window.location.hash) window.history[replace ? 'replaceState' : 'pushState'](null, '', hash)
    setNavigation(next)
  }, [])
  return [navigation, navigate] as const
}

const dataKey = 'smart-lab-tracker:data:v1'
export function useAppData() {
  const [data, setData] = useState<AppData>(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(dataKey) ?? 'null')
      if (isAppData(saved)) return saved
    } catch { /* Missing, invalid, or unavailable storage uses the demo seed. */ }
    return createAppData()
  })
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    try {
      window.localStorage.setItem(dataKey, JSON.stringify(data))
      setSaved(true)
    } catch { setSaved(false) }
  }, [data])
  return [data, setData, saved] as const
}

export type Role = 'Student' | 'Faculty Admin'
export function useDemoSession() {
  const [role, setRole] = useState<Role | null>(() => {
    try {
      const saved = window.sessionStorage.getItem('smart-lab-tracker:role')
      return saved === 'Student' || saved === 'Faculty Admin' ? saved : null
    } catch { return null }
  })
  const updateRole = (next: Role | null) => {
    setRole(next)
    try {
      if (next) window.sessionStorage.setItem('smart-lab-tracker:role', next)
      else window.sessionStorage.removeItem('smart-lab-tracker:role')
    } catch { /* The demo remains usable when browser storage is disabled. */ }
  }
  return [role, updateRole] as const
}

export { defaultNavigation }
