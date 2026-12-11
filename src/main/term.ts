import type { WebContents } from 'electron'
import { createWriteStream, WriteStream } from 'fs'

/** Registro genérico de sessões de terminal (SSH, Telnet). */
export interface TermSession {
  write: (d: string) => void
  resize: (cols: number, rows: number) => void
  close: () => void
}
const terms = new Map<string, TermSession>()
const logs = new Map<string, WriteStream>()
const strip = (s: string): string =>
  s.replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>78]/g, '').replace(/\r(?!\n)/g, '')

/** Grava tudo o que aparece no terminal em um arquivo (sem códigos de cor). */
export function startLog(id: string, file: string): void {
  stopLog(id)
  const w = createWriteStream(file, { flags: 'a' })
  w.write(`--- Synapto Terminal · ${new Date().toLocaleString()} ---\n`)
  logs.set(id, w)
}
export function stopLog(id: string): void {
  logs.get(id)?.end()
  logs.delete(id)
}

export function register(id: string, s: TermSession): void {
  terms.set(id, s)
}
export function emitter(id: string, sender: WebContents): { data: (d: string) => void; closed: () => void } {
  return {
    data: (d) => {
      logs.get(id)?.write(strip(d))
      if (!sender.isDestroyed()) sender.send('term:data', id, d)
    },
    closed: () => {
      if (!terms.has(id)) return
      terms.delete(id)
      stopLog(id)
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
