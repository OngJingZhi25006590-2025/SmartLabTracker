import { useCallback, useEffect, useState } from 'react'
import { defaultNavigation, navigationHash, parseNavigation, type Navigation } from './navigation'
import { createAppData, isAppData, type AppData, type Room, type BookingRequest } from './model'
import { apiRequest, type User } from './api'
import type { PlatformSnapshot } from './platform-types'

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

const emptyData = createAppData()
export function useAppData(user: User | null) {
  const [snapshot, setSnapshot] = useState<{ userId: string; data: AppData } | null>(null)
  const [error, setError] = useState('')
  const userId = user?.id
  const refresh = useCallback(async () => {
    if (!userId) return
    const result = await apiRequest<{ state: AppData }>('/state')
    if (!isAppData(result.state)) throw new Error('The saved room data is invalid.')
    setSnapshot({ userId, data: result.state })
    setError('')
  }, [userId])
  useEffect(() => {
    if (!userId) { setSnapshot(null); setError(''); return }
    let active = true
    const load = () => {
      void apiRequest<{ state: AppData }>('/state').then(result => {
        if (!isAppData(result.state)) throw new Error('The saved room data is invalid.')
        if (active) { setSnapshot({ userId, data: result.state }); setError('') }
      }).catch(problem => { if (active) setError(problem.message) })
    }
    load()
    window.addEventListener('focus', load)
    const timer = window.setInterval(() => { if (!document.hidden) load() }, 2000)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', load) }
  }, [userId])
  async function mutate(path: string, method: string, body?: unknown) {
    try {
      const result = await apiRequest<{ state: AppData; key?: string }>(path, method, body)
      if (!userId || !isAppData(result.state)) throw new Error('The saved room data is invalid.')
      setSnapshot({ userId, data: result.state })
      return result
    } catch (problem) {
      await refresh().catch(() => {})
      throw problem
    }
  }
  return {
    data: snapshot && snapshot.userId === userId ? snapshot.data : emptyData,
    loading: !!userId && snapshot?.userId !== userId,
    error, refresh,
    book: (request: BookingRequest) => mutate('/reservations', 'POST', request),
    cancel: async (key: string) => { await mutate(`/reservations/${encodeURIComponent(key)}/cancel`, 'POST') },
    updateRoom: async (floor: string, item: Room) => { await mutate(`/rooms/${floor}/${item.n}`, 'PATCH', item) },
  }
}

export function usePlatform(user: User | null, onChanged: () => Promise<void>) {
  const [snapshot, setSnapshot] = useState<{ userId: string; value: PlatformSnapshot } | null>(null)
  const [error, setError] = useState('')
  const userId = user?.id
  const refresh = useCallback(async () => {
    if (!userId) return
    const value = await apiRequest<PlatformSnapshot>('/platform')
    setSnapshot({ userId, value }); setError('')
  }, [userId])
  useEffect(() => {
    if (!userId) { setSnapshot(null); setError(''); return }
    let active = true
    const load = () => { void apiRequest<PlatformSnapshot>('/platform').then(value => { if (active) { setSnapshot({ userId, value }); setError('') } }).catch(problem => { if (active) setError(problem.message) }) }
    load()
    const timer = window.setInterval(() => { if (!document.hidden) load() }, 2000)
    return () => { active = false; window.clearInterval(timer) }
  }, [userId])
  async function command(path: string, body: unknown) {
    const result = await apiRequest<{ platform?: PlatformSnapshot; ok: boolean; message?: string }>(path, 'POST', body)
    if (result.platform && userId) setSnapshot({ userId, value: result.platform })
    else await refresh()
    await onChanged()
    return result
  }
  return { value: snapshot?.userId === userId && snapshot ? snapshot.value : null, error, refresh, command }
}

export function useSession() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const expired = () => { setUser(null); setLoading(false) }
    window.addEventListener('smartlab:session-expired', expired)
    void apiRequest<{ user: User | null }>('/session').then(result => {
      if (active) setUser(result.user)
    }).catch(problem => { if (active) setError(problem.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false; window.removeEventListener('smartlab:session-expired', expired) }
  }, [])
  return {
    user, loading, error,
    signIn: async (identifier: string, password: string) => {
      const result = await apiRequest<{ user: User }>('/login', 'POST', { identifier, password })
      setUser(result.user); setError('')
      return result.user
    },
    signOut: async () => { await apiRequest('/logout', 'POST'); setUser(null); setError('') },
  }
}

export { defaultNavigation }
