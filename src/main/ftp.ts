import { Client, FileType } from 'basic-ftp'
import { randomUUID } from 'crypto'
import { promises as fs } from 'fs'
import type { Profile } from './store'
import { setFs, RemoteFs, FileItem } from './remotefs'

/** basic-ftp só faz uma operação por vez: serializa tudo numa fila. */
export async function connect(profile: Profile): Promise<string> {
  const id = randomUUID()
  const client = new Client(30000)
  await client.access({
    host: profile.host,
    port: profile.port || 21,
    user: profile.username || 'anonymous',
    password: profile.password ?? '',
    secure: profile.protocol === 'ftps',
    secureOptions: profile.insecureTls ? { rejectUnauthorized: false } : undefined
  })
  let chain: Promise<unknown> = Promise.resolve()
  const run = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = chain.then(fn, fn)
    chain = next.catch(() => undefined)
    return next
  }

  const self: RemoteFs = {
    list: (path) =>
      run(async () => {
        if (path && path !== '.') await client.cd(path)
        const cwd = await client.pwd()
        const list = await client.list()
        return {
          path: cwd,
          entries: list
            .filter((e) => e.name !== '.' && e.name !== '..')
            .map<FileItem>((e) => ({
              name: e.name,
              isDir: e.type === FileType.Directory,
              size: e.size,
              mtime: e.modifiedAt?.getTime() ?? 0
            }))
        }
      }),
    mkdir: (path) => run(() => client.send('MKD ' + path).then(() => undefined)),
    rename: (a, b) => run(() => client.rename(a, b).then(() => undefined)),
    remove: (path, isDir) => run(() => (isDir ? client.removeDir(path) : client.remove(path).then(() => undefined))),
    upload: (local, remote, onP) =>
      run(async () => {
        const st = await fs.stat(local)
        client.trackProgress((i) => onP(local, i.bytes, st.isDirectory() ? i.bytes : st.size))
        try {
          if (st.isDirectory()) {
            const back = await client.pwd()
            await client.ensureDir(remote)
            await client.uploadFromDir(local)
            await client.cd(back)
          } else await client.uploadFrom(local, remote)
        } finally {
          client.trackProgress()
        }
      }),
    download: (remote, local, isDir, onP) =>
      run(async () => {
        let total = 0
        if (!isDir) total = await client.size(remote).catch(() => 0)
        client.trackProgress((i) => onP(remote, i.bytes, total || i.bytes))
        try {
          if (isDir) {
            await fs.mkdir(local, { recursive: true })
            const back = await client.pwd()
            await client.downloadToDir(local, remote)
            await client.cd(back)
          } else await client.downloadTo(local, remote)
        } finally {
          client.trackProgress()
        }
      }),
    close: () => client.close()
  }
  setFs(id, self)
  return id
}

