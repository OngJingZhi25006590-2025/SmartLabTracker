import type { IncomingMessage, ServerResponse } from 'node:http'
export const appBase: string
export function createBackend(options?: { filename?: string; seed?: boolean; basePath?: string; publicOrigin?: string }): Promise<{
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<boolean>
  close: () => void
}>
