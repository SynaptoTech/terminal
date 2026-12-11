import { Client, ClientChannel, SFTPWrapper, FileEntryWithStats } from 'ssh2'
import { randomUUID } from 'crypto'
import { promises as fs } from 'fs'
import { createServer, Server } from 'net'
import { posix, join } from 'path'
import { homedir } from 'os'
import type { WebContents } from 'electron'
import { Profile, checkHost, getSettings, getProfile } from './store'
import { connect as netConnect } from 'net'
import * as term from './term'
import { setFs, dropFs, FileItem, Progress, RemoteFs } from './remotefs'
import { scpUpload, scpDownload } from './scp'

/** Abre (e autentica) um cliente SSH a partir de um perfil. */
export async function openClient(profile: Profile, depth = 0): Promise<Client> {
  const client = new Client()
  // jump host: abre a conexão intermediária e passa por ela até o destino
  let jump: Client | undefined
  if (profile.jumpId) {
    if (depth > 4) throw new Error('Cadeia de servidores intermediários longa demais')
    const jp = await getProfile(profile.jumpId)
    if (!jp) throw new Error('Servidor intermediário não encontrado')
    jump = await openClient(jp, depth + 1)
  }
  const port = profile.port || 22
  const st = await getSettings()
  const cfg: Record<string, unknown> = {
    host: profile.host,
    port,
    username: profile.username,
    keepaliveInterval: st.keepaliveInterval * 1000,
    keepaliveCountMax: st.keepaliveCountMax,
    readyTimeout: st.readyTimeout * 1000,
    hostHash: 'sha256',
    hostVerifier: (hash: string, cb: (ok: boolean) => void) => {
      checkHost(`${profile.host}:${port}`, hash).then(cb, () => cb(false))
    }
  }
  if (jump) {
    cfg.sock = await new Promise((res, rej) =>
      jump!.forwardOut('127.0.0.1', 0, profile.host, port, (e, ch) => (e ? rej(new Error('Servidor intermediário recusou: ' + e.message)) : res(ch)))
    )
    client.on('close', () => jump!.end())
  }
  if (profile.authType === 'key') {
    if (!profile.keyPath) throw new Error('Caminho da chave não informado')
    cfg.privateKey = await fs.readFile(profile.keyPath.replace(/^~/, homedir()))
    if (profile.passphrase) cfg.passphrase = profile.passphrase
  } else if (profile.authType === 'agent') {
    cfg.agent = process.platform === 'win32' ? 'pageant' : process.env.SSH_AUTH_SOCK
  } else {
    cfg.password = profile.password
    cfg.tryKeyboard = true
    client.on('keyboard-interactive', (_n, _i, _l, prompts, finish) =>
      finish(prompts.map(() => profile.password ?? ''))
    )
  }
  await new Promise<void>((resolve, reject) => {
    client.once('ready', resolve)
    client.once('error', (e) =>
      reject(
        /verification failed/i.test(e.message)
          ? new Error('A chave do servidor mudou desde a última conexão (possível ataque MITM). Conexão bloqueada.')
          : e
      )
    )
    client.connect(cfg)
  })
  return client
}

/** Encaminhamentos locais "portaLocal:hostRemoto:portaRemota". */
function startForwards(client: Client, spec: string, log: (s: string) => void): Server[] {
  const servers: Server[] = []
  for (const line of spec.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)) {
    const m = line.match(/^(\d+):([^:]+):(\d+)$/)
    if (!m) {
      log(`\r\n\x1b[31m[túnel] formato inválido: ${line}\x1b[0m\r\n`)
      continue
    }
    const [, lp, rh, rp] = m
    const srv = createServer((sock) => {
      client.forwardOut('127.0.0.1', sock.remotePort ?? 0, rh, +rp, (err, ch) => {
        if (err) {
          log(`\r\n\x1b[31m[túnel ${line}] servidor recusou: ${err.message}\x1b[0m\r\n`)
          return sock.destroy()
        }
        sock.pipe(ch).pipe(sock)
        sock.on('error', () => ch.close())
        ch.on('error', () => sock.destroy())
      })
    })
    srv.on('error', (e) => log(`\r\n\x1b[31m[túnel ${line}] ${e.message}\x1b[0m\r\n`))
    srv.listen(+lp, '127.0.0.1', () => log(`\x1b[32m[túnel] 127.0.0.1:${lp} → ${rh}:${rp}\x1b[0m\r\n`))
    servers.push(srv)
  }
  return servers
}

