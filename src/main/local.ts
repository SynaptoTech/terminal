import { spawn, IPty } from 'node-pty'
import { randomUUID } from 'crypto'
import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join, basename } from 'path'
import type { WebContents } from 'electron'
import * as term from './term'

export interface Shell {
  id: string
  name: string
  path: string
  args: string[]
}

function which(cmd: string): string | undefined {
  const dirs = (process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':')
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', ''] : ['']
  for (const d of dirs) for (const e of exts) {
    const p = join(d, cmd + e)
    if (existsSync(p)) return p
  }
  return undefined
}

/** Shells disponíveis nesta máquina; o primeiro é o padrão do sistema. */
export function listShells(): Shell[] {
  const out: Shell[] = []
  const add = (id: string, name: string, path: string | undefined, args: string[] = []): void => {
    if (path && existsSync(path) && !out.some((s) => s.path === path)) out.push({ id, name, path, args })
  }
  if (process.platform === 'win32') {
    const sys = process.env.SystemRoot ?? 'C:\\Windows'
    add('powershell', 'Windows PowerShell', join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoLogo'])
    add('pwsh', 'PowerShell 7', which('pwsh') ?? 'C:\\Program Files\\PowerShell\\7\\pwsh.exe', ['-NoLogo'])
    add('cmd', 'Prompt de Comando (cmd)', process.env.ComSpec ?? join(sys, 'System32', 'cmd.exe'))
    add('gitbash', 'Git Bash', 'C:\\Program Files\\Git\\bin\\bash.exe', ['--login', '-i'])
    add('wsl', 'WSL (Linux)', join(sys, 'System32', 'wsl.exe'))
    return out
  }
  const def = process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/bash')
  add('default', `${basename(def)} (padrão do sistema)`, def, ['-l'])
  let listed: string[] = []
  try {
    listed = readFileSync('/etc/shells', 'utf8').split('\n').filter((l) => l.startsWith('/'))
  } catch {
    listed = ['/bin/zsh', '/bin/bash', '/bin/sh']
  }
  for (const p of listed) {
    const n = basename(p)
    if (['zsh', 'bash', 'fish', 'sh', 'nu', 'tcsh', 'ksh'].includes(n)) add(p, n, p, n === 'sh' ? [] : ['-l'])
  }
  for (const extra of ['/opt/homebrew/bin/fish', '/usr/local/bin/fish', '/opt/homebrew/bin/bash'])
    add(extra, basename(extra) + ' (Homebrew)', extra, ['-l'])
  return out
}

export function connect(shellId: string | undefined, sender: WebContents, cols = 80, rows = 24): { id: string; name: string } {
  const shells = listShells()
  const sh = shells.find((s) => s.id === shellId) ?? shells[0]
  if (!sh) throw new Error('Nenhum shell encontrado nesta máquina')
  const id = randomUUID()
  const env: Record<string, string> = { ...(process.env as Record<string, string>), TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'SynaptoTerminal' }
  if (process.platform !== 'win32' && !env.LANG) env.LANG = 'en_US.UTF-8'
  const p: IPty = spawn(sh.path, sh.args, { name: 'xterm-256color', cols, rows, cwd: homedir(), env })
  const ev = term.emitter(id, sender)
  p.onData((d) => ev.data(d))
  p.onExit(() => ev.closed())
  term.register(id, {
    write: (d) => p.write(d),
    resize: (c, r) => {
      try {
        p.resize(Math.max(c, 1), Math.max(r, 1))
      } catch {
        /* já encerrado */
      }
    },
    close: () => p.kill()
  })
  return { id, name: sh.name.replace(/ \(.*\)$/, '') }
}
