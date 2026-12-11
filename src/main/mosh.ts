import { spawn } from 'node-pty'
import { randomUUID } from 'crypto'
import { existsSync } from 'fs'
import { homedir } from 'os'
import type { WebContents } from 'electron'
import { Profile, getProfile } from './store'
import * as term from './term'

export const find = (bin: string): string | undefined =>
  ['/opt/homebrew/bin/', '/usr/local/bin/', '/usr/bin/']
    .map((d) => d + bin)
    .concat((process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':').map((d) => d + '/' + bin))
    .find((p) => existsSync(p))

/** Mosh: usa o programa mosh instalado; a autenticação inicial passa pelo ssh do sistema. */
export async function connect(profile: Profile, sender: WebContents, cols = 80, rows = 24): Promise<string> {
  const mosh = find('mosh')
  if (!mosh) throw new Error('Mosh não está instalado neste computador. No Mac: brew install mosh. No servidor também é preciso o mosh-server.')
  const ssh = ['ssh', '-p', String(profile.port || 22)]
  if (profile.authType === 'key' && profile.keyPath) ssh.push('-i', profile.keyPath.replace(/^~/, homedir()))
  if (profile.jumpId) {
    const j = await getProfile(profile.jumpId)
    if (j) ssh.push('-J', `${j.username ? j.username + '@' : ''}${j.host}:${j.port || 22}`)
  }
  const target = `${profile.username ? profile.username + '@' : ''}${profile.host}`
  const id = randomUUID()
  const env: Record<string, string> = { ...(process.env as Record<string, string>), TERM: 'xterm-256color', LANG: process.env.LANG || 'en_US.UTF-8' }
  env.PATH = `/opt/homebrew/bin:/usr/local/bin:${env.PATH ?? ''}`
  const p = spawn(mosh, [`--ssh=${ssh.join(' ')}`, target], { name: 'xterm-256color', cols, rows, cwd: homedir(), env })
  const ev = term.emitter(id, sender)
  let sentPw = false
  p.onData((d) => {
    ev.data(d)
    // responde à pergunta de senha do ssh uma vez, se houver senha salva
    if (!sentPw && profile.password && /password:\s*$/i.test(d)) {
      sentPw = true
      p.write(profile.password + '\r')
    }
  })
  p.onExit(() => ev.closed())
  term.register(id, {
    write: (d) => p.write(d),
    resize: (c, r) => {
      try {
        p.resize(Math.max(c, 1), Math.max(r, 1))
      } catch {
        /* encerrado */
      }
    },
    close: () => p.kill()
  })
  return id
}
