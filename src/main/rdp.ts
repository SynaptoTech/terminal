import { createCipheriv, randomBytes } from 'crypto'
import { createServer, connect as tcp } from 'net'
import { execFile } from 'child_process'
import type { Profile, Settings } from './store'
import GuacamoleLite from 'guacamole-lite'

/**
 * RDP via Apache Guacamole: guacd (daemon nativo, roda em Docker) faz o RDP,
 * guacamole-lite expõe um WebSocket local e o renderer desenha com guacamole-common-js.
 */
const KEY = randomBytes(32)
let server: { port: number; guacd: string } | undefined
let gl: { close?: () => void } | undefined

async function freePort(): Promise<number> {
  return new Promise((res, rej) => {
    const s = createServer()
    s.listen(0, '127.0.0.1', () => {
      const p = (s.address() as { port: number }).port
      s.close(() => res(p))
    })
    s.on('error', rej)
  })
}

async function ensureServer(s: Settings): Promise<number> {
  const key = `${s.guacdHost}:${s.guacdPort}`
  if (server && server.guacd === key) return server.port
  gl?.close?.()
  const port = await freePort()
  gl = new GuacamoleLite(
    { port, host: '127.0.0.1' },
    { host: s.guacdHost, port: s.guacdPort },
    { crypt: { cypher: 'AES-256-CBC', key: KEY }, log: { level: 'ERRORS' } }
  )
  server = { port, guacd: key }
  return port
}

function token(obj: unknown): string {
  const iv = randomBytes(16)
  const c = createCipheriv('aes-256-cbc', KEY, iv)
  const value = c.update(JSON.stringify(obj), 'utf8', 'base64') + c.final('base64')
  return Buffer.from(JSON.stringify({ iv: iv.toString('base64'), value })).toString('base64')
}

export function guacdReachable(s: Settings): Promise<boolean> {
  return new Promise((res) => {
    const sock = tcp({ host: s.guacdHost, port: s.guacdPort })
    sock.setTimeout(1500, () => {
      sock.destroy()
      res(false)
    })
    sock.once('connect', () => {
      sock.destroy()
      res(true)
    })
    sock.once('error', () => res(false))
  })
}

/** Sobe o guacd em Docker (imagem oficial guacamole/guacd). */
export function startGuacdDocker(): Promise<string> {
  // apps abertos pelo Finder não herdam o PATH do shell
  const bins = ['docker', `${process.env.HOME}/.docker/bin/docker`, '/usr/local/bin/docker', '/opt/homebrew/bin/docker']
  const run = (i: number, args: string[]): Promise<string> =>
    new Promise((res, rej) =>
      execFile(bins[i], args, (e, out, err) => {
        if (e && (e as NodeJS.ErrnoException).code === 'ENOENT' && i + 1 < bins.length) return run(i + 1, args).then(res, rej)
        if (e) return rej(new Error((err || e.message).trim()))
        res(out.trim())
      })
    )
  return run(0, ['start', 'synapto-guacd']).catch(() =>
    run(0, ['run', '-d', '--name', 'synapto-guacd', '--restart', 'unless-stopped', '-p', '127.0.0.1:4822:4822', 'guacamole/guacd'])
  )
}

export async function open(profile: Profile, s: Settings, width: number, height: number): Promise<string> {
  if (!(await guacdReachable(s)))
    throw new Error(`GUACD_OFFLINE: o serviço guacd não responde em ${s.guacdHost}:${s.guacdPort}`)
  const port = await ensureServer(s)
  // guacd em Docker não enxerga "localhost" do Mac: troca pelo host do Docker
  const host = /^(localhost|127\.0\.0\.1)$/.test(profile.host) ? 'host.docker.internal' : profile.host
  const t = token({
    connection: {
      type: 'rdp',
      settings: {
        hostname: host,
        port: String(profile.port || 3389),
        username: profile.username,
        password: profile.password ?? '',
        domain: profile.domain ?? '',
        security: 'any',
        'ignore-cert': true,
        'enable-wallpaper': false,
        'resize-method': 'display-update',
        width,
        height,
        dpi: 96
      }
    }
  })
  return `ws://127.0.0.1:${port}/?token=${encodeURIComponent(t)}`
}
