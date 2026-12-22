import { app, BrowserWindow, ipcMain, shell, nativeImage, dialog } from 'electron'
import { promises as fsp } from 'fs'
import { homedir } from 'os'
import { connect as tcpConnect } from 'net'
import { join } from 'path'
import * as store from './store'
import * as ssh from './ssh'
import * as telnet from './telnet'
import * as local from './local'
import * as ftp from './ftp'
import * as vnc from './vnc'
import * as rdp from './rdp'
import * as mosh from './mosh'
import * as serial from './serial'
import { importSshConfig } from './sshconfig'
import * as term from './term'
import * as localfs from './localfs'
import { getFs, dropFs, dropAll, Mode } from './remotefs'
import * as update from './update'
import { buildMenu } from './menu'
import { langFromLocale } from '../shared/i18n'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    backgroundColor: '#1a1b26',
    icon: join(__dirname, '../../assets/icon.png'),
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('did-finish-load', async () => win.webContents.setZoomFactor((await store.getSettings()).uiZoom))
  if (process.env['ELECTRON_RENDERER_URL']) win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

async function need(id: string): Promise<store.Profile> {
  const p = await store.getProfile(id)
  if (!p) throw new Error('Perfil não encontrado')
  return p
}

function register(): void {
  const h = ipcMain.handle.bind(ipcMain)
  h('profiles:list', () => store.listProfiles())
  h('profiles:save', (_e, p) => store.saveProfile(p))
  h('profiles:delete', (_e, id) => store.deleteProfile(id))
  h('groups:get', () => store.getGroups())
  h('groups:save', (_e, g) => store.saveGroups(g))
  h('groups:rename', (_e, a, b) => store.renameGroup(a, b))
  h('groups:delete', (_e, n) => store.deleteGroup(n))
  h('profiles:move', (_e, id, g) => store.moveProfile(id, g))
  h('settings:get', () => store.getSettings())
  h('settings:save', async (_e, s) => {
    const r = await store.saveSettings(s)
    BrowserWindow.getAllWindows().forEach((w) => w.webContents.setZoomFactor(r.uiZoom))
    return r
  })
  h('keys:list', async () => {
    const dir = join(homedir(), '.ssh')
    try {
      const names = await fsp.readdir(dir)
      const out: string[] = []
      for (const n of names) {
        if (n.endsWith('.pub') || /^(known_hosts|config|authorized_keys)/.test(n) || n.startsWith('.')) continue
        const head = (await fsp.readFile(join(dir, n), 'utf8').catch(() => '')).slice(0, 60)
        if (head.includes('PRIVATE KEY')) out.push('~/.ssh/' + n)
      }
      return out
    } catch {
      return []
    }
  })
  h('keys:pick', async (e) => {
    const w = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showOpenDialog(w, {
      title: 'Escolher chave privada',
      defaultPath: join(homedir(), '.ssh'),
      properties: ['openFile', 'showHiddenFiles']
    })
    if (r.canceled || !r.filePaths[0]) return null
    return r.filePaths[0].replace(homedir(), '~')
  })
  // testa sem salvar: usa os dados do formulário; segredos vazios = mantém os salvos
  h('profiles:test', async (_e, p: store.Profile) => {
    const saved = await store.getProfile(p.id)
    const prof = { ...p, password: p.password || saved?.password, passphrase: p.passphrase || saved?.passphrase }
    const t0 = Date.now()
    if (prof.protocol === 'serial') {
      const ports = await serial.listPorts()
      if (!ports.some((x) => x.path === prof.host)) throw new Error('Porta não encontrada')
    } else if (prof.protocol === 'ssh' || prof.protocol === 'mosh') {
      const c = await ssh.openClient(prof)
      c.end()
    } else {
      await new Promise<void>((res, rej) => {
        const sock = tcpConnect({ host: prof.host, port: prof.port })
        sock.setTimeout(8000, () => { sock.destroy(); rej(new Error('Tempo esgotado')) })
        sock.once('connect', () => { sock.destroy(); res() })
        sock.once('error', rej)
      })
    }
    return Date.now() - t0
  })
  h('hosts:list', () => store.listHosts())
  h('hosts:forget', (_e, host) => store.forgetHost(host))

  // terminal: SSH ou Telnet
  h('term:connect', async (e, profileId: string, cols: number, rows: number) => {
    const p = await need(profileId)
    if (p.protocol === 'telnet') return telnet.connect(p, e.sender, cols, rows)
    if (p.protocol === 'mosh') return mosh.connect(p, e.sender, cols, rows)
    if (p.protocol === 'serial') return serial.connect(p, e.sender)
    return ssh.connect(p, e.sender, cols, rows)
  })
  h('serial:list', () => serial.listPorts())
  h('deps:check', () => {
    const { existsSync } = require('fs') as typeof import('fs')
    const mac = process.platform === 'darwin'
    return {
      brew: !!mosh.find('brew'),
      mosh: !!mosh.find('mosh'),
      xquartz: !mac || existsSync('/Applications/Utilities/XQuartz.app') || existsSync('/opt/X11/bin/Xquartz')
    }
  })
  h('sshconfig:import', () => importSshConfig())
  h('snippets:get', () => store.getSnippets())
  h('snippets:save', (_e, l) => store.saveSnippets(l))
  h('data:export', async (e, withSecrets: boolean) => {
    const w = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showSaveDialog(w, { title: 'Exportar conexões', defaultPath: join(homedir(), 'Downloads', 'synapto-conexoes.json'), filters: [{ name: 'JSON', extensions: ['json'] }] })
    if (r.canceled || !r.filePath) return null
    await fsp.writeFile(r.filePath, await store.exportData(withSecrets), { mode: 0o600 })
    return r.filePath
  })
  h('data:import', async (e) => {
    const w = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showOpenDialog(w, { title: 'Importar conexões', filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] })
    if (r.canceled || !r.filePaths[0]) return null
    return store.importData(await fsp.readFile(r.filePaths[0], 'utf8'))
  })
  h('log:start', async (e, id: string, name: string) => {
    const w = BrowserWindow.fromWebContents(e.sender)!
    const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')
    const r = await dialog.showSaveDialog(w, { title: 'Gravar sessão em arquivo', defaultPath: join(homedir(), 'Documents', `${name.replace(/[^\w.-]+/g, '_')}-${stamp}.log`) })
    if (r.canceled || !r.filePath) return null
    term.startLog(id, r.filePath)
    return r.filePath
  })
  h('log:stop', (_e, id: string) => term.stopLog(id))
  h('log:reveal', (_e, f: string) => shell.showItemInFolder(f))
  h('local:shells', () => local.listShells())
  h('local:open', async (e, shellId: string | undefined, cols: number, rows: number) =>
    local.connect(shellId || (await store.getSettings()).localShell || undefined, e.sender, cols, rows)
  )
  ipcMain.on('term:write', (_e, id: string, d: string) => term.write(id, d))
  ipcMain.on('term:resize', (_e, id: string, c: number, r: number) => term.resize(id, c, r))
  h('term:close', (_e, id) => term.close(id))

  // FTP / FTPS: sessão só de arquivos
  h('ftp:connect', async (_e, profileId: string) => ftp.connect(await need(profileId)))
  h('fs:close', (_e, id) => dropFs(id))

  // arquivos remotos (SFTP/SCP da sessão SSH, ou FTP)
  h('remote:list', (_e, id, p) => getFs(id).list(p))
  h('remote:mkdir', (_e, id, p) => getFs(id).mkdir(p))
  h('remote:rename', (_e, id, a, b) => getFs(id).rename(a, b))
  h('remote:remove', (_e, id, p, d) => getFs(id).remove(p, d))
  h('local:list', (_e, p) => localfs.list(p))
  h('local:mkdir', (_e, p) => localfs.mkdir(p))
  h('local:rename', (_e, a, b) => localfs.rename(a, b))
  h('local:remove', (_e, p) => localfs.remove(p))
  h('transfer:upload', (e, id, tid, local, remote, mode: Mode) =>
    getFs(id).upload(local, remote, (n, d, t) => e.sender.send('transfer:progress', tid, n, d, t), mode)
  )
  h('transfer:download', (e, id, tid, remote, local, isDir, mode: Mode) =>
    getFs(id).download(remote, local, isDir, (n, d, t) => e.sender.send('transfer:progress', tid, n, d, t), mode)
  )

  // VNC (noVNC) — opcionalmente via túnel SSH
  h('vnc:open', async (_e, profileId: string) => {
    const p = await need(profileId)
    const tunnel = p.tunnelId ? await need(p.tunnelId) : undefined
    return { ...(await vnc.open(p, tunnel)), password: p.password ?? '' }
  })
  h('vnc:close', (_e, id) => vnc.close(id))

  // RDP (Guacamole)
  h('rdp:open', async (_e, profileId: string, w: number, hgt: number) =>
    rdp.open(await need(profileId), await store.getSettings(), w, hgt)
  )
  h('rdp:startGuacd', () => rdp.startGuacdDocker())
}

