import { WebSocketServer } from 'ws'
import { connect as tcp, Socket } from 'net'
import { randomUUID } from 'crypto'
import type { Duplex } from 'stream'
import type { Client } from 'ssh2'
import type { Profile } from './store'
import { openClient } from './ssh'

/**
 * Ponte WebSocket → TCP para o noVNC. Escuta só em 127.0.0.1, porta aleatória,
 * e aceita apenas uma conexão com o token certo. Opcionalmente passa por um túnel SSH.
 */
interface Bridge {
  wss: WebSocketServer
  ssh?: Client
}
const bridges = new Map<string, Bridge>()

export async function open(profile: Profile, tunnel?: Profile): Promise<{ id: string; url: string }> {
  const id = randomUUID()
  const token = randomUUID()
  const ssh = tunnel ? await openClient(tunnel) : undefined
  const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 })
  await new Promise<void>((r) => wss.once('listening', () => r()))
  bridges.set(id, { wss, ssh })

  wss.on('connection', async (ws, req) => {
    if (!req.url?.includes(token)) return ws.close()
    let sock: Duplex
    try {
      sock = ssh
        ? await new Promise<Duplex>((res, rej) =>
            ssh.forwardOut('127.0.0.1', 0, profile.host, profile.port || 5900, (e, ch) => (e ? rej(e) : res(ch)))
          )
        : await new Promise<Socket>((res, rej) => {
            const s = tcp({ host: profile.host, port: profile.port || 5900 })
            s.once('connect', () => res(s))
            s.once('error', rej)
          })
    } catch (e) {
      ws.close(1011, String((e as Error).message).slice(0, 100))
      return
    }
    sock.on('data', (d: Buffer) => ws.readyState === ws.OPEN && ws.send(d))
    sock.on('close', () => ws.close())
    sock.on('error', () => ws.close())
    ws.on('message', (d: Buffer) => sock.write(d))
    ws.on('close', () => sock.destroy())
  })
  const port = (wss.address() as { port: number }).port
  return { id, url: `ws://127.0.0.1:${port}/${token}` }
}

export function close(id: string): void {
  const b = bridges.get(id)
  if (!b) return
  bridges.delete(id)
  b.wss.clients.forEach((c) => c.terminate())
  b.wss.close()
  b.ssh?.end()
}
export function closeAll(): void {
  for (const id of [...bridges.keys()]) close(id)
}
