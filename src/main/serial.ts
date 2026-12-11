import { randomUUID } from 'crypto'
import type { WebContents } from 'electron'
import type { Profile } from './store'
import * as term from './term'

/* eslint-disable @typescript-eslint/no-explicit-any */
let lib: any
function load(): any {
  if (lib) return lib
  try {
    lib = require('serialport')
    return lib
  } catch {
    throw new Error('Suporte a porta serial não está instalado nesta versão (biblioteca "serialport").')
  }
}

export async function listPorts(): Promise<{ path: string; label: string }[]> {
  try {
    const ports = await load().SerialPort.list()
    return ports.map((p: any) => ({ path: p.path, label: [p.path, p.manufacturer].filter(Boolean).join(' · ') }))
  } catch {
    return []
  }
}

/** Abre a porta serial do perfil (host = caminho da porta, ex. /dev/tty.usbserial-1410 ou COM3). */
export async function connect(profile: Profile, sender: WebContents): Promise<string> {
  const { SerialPort } = load()
  const port = new SerialPort({ path: profile.host, baudRate: profile.baud || 115200, autoOpen: false })
  await new Promise<void>((res, rej) => port.open((e: Error | null) => (e ? rej(e) : res())))
  const id = randomUUID()
  const ev = term.emitter(id, sender)
  ev.data(`\x1b[32m[serial] ${profile.host} @ ${profile.baud || 115200} baud\x1b[0m\r\n`)
  port.on('data', (d: Buffer) => ev.data(d.toString('utf8')))
  port.on('close', () => ev.closed())
  port.on('error', () => ev.closed())
  term.register(id, {
    write: (d) => port.write(d),
    resize: () => undefined,
    close: () => port.isOpen && port.close()
  })
  return id
}
