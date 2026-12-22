import { app, safeStorage } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import { randomUUID } from 'crypto'

export type Protocol = 'ssh' | 'telnet' | 'ftp' | 'ftps' | 'vnc' | 'rdp' | 'mosh' | 'serial'

export interface Profile {
  id: string
  name: string
  protocol: Protocol
  host: string
  port: number
  username: string
  authType: 'password' | 'key' | 'agent'
  keyPath?: string
  group?: string
  /** RDP: domínio Windows */
  domain?: string
  /** VNC: conectar através deste perfil SSH (túnel) */
  tunnelId?: string
  /** SSH: encaminhamentos locais, um por linha: "8080:localhost:80" */
  forwards?: string
  /** FTPS: aceitar certificado inválido/autoassinado */
  insecureTls?: boolean
  /** SSH/Mosh: passar antes por este perfil SSH (jump host / ProxyJump) */
  jumpId?: string
  /** SSH: encaminhar janelas X11 (precisa do XQuartz no Mac) */
  x11?: boolean
  /** Serial: velocidade (baud) */
  baud?: number
  password?: string
  passphrase?: string
}

export type PublicProfile = Omit<Profile, 'password' | 'passphrase'> & {
  hasPassword: boolean
  hasPassphrase: boolean
}

export interface Settings {
  // aparência
  fontFamily: string
  fontSize: number
  fontWeight: string
  lineHeight: number
  letterSpacing: number
  theme: string
  cursorStyle: 'block' | 'bar' | 'underline'
  cursorBlink: boolean
  uiZoom: number
  // terminal
  scrollback: number
  copyOnSelect: boolean
  rightClickPaste: boolean
  bell: boolean
  confirmClose: boolean
  // conexões
  keepaliveInterval: number
  keepaliveCountMax: number
  readyTimeout: number
  termType: string
  // arquivos
  showHidden: boolean
  confirmDelete: boolean
  localShell: string
  // desktop remoto
  guacdHost: string
  guacdPort: number
  // avisos
  notifyDone: boolean
  autoReconnect: boolean
  // atualizações
  autoUpdate: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  fontFamily: 'Menlo',
  fontSize: 13,
  fontWeight: 'normal',
  lineHeight: 1.2,
  letterSpacing: 0,
  theme: 'tokyo-night',
  cursorStyle: 'block',
  cursorBlink: true,
  uiZoom: 1,
  scrollback: 10000,
  copyOnSelect: false,
  rightClickPaste: false,
  bell: false,
  confirmClose: true,
  keepaliveInterval: 15,
  keepaliveCountMax: 3,
  readyTimeout: 20,
  termType: 'xterm-256color',
  showHidden: true,
  confirmDelete: true,
  localShell: '',
  guacdHost: '127.0.0.1',
  guacdPort: 4822,
  notifyDone: true,
  autoReconnect: false,
  autoUpdate: true
}

type StoredProfile = Omit<Profile, 'password' | 'passphrase'> & { pw?: string; pp?: string }

interface Disk {
  profiles: StoredProfile[]
  hosts: Record<string, string>
  settings?: Partial<Settings>
  /** grupos (inclusive vazios), na ordem de exibição, e os recolhidos */
  groups?: string[]
  collapsed?: string[]
  snippets?: Snippet[]
}

const file = (): string => join(app.getPath('userData'), 'data.json')

const enc = (s?: string): string | undefined => {
  if (!s) return undefined
  return safeStorage.isEncryptionAvailable()
    ? 'e:' + safeStorage.encryptString(s).toString('base64')
    : 'p:' + Buffer.from(s).toString('base64')
}
const dec = (s?: string): string | undefined => {
  if (!s) return undefined
  const raw = Buffer.from(s.slice(2), 'base64')
  return s.startsWith('e:') ? safeStorage.decryptString(raw) : raw.toString()
}

async function read(): Promise<Disk> {
  try {
    const d = JSON.parse(await fs.readFile(file(), 'utf8')) as Disk
    d.profiles = d.profiles.map((p) => ({ ...p, protocol: p.protocol ?? 'ssh' }))
    return d
  } catch {
    return { profiles: [], hosts: {} }
  }
}
async function write(d: Disk): Promise<void> {
  await fs.mkdir(app.getPath('userData'), { recursive: true })
  await fs.writeFile(file(), JSON.stringify(d, null, 2), { mode: 0o600 })
}

const toPublic = (p: StoredProfile): PublicProfile => {
  const { pw, pp, ...rest } = p
  return { ...rest, hasPassword: !!pw, hasPassphrase: !!pp }
}

export async function listProfiles(): Promise<PublicProfile[]> {
  return (await read()).profiles.map(toPublic)
}

export async function getProfile(id: string): Promise<Profile | undefined> {
  const p = (await read()).profiles.find((x) => x.id === id)
  if (!p) return undefined
  const { pw, pp, ...rest } = p
  return { ...rest, password: dec(pw), passphrase: dec(pp) }
}

export async function saveProfile(p: Profile): Promise<PublicProfile[]> {
  const d = await read()
  const old = d.profiles.find((x) => x.id === p.id)
  const { password, passphrase, ...rest } = p
  const clean = { ...rest } as StoredProfile & { hasPassword?: boolean; hasPassphrase?: boolean }
  delete clean.hasPassword
  delete clean.hasPassphrase
  const item: StoredProfile = {
    ...clean,
    pw: password ? enc(password) : old?.pw,
    pp: passphrase ? enc(passphrase) : old?.pp
  }
  if (p.protocol === 'ssh' && p.authType !== 'password') item.pw = undefined
  d.profiles = old ? d.profiles.map((x) => (x.id === p.id ? item : x)) : [...d.profiles, item]
  await write(d)
  return d.profiles.map(toPublic)
}

