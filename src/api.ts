export type Role = 'Student' | 'Faculty Admin'
export type User = { id: string; matricNo: string; name: string; role: Role }

const apiRoot = `${import.meta.env.BASE_URL}api`
export async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiRoot}${path}`, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  let result
  try { result = await response.json() } catch { throw new Error('The account server is unavailable. Please try again.') }
  if (!response.ok) {
    if (response.status === 401 && path !== '/login') window.dispatchEvent(new Event('smartlab:session-expired'))
    throw new Error(result.error || 'The request could not be completed.')
  }
  return result as T
}
