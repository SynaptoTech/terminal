import { connect as tcp } from 'net'
import { randomUUID } from 'crypto'
import type { WebContents } from 'electron'
import type { Profile } from './store'
import * as term from './term'

const IAC = 255, DONT = 254, DO = 253, WONT = 252, WILL = 251, SB = 250, SE = 240
const ECHO = 1, SGA = 3, TTYPE = 24, NAWS = 31

export async function connect(profile: Profile, sender: WebContents, cols = 80, rows = 24): Promise<string> {
  const id = randomUUID()
  const sock = tcp({ host: profile.host, port: profile.port || 23 })
  await new Promise<void>((res, rej) => {
    sock.once('connect', res)
    sock.once('error', rej)
    sock.setTimeout(15000, () => rej(new Error('Tempo esgotado ao conectar')))
  })
  sock.setTimeout(0)
  const ev = term.emitter(id, sender)
  let size = { cols, rows }
  let nawsOn = false

  const naws = (): void => {
    if (!nawsOn) return
    const b = Buffer.from([IAC, SB, NAWS, size.cols >> 8, size.cols & 255, size.rows >> 8, size.rows & 255, IAC, SE])
    sock.write(b)
  }

  // Parser mínimo de negociação Telnet
  let state = 0
  let cmd = 0
  let sub: number[] = []
  sock.on('data', (buf: Buffer) => {
    const out: number[] = []
    for (const b of buf) {
      if (state === 0) {
        if (b === IAC) state = 1
        else out.push(b)
      } else if (state === 1) {
        if (b === IAC) {
          out.push(IAC)
          state = 0
        } else if (b === SB) {
          sub = []
          state = 3
        } else if (b >= WILL && b <= DONT) {
          cmd = b
          state = 2
        } else state = 0
      } else if (state === 2) {
        const opt = b
        if (cmd === DO) {
          if (opt === NAWS) {
            sock.write(Buffer.from([IAC, WILL, NAWS]))
            nawsOn = true
            naws()
          } else if (opt === TTYPE) sock.write(Buffer.from([IAC, WILL, TTYPE]))
          else sock.write(Buffer.from([IAC, WONT, opt]))
        } else if (cmd === WILL) {
          sock.write(Buffer.from([IAC, opt === ECHO || opt === SGA ? DO : DONT, opt]))
        }
        state = 0
      } else if (state === 3) {
        if (b === IAC) state = 4
        else sub.push(b)
      } else if (state === 4) {
        if (b === SE) {
          if (sub[0] === TTYPE && sub[1] === 1)
            sock.write(Buffer.concat([Buffer.from([IAC, SB, TTYPE, 0]), Buffer.from('XTERM-256COLOR'), Buffer.from([IAC, SE])]))
          state = 0
        } else {
          sub.push(b)
          state = 3
        }
      }
    }
    if (out.length) ev.data(Buffer.from(out).toString('utf8'))
  })
  sock.on('close', () => ev.closed())
  sock.on('error', () => ev.closed())

  term.register(id, {
    write: (d) => sock.write(Buffer.from(d.replace(/\xff/g, '\xff\xff'), 'utf8')),
    resize: (c, r) => {
      size = { cols: c, rows: r }
      naws()
    },
    close: () => sock.destroy()
  })
  return id
}