export async function deleteProfile(id: string): Promise<PublicProfile[]> {
  const d = await read()
  d.profiles = d.profiles.filter((x) => x.id !== id)
  await write(d)
  return d.profiles.map(toPublic)
}

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await read()).settings ?? {}) }
}
export async function saveSettings(s: Partial<Settings>): Promise<Settings> {
  const d = await read()
  d.settings = { ...DEFAULT_SETTINGS, ...(d.settings ?? {}), ...s }
  await write(d)
  return getSettings()
}

export async function listHosts(): Promise<{ host: string; fingerprint: string }[]> {
  return Object.entries((await read()).hosts).map(([host, fingerprint]) => ({ host, fingerprint }))
}
export async function forgetHost(host: string): Promise<void> {
  const d = await read()
  delete d.hosts[host]
  await write(d)
}

export interface Groups {
  groups: string[]
  collapsed: string[]
}
export async function getGroups(): Promise<Groups> {
  const d = await read()
  const used = d.profiles.map((p) => p.group).filter(Boolean) as string[]
  const groups = [...(d.groups ?? [])]
  for (const g of used) if (!groups.includes(g)) groups.push(g)
  return { groups, collapsed: d.collapsed ?? [] }
}
export async function saveGroups(g: Partial<Groups>): Promise<Groups> {
  const d = await read()
  if (g.groups) d.groups = g.groups
  if (g.collapsed) d.collapsed = g.collapsed
  await write(d)
  return getGroups()
}
export async function renameGroup(from: string, to: string): Promise<{ groups: Groups; profiles: PublicProfile[] }> {
  const d = await read()
  const cur = (await getGroups()).groups
  d.groups = cur.includes(to) ? cur.filter((x) => x !== from) : cur.map((x) => (x === from ? to : x))
  d.collapsed = (d.collapsed ?? []).map((x) => (x === from ? to : x))
  d.profiles = d.profiles.map((p) => (p.group === from ? { ...p, group: to } : p))
  await write(d)
  return { groups: await getGroups(), profiles: d.profiles.map(toPublic) }
}
/** Exclui o grupo; as conexões vão para "Sem grupo". */
export async function deleteGroup(name: string): Promise<{ groups: Groups; profiles: PublicProfile[] }> {
  const d = await read()
  d.groups = (await getGroups()).groups.filter((x) => x !== name)
  d.collapsed = (d.collapsed ?? []).filter((x) => x !== name)
  d.profiles = d.profiles.map((p) => (p.group === name ? { ...p, group: undefined } : p))
  await write(d)
  return { groups: await getGroups(), profiles: d.profiles.map(toPublic) }
}
export async function moveProfile(id: string, group: string): Promise<PublicProfile[]> {
  const d = await read()
  d.profiles = d.profiles.map((p) => (p.id === id ? { ...p, group: group || undefined } : p))
  await write(d)
  return d.profiles.map(toPublic)
}

/** Confiança no primeiro uso (TOFU): grava a impressão digital e rejeita se mudar. */
export async function checkHost(key: string, fingerprint: string): Promise<boolean> {
  const d = await read()
  const known = d.hosts[key]
  if (!known) {
    d.hosts[key] = fingerprint
    await write(d)
    return true
  }
  return known === fingerprint
}

export interface Snippet {
  id: string
  name: string
  cmd: string
}
export async function getSnippets(): Promise<Snippet[]> {
  return (await read()).snippets ?? []
}
export async function saveSnippets(list: Snippet[]): Promise<Snippet[]> {
  const d = await read()
  d.snippets = list
  await write(d)
  return list
}

/** Exporta conexões, grupos e comandos salvos. Senhas só se pedido (em texto puro). */
export async function exportData(withSecrets: boolean): Promise<string> {
  const d = await read()
  const profiles = d.profiles.map((p) => {
    const { pw, pp, ...rest } = p
    return withSecrets ? { ...rest, password: dec(pw), passphrase: dec(pp) } : rest
  })
  return JSON.stringify({ app: 'synapto-terminal', version: 1, profiles, groups: d.groups ?? [], snippets: d.snippets ?? [] }, null, 2)
}

/** Importa; conexões com o mesmo id são atualizadas, as demais adicionadas. */
export async function importData(json: string): Promise<{ added: number; updated: number }> {
  const inc = JSON.parse(json) as { profiles?: Profile[]; groups?: string[]; snippets?: Snippet[] }
  if (!Array.isArray(inc.profiles)) throw new Error('Arquivo inválido: não há conexões')
  let added = 0
  let updated = 0
  for (const p of inc.profiles) {
    if (!p.host && p.protocol !== 'serial') continue
    const exists = (await read()).profiles.some((x) => x.id === p.id)
    await saveProfile({ ...p, id: p.id || randomUUID(), protocol: p.protocol ?? 'ssh' })
    if (exists) updated++
    else added++
  }
  const d = await read()
  d.groups = [...new Set([...(d.groups ?? []), ...(inc.groups ?? [])])]
  const ids = new Set((d.snippets ?? []).map((x) => x.id))
  d.snippets = [...(d.snippets ?? []), ...(inc.snippets ?? []).filter((x) => !ids.has(x.id))]
  await write(d)
  return { added, updated }
}
