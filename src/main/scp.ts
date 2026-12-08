import type { Client, ClientChannel } from 'ssh2'
import { createReadStream, createWriteStream, promises as fs } from 'fs'
import { basename, join, posix } from 'path'
import type { Progress } from './remotefs'

/** Implementação do protocolo SCP (rcp) sobre um canal exec do SSH. */

const q = (s: string): string => `'${s.replace(/'/g, `'\\''`)}'`

class Reader {
  private buf = Buffer.alloc(0)
  private waiters: (() => void)[] = []
  private ended = false
  constructor(private ch: ClientChannel) {
    ch.on('data', (d: Buffer) => {
      this.buf = Buffer.concat([this.buf, d])
      this.wake()
    })
    ch.on('close', () => {
      this.ended = true
      this.wake()
    })
  }
  private wake(): void {
    const w = this.waiters
    this.waiters = []
    w.forEach((f) => f())
  }
  private async need(n: number): Promise<void> {
    while (this.buf.length < n) {
      if (this.ended) throw new Error('SCP: conexão encerrada inesperadamente')
      await new Promise<void>((r) => this.waiters.push(r))
    }
  }
  async take(n: number): Promise<Buffer> {
    await this.need(n)
    const out = this.buf.subarray(0, n)
    this.buf = this.buf.subarray(n)
    return out
  }
  async line(): Promise<string> {
    for (;;) {
      const i = this.buf.indexOf(10)
      if (i >= 0) {
        const l = this.buf.subarray(0, i).toString('utf8')
        this.buf = this.buf.subarray(i + 1)
        return l
      }
      if (this.ended) throw new Error('SCP: conexão encerrada inesperadamente')
      await new Promise<void>((r) => this.waiters.push(r))
    }
  }
  /** Lê uma resposta de confirmação: 0 = ok, 1/2 = erro com mensagem. */
  async ack(): Promise<void> {
    const b = (await this.take(1))[0]
    if (b === 0) return
    throw new Error('SCP: ' + (await this.line()))
  }
}

function exec(client: Client, cmd: string): Promise<ClientChannel> {
  return new Promise((res, rej) => client.exec(cmd, (e, ch) => (e ? rej(e) : res(ch))))
}

const finish = (ch: ClientChannel): Promise<void> =>
  new Promise((res) => {
    ch.end()
    ch.once('close', () => res())
  })

export async function scpUpload(client: Client, local: string, remote: string, onP: Progress): Promise<void> {
  const ch = await exec(client, `scp -r -t ${q(posix.dirname(remote))}`)
  const rd = new Reader(ch)
  await rd.ack()

  const sendFile = async (path: string, name: string): Promise<void> => {
    const st = await fs.stat(path)
    ch.write(`C${(st.mode & 0o777).toString(8).padStart(4, '0')} ${st.size} ${name}\n`)
    await rd.ack()
    let done = 0
    await new Promise<void>((res, rej) => {
      const s = createReadStream(path)
      s.on('data', (c) => {
        done += c.length
        onP(path, done, st.size)
        if (!ch.write(c)) {
          s.pause()
          ch.once('drain', () => s.resume())
        }
      })
      s.on('end', res)
      s.on('error', rej)
    })
    ch.write(Buffer.from([0]))
    await rd.ack()
  }
  const sendDir = async (path: string, name: string): Promise<void> => {
    ch.write(`D0755 0 ${name}\n`)
    await rd.ack()
    for (const d of await fs.readdir(path, { withFileTypes: true })) {
      const child = join(path, d.name)
      if (d.isDirectory()) await sendDir(child, d.name)
      else if (d.isFile()) await sendFile(child, d.name)
    }
    ch.write('E\n')
    await rd.ack()
  }

  const st = await fs.stat(local)
  const name = posix.basename(remote)
  if (st.isDirectory()) await sendDir(local, name)
  else await sendFile(local, name)
  await finish(ch)
}

export async function scpDownload(
  client: Client,
  remote: string,
  local: string,
  isDir: boolean,
  onP: Progress
): Promise<void> {
  const ch = await exec(client, `scp ${isDir ? '-r ' : ''}-f ${q(remote)}`)
  const rd = new Reader(ch)
  const ok = (): boolean => ch.write(Buffer.from([0]))
  // pilha de diretórios locais; o primeiro item recebido usa o nome "local"
  const stack: string[] = []
  let first = true
  const target = (name: string): string => {
    if (first) {
      first = false
      return local
    }
    return join(stack[stack.length - 1], basename(name))
  }

  ok()
  for (;;) {
    let head: Buffer
    try {
      head = await rd.take(1)
    } catch {
      break // fim da transmissão
    }
    const t = String.fromCharCode(head[0])
    if (head[0] === 1 || head[0] === 2) throw new Error('SCP: ' + (await rd.line()))
    const line = await rd.line()
    if (t === 'T') {
      ok()
    } else if (t === 'D') {
      const name = line.split(' ').slice(2).join(' ')
      const dir = target(name)
      await fs.mkdir(dir, { recursive: true })
      stack.push(dir)
      ok()
    } else if (t === 'E') {
      stack.pop()
      ok()
      if (stack.length === 0 && isDir) break
    } else if (t === 'C') {
      const [, sizeS, ...rest] = line.split(' ')
      const size = Number(sizeS)
      const path = target(rest.join(' '))
      ok()
      const out = createWriteStream(path)
      let done = 0
      while (done < size) {
        const chunk = await rd.take(Math.min(65536, size - done))
        done += chunk.length
        if (!out.write(chunk)) await new Promise((r) => out.once('drain', r))
        onP(remote, done, size)
      }
      await new Promise<void>((r) => out.end(r))
      await rd.ack()
      ok()
      if (!isDir) break
    } else {
      throw new Error('SCP: resposta inesperada do servidor')
    }
  }
  await finish(ch)
}
