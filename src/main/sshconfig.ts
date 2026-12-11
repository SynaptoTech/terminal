import { promises as fs } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { listProfiles, saveProfile, Profile } from './store'

interface Entry {
  alias: string
  opts: Record<string, string>
}

/** Lê ~/.ssh/config (e os Include simples) e devolve os blocos Host sem curingas. */
async function parse(file: string, seen = new Set<string>()): Promise<Entry[]> {
  if (seen.has(file)) return []
  seen.add(file)
  let text = ''
  try {
    text = await fs.readFile(file, 'utf8')
  } catch {
    return []
  }
  const out: Entry[] = []
  let cur: Entry[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const m = line.match(/^(\S+)\s*=?\s*(.+)$/)
    if (!m) continue
    const key = m[1].toLowerCase()
    const val = m[2].replace(/^"|"$/g, '')
    if (key === 'include') {
      for (const inc of val.split(/\s+/)) {
        const path = inc.replace(/^~/, homedir())
        const full = path.startsWith('/') ? path : join(homedir(), '.ssh', path)
        if (full.includes('*')) {
          const dir = full.slice(0, full.lastIndexOf('/'))
          const re = new RegExp('^' + full.slice(full.lastIndexOf('/') + 1).replace(/\./g, '\\.').replace(/\*/g, '.*') + '$')
          for (const n of await fs.readdir(dir).catch(() => [] as string[])) if (re.test(n)) out.push(...(await parse(join(dir, n), seen)))
        } else out.push(...(await parse(full, seen)))
      }
    } else if (key === 'host') {
      cur = val.split(/\s+/).filter((a) => !/[*?!]/.test(a)).map((alias) => ({ alias, opts: {} }))
      out.push(...cur)
    } else if (key === 'match') cur = []
    else for (const e of cur) if (!(key in e.opts)) e.opts[key] = val
  }
  return out
}

/** Cria conexões a partir do ~/.ssh/config. Pula as que já existem (mesmo nome). */
export async function importSshConfig(): Promise<{ added: number; skipped: number }> {
  const entries = await parse(join(homedir(), '.ssh', 'config'))
  if (!entries.length) throw new Error('Nenhum host encontrado em ~/.ssh/config')
  const existing = await listProfiles()
  const byName = new Map(existing.map((p) => [p.name, p.id]))
  let added = 0
  let skipped = 0
  const pending: { p: Profile; jump?: string }[] = []
  for (const { alias, opts } of entries) {
    if (byName.has(alias)) {
      skipped++
      continue
    }
    const key = opts.identityfile?.replace(homedir(), '~')
    const p: Profile = {
      id: randomUUID(),
      name: alias,
      protocol: 'ssh',
      host: opts.hostname ?? alias,
      port: +(opts.port ?? 22),
      username: opts.user ?? '',
      authType: key ? 'key' : 'agent',
      keyPath: key,
      group: 'Importados do ssh config',
      x11: /^yes$/i.test(opts.forwardx11 ?? '') || undefined,
      forwards: opts.localforward ? opts.localforward.replace(/^(\d+)\s+([^:]+):(\d+)$/, '$1:$2:$3') : undefined
    }
    byName.set(alias, p.id)
    pending.push({ p, jump: opts.proxyjump?.split(',')[0].replace(/^[^@]*@/, '').replace(/:\d+$/, '') })
    added++
  }
  for (const { p, jump } of pending) await saveProfile({ ...p, jumpId: jump ? byName.get(jump) : undefined })
  return { added, skipped }
}