export async function connect(profile: Profile, sender: WebContents, cols = 80, rows = 24): Promise<string> {
  const id = randomUUID()
  const client = await openClient(profile)
  const termType = (await getSettings()).termType || 'xterm-256color'
  const shell = await new Promise<ClientChannel>((resolve, reject) =>
    client.shell({ term: termType, cols, rows }, profile.x11 ? { x11: true } : {}, (err, s) => (err ? reject(err) : resolve(s)))
  )
  const ev = term.emitter(id, sender)
  if (profile.x11) {
    // encaminha janelas X11 para o servidor X local (XQuartz no Mac)
    client.on('x11', (_info, accept) => {
      const ch = accept()
      const disp = process.env.DISPLAY ?? ''
      const m = disp.match(/^(?:([^:]*):)?(\d+)/)
      const n = m ? +m[2] : 0
      const sock = disp.startsWith('/') || !m?.[1] ? netConnect(disp.startsWith('/') ? disp : `/tmp/.X11-unix/X${n}`) : netConnect(6000 + n, m[1])
      sock.on('error', () => {
        ev.data('\r\n\x1b[33m[X11] Não achei um servidor X local. No Mac instale o XQuartz (xquartz.org).\x1b[0m\r\n')
        ch.close()
      })
      sock.pipe(ch).pipe(sock)
    })
  }
  const forwards = profile.forwards ? startForwards(client, profile.forwards, ev.data) : []
  let closed = false
  const shutdown = (): void => {
    if (closed) return
    closed = true
    forwards.forEach((s) => s.close())
    dropFs(id)
    client.end()
    ev.closed()
  }
  term.register(id, {
    write: (d) => shell.write(d),
    resize: (c, r) => shell.setWindow(r, c, 0, 0),
    close: shutdown
  })
  setFs(id, sshFs(client))
  shell.on('data', (d: Buffer) => ev.data(d.toString('utf8')))
  shell.stderr.on('data', (d: Buffer) => ev.data(d.toString('utf8')))
  shell.on('close', shutdown)
  client.on('close', shutdown)
  client.on('error', shutdown)
  return id
}

// ---------- SFTP / SCP sobre a mesma conexão ----------

const p = <T>(fn: (cb: (err: Error | null | undefined, v: T) => void) => void): Promise<T> =>
  new Promise((res, rej) => fn((e, v) => (e ? rej(e) : res(v))))
const pv = (fn: (cb: (err?: Error | null) => void) => void): Promise<void> =>
  new Promise((res, rej) => fn((e) => (e ? rej(e) : res())))

function sshFs(client: Client): RemoteFs {
  let sftpP: Promise<SFTPWrapper> | undefined
  const sftp = (): Promise<SFTPWrapper> =>
    (sftpP ??= new Promise((res, rej) => client.sftp((e, f) => (e ? rej(e) : res(f)))))

  const readdir = async (path: string): Promise<FileEntryWithStats[]> => {
    const s = await sftp()
    return p<FileEntryWithStats[]>((cb) => s.readdir(path, cb))
  }

  const self: RemoteFs = {
    async list(path) {
      const s = await sftp()
      const real = await p<string>((cb) => s.realpath(path || '.', cb))
      const list = await readdir(real)
      return {
        path: real,
        entries: list
          .filter((e) => e.filename !== '.' && e.filename !== '..')
          .map<FileItem>((e) => ({
            name: e.filename,
            isDir: e.attrs.isDirectory(),
            size: e.attrs.size,
            mtime: e.attrs.mtime * 1000
          }))
      }
    },
    async mkdir(path) {
      const s = await sftp()
      await pv((cb) => s.mkdir(path, cb))
    },
    async rename(a, b) {
      const s = await sftp()
      await pv((cb) => s.rename(a, b, cb))
    },
    async remove(path, isDir) {
      const s = await sftp()
      if (!isDir) return pv((cb) => s.unlink(path, cb))
      for (const e of await readdir(path))
        await self.remove(posix.join(path, e.filename), e.attrs.isDirectory())
      await pv((cb) => s.rmdir(path, cb))
    },
    async upload(local, remote, onP: Progress, mode) {
      if (mode === 'scp') return scpUpload(client, local, remote, onP)
      const s = await sftp()
      const st = await fs.stat(local)
      if (st.isDirectory()) {
        await pv((cb) => s.mkdir(remote, cb)).catch(() => undefined) // já existe
        for (const n of await fs.readdir(local)) await self.upload(join(local, n), posix.join(remote, n), onP, mode)
        return
      }
      await pv((cb) => s.fastPut(local, remote, { step: (t, _c, total) => onP(local, t, total) }, cb))
    },
    async download(remote, local, isDir, onP: Progress, mode) {
      if (mode === 'scp') return scpDownload(client, remote, local, isDir, onP)
      const s = await sftp()
      if (isDir) {
        await fs.mkdir(local, { recursive: true })
        for (const e of await readdir(remote))
          await self.download(posix.join(remote, e.filename), join(local, e.filename), e.attrs.isDirectory(), onP, mode)
        return
      }
      await pv((cb) => s.fastGet(remote, local, { step: (t, _c, total) => onP(remote, t, total) }, cb))
    }
  }
  return self
}
