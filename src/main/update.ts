import { app, BrowserWindow } from 'electron'
import { spawn, execFile } from 'child_process'
import { createWriteStream, promises as fsp } from 'fs'
import { join, resolve } from 'path'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import * as store from './store'
import type { UpdateState } from '../shared/update'

// Mesmo esquema do Orla e do Synapto Bot: consulta a versão mais nova, mostra no Sobre,
// baixa o pacote e instala ao reiniciar. Fonte: releases públicas do GitHub.
const REPO = 'SynaptoTech/terminal'
const API = `https://api.github.com/repos/${REPO}/releases/latest`
const UA = 'Synapto-Terminal'
const CHECK_EVERY = 6 * 60 * 60 * 1000

let current: UpdateState = { state: 'idle' }
let assetUrl = ''
let staged = ''
let busy = false

function setState(s: UpdateState): UpdateState {
  current = s
  BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('update:state', s))
  return s
}

const archKey = (): string => (process.arch === 'arm64' ? 'arm64' : 'x64')

/** Caminho do .app em uso (…/Terminal.app/Contents/MacOS/Terminal), ou null em modo de desenvolvimento. */
function bundlePath(): string | null {
  if (process.platform !== 'darwin' || !app.isPackaged) return null
  const p = resolve(app.getPath('exe'), '..', '..', '..')
  return p.endsWith('.app') ? p : null
}

function newer(a: string, b: string): boolean {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d > 0
  }
  return false
}

function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((res, rej) => execFile(cmd, args, (err, out) => (err ? rej(err) : res(out))))
}

export function getState(): UpdateState {
  return current
}

/** Consulta a release mais nova. Sem atualização, volta para "current". */
export async function check(): Promise<UpdateState> {
  if (busy || current.state === 'downloading' || current.state === 'ready') return current
  setState({ state: 'checking' })
  try {
    const res = await fetch(API, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': UA },
      signal: AbortSignal.timeout(10000)
    })
    if (!res.ok) throw new Error('http ' + res.status)
    const rel = (await res.json()) as { tag_name: string; html_url: string; assets: { name: string; browser_download_url: string }[] }
    const version = rel.tag_name.replace(/^v/, '')
    if (!newer(version, app.getVersion())) return setState({ state: 'current' })
    const asset = rel.assets.find((a) => a.name.endsWith(`-${archKey()}.zip`))
    assetUrl = asset?.browser_download_url ?? ''
    return setState({ state: 'available', version, pageUrl: rel.html_url, canInstall: !!assetUrl && !!bundlePath() })
  } catch {
    return setState({ state: 'failed', error: 'network' })
  }
}

/** Baixa o pacote da versão encontrada e deixa pronto para instalar ao reiniciar. */
export async function download(): Promise<UpdateState> {
  if (current.state !== 'available' || !current.canInstall || !assetUrl) return current
  if (!bundlePath()) return setState({ state: 'failed', error: 'notInstalled' })
  const { version } = current
  busy = true
  const dir = join(app.getPath('userData'), 'update')
  const zip = join(dir, 'update.zip')
  try {
    await fsp.rm(dir, { recursive: true, force: true })
    await fsp.mkdir(dir, { recursive: true })
    const res = await fetch(assetUrl, { headers: { 'User-Agent': UA }, redirect: 'follow' })
    if (!res.ok || !res.body) throw new Error('http ' + res.status)
    const total = Number(res.headers.get('content-length')) || 0
    let got = 0
    let shown = -1
    setState({ state: 'downloading', version, progress: 0 })
    const reader = Readable.fromWeb(res.body as never)
    reader.on('data', (chunk: Buffer) => {
      got += chunk.length
      if (!total) return
      const pct = Math.min(100, Math.floor((got * 100) / total))
      if (pct !== shown) {
        shown = pct
        setState({ state: 'downloading', version, progress: pct })
      }
    })
    await pipeline(reader, createWriteStream(zip))
    await run('/usr/bin/ditto', ['-x', '-k', zip, dir])
    // baixado pelo próprio app, do GitHub do projeto: sem quarentena o macOS não barra a versão nova
    await run('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', join(dir, 'Terminal.app')]).catch(() => undefined)
    const v = (await run('/usr/libexec/PlistBuddy', ['-c', 'Print CFBundleShortVersionString', join(dir, 'Terminal.app/Contents/Info.plist')])).trim()
    if (!newer(v, app.getVersion())) throw new Error('pacote sem versão nova')
    await fsp.rm(zip, { force: true })
    staged = join(dir, 'Terminal.app')
    return setState({ state: 'ready', version })
  } catch {
    return setState({ state: 'failed', error: 'download' })
  } finally {
    busy = false
  }
}

/** Fecha o app e troca o bundle instalado pelo baixado; depois reabre. */
export function restart(): boolean {
  const target = bundlePath()
  if (current.state !== 'ready' || !staged || !target) return false
  // espera o processo atual sair, troca o bundle por uma cópia completa e reabre
  const script =
    'while kill -0 "$1" 2>/dev/null; do sleep 0.3; done; ' +
    'ditto "$3" "$2.new" && rm -rf "$2" && mv "$2.new" "$2" && open "$2"'
  spawn('/bin/sh', ['-c', script, 'sh', String(process.pid), target, staged], { detached: true, stdio: 'ignore' }).unref()
  app.quit()
  return true
}

/** Verificação automática: logo depois de abrir e a cada 6 horas, se a opção estiver ligada. */
export function startAutoCheck(): void {
  const tick = async (): Promise<void> => {
    if ((await store.getSettings()).autoUpdate) await check()
  }
  setTimeout(() => void tick(), 20000)
  setInterval(() => void tick(), CHECK_EVERY)
}