// Mantém a pasta de dados fixa, mesmo que o bundle se chame "Terminal" no macOS
app.setName("Synapto Terminal")
if (!app.commandLine.hasSwitch("user-data-dir")) app.setPath("userData", join(app.getPath("appData"), "Synapto Terminal"))

app.setAboutPanelOptions({ applicationName: "Synapto Terminal", applicationVersion: app.getVersion(), copyright: "© Synapto · MIT", website: "https://github.com/SynaptoTech/terminal" })
ipcMain.handle("app:version", () => app.getVersion())
ipcMain.handle("open:url", (_e, url: string) => { if (/^https?:\/\//i.test(url)) return shell.openExternal(url) })
// idioma da interface, lido de forma síncrona pelo preload (sem piscar em outro idioma)
ipcMain.on("app:locale", (e) => { e.returnValue = langFromLocale(app.getLocale()) })
ipcMain.handle("update:get", () => update.getState())
ipcMain.handle("update:check", () => update.check())
ipcMain.handle("update:download", () => update.download())
ipcMain.handle("update:restart", () => update.restart())

app.whenReady().then(() => {
  // em modo dev o Dock mostraria o ícone do Electron
  if (process.platform === 'darwin' && !app.isPackaged)
    app.dock?.setIcon(nativeImage.createFromPath(join(__dirname, '../../assets/icon.png')))
  buildMenu()
  register()
  createWindow()
  update.startAutoCheck()
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow())
})
app.on('before-quit', () => {
  term.closeAll()
  dropAll()
  vnc.closeAll()
})
app.on('window-all-closed', () => app.quit())
