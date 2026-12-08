import type { WebContents } from 'electron'

/** Registro genérico de sessões de terminal (SSH, Telnet). */
export interface TermSession {
  write: (d: string) => void
  resize: (cols: number, rows: number) => void
  close: () => void
}
const terms = new Map<string, TermSession>()

export function register(id: string, s: TermSession): void {
  terms.set(id, s)
}
export function emitter(id: string, sender: WebContents): { data: (d: string) => void; closed: () => void } {
  return {
    data: (d) => !sender.isDestroyed() && sender.send('term:data', id, d),
    closed: () => {
      if (!terms.has(id)) return
      terms.delete(id)
      if (!sender.isDestroyed()) sender.send('term:close', id)
    }
  }
}
export const write = (id: string, d: string): void => terms.get(id)?.write(d)
export const resize = (id: string, c: number, r: number): void => terms.get(id)?.resize(c, r)
export function close(id: string): void {
  const t = terms.get(id)
  terms.delete(id)
  t?.close()
}
export function closeAll(): void {
  for (const id of [...terms.keys()]) close(id)
}
