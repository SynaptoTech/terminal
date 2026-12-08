import { app } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import WebSocket from 'ws'
import * as ssh from '../src/main/ssh'
import * as telnet from '../src/main/telnet'
import * as ftp from '../src/main/ftp'
import * as vnc from '../src/main/vnc'
import * as rdp from '../src/main/rdp'
import * as term from '../src/main/term'
import { getFs } from '../src/main/remotefs'
import type { Profile } from '../src/main/store'

app.setPath('userData', join(tmpdir(), 'st-e2e-' + Date.now()))
const results: [string, boolean, string][] = []
const check = async (name: string, fn: () => Promise<string | void>): Promise<void> => {
  console.log('>> ' + name)
  try {
    results.push([name, true, (await fn()) || ''])
    console.log('   ok ' + results[results.length-1][2])
  } catch (e) {
    results.push([name, false, String((e as Error).message ?? e)])
    console.log('   FALHA ' + results[results.length-1][2])
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
let out = ''
const sender: any = { isDestroyed: () => false, send: (ch: string, _id: string, d: string) => ch === 'term:data' && (out += d) }
const base = { id: 'x', name: 't', authType: 'password', username: 'test', password: 'test123' } as const
const P = (o: Partial<Profile>): Profile => ({ ...base, protocol: 'ssh', host: '127.0.0.1', port: 22, ...o }) as Profile

app.whenReady().then(async () => {
  const work = join(tmpdir(), 'st-work-' + Date.now())
  await fs.mkdir(join(work, 'dir/sub'), { recursive: true })
  const big = Buffer.alloc(3_000_000).map((_, i) => (i * 7) & 255)
  await fs.writeFile(join(work, 'big.bin'), big)
  await fs.writeFile(join(work, 'dir/a.txt'), 'arquivo A')
  await fs.writeFile(join(work, 'dir/sub/b.txt'), 'arquivo B')
  const same = async (a: string, b: string) => {
    if (!(await fs.readFile(a)).equals(await fs.readFile(b))) throw new Error('conteúdo diferente: ' + b)
  }
  const noop = () => undefined

  let sid = ''
  await check('SSH conecta e executa comando', async () => {
    sid = await ssh.connect(P({ port: 2222, forwards: '18022:127.0.0.1:2222' }), sender, 100, 30)
    await wait(1500)
    term.write(sid, 'echo SYN$((40+2))\n')
    await wait(1000)
    if (!out.includes('SYN42')) throw new Error('saída: ' + out.slice(-200))
  })
  await check('SSH túnel local (porta 18022)', async () => {
    const net = await import('net')
    const banner = await new Promise<string>((res, rej) => {
      const s = net.connect(18022, '127.0.0.1')
      s.once('data', (d) => { res(d.toString()); s.destroy() })
      s.once('error', rej)
      s.once('close', () => rej(new Error('fechado sem dados; terminal: ' + out.slice(-150))))
    })
    if (!banner.startsWith('SSH-')) throw new Error(banner)
    return banner.trim()
  })
  const R = '/config'
  await check('SFTP listar', async () => {
    const r = await getFs(sid).list('.')
    return `${r.path} (${r.entries.length} itens)`
  })
  await check('SFTP upload/download arquivo 3 MB', async () => {
    await getFs(sid).upload(join(work, 'big.bin'), R + '/sftp.bin', noop, 'sftp')
    await getFs(sid).download(R + '/sftp.bin', join(work, 'sftp.bin'), false, noop, 'sftp')
    await same(join(work, 'big.bin'), join(work, 'sftp.bin'))
  })
  await check('SFTP pasta recursiva + mkdir/rename/remove', async () => {
    await getFs(sid).upload(join(work, 'dir'), R + '/sdir', noop, 'sftp')
    await getFs(sid).rename(R + '/sdir', R + '/sdir2')
    await getFs(sid).download(R + '/sdir2', join(work, 'sdir'), true, noop, 'sftp')
    await same(join(work, 'dir/sub/b.txt'), join(work, 'sdir/sub/b.txt'))
    await getFs(sid).remove(R + '/sdir2', true)
    await getFs(sid).remove(R + '/sftp.bin', false)
  })
  await check('SCP upload/download arquivo 3 MB', async () => {
    let prog = 0
    await getFs(sid).upload(join(work, 'big.bin'), R + '/scp.bin', (_n, d) => (prog = d), 'scp')
    await getFs(sid).download(R + '/scp.bin', join(work, 'scp.bin'), false, noop, 'scp')
    await same(join(work, 'big.bin'), join(work, 'scp.bin'))
    return `progresso final ${prog} bytes`
  })
  await check('SCP pasta recursiva', async () => {
    await getFs(sid).upload(join(work, 'dir'), R + '/scpdir', noop, 'scp')
    await getFs(sid).download(R + '/scpdir', join(work, 'scpdir'), true, noop, 'scp')
    await same(join(work, 'dir/a.txt'), join(work, 'scpdir/a.txt'))
    await same(join(work, 'dir/sub/b.txt'), join(work, 'scpdir/sub/b.txt'))
    await getFs(sid).remove(R + '/scpdir', true)
  })
  await check('SSH host key: bloqueia chave alterada', async () => {
    const store = await import('../src/main/store')
    await store.checkHost('127.0.0.1:2222', 'x') // já gravada
    const ok = await store.checkHost('127.0.0.1:2222', 'FALSO')
    if (ok) throw new Error('aceitou chave diferente')
  })
  term.close(sid)

  await check('Telnet conecta e executa comando', async () => {
    out = ''
    const t = await telnet.connect(P({ protocol: 'telnet', port: 2323 }), sender, 100, 30)
    await wait(1500)
    term.write(t, 'echo TEL$((40+2))\r\n')
    await wait(1000)
    term.close(t)
    if (!out.includes('TEL42')) throw new Error('saída: ' + JSON.stringify(out.slice(-200)))
  })

  await check('FTP listar/upload/download/pasta/remover', async () => {
    const f = await ftp.connect(P({ protocol: 'ftp', port: 2121 }))
    const fs1 = getFs(f)
    const l = await fs1.list('.')
    const H = l.path.replace(/\/$/, '')
    await fs1.upload(join(work, 'big.bin'), H + '/ftp.bin', noop)
    await fs1.download(H + '/ftp.bin', join(work, 'ftp.bin'), false, noop)
    await same(join(work, 'big.bin'), join(work, 'ftp.bin'))
    await fs1.upload(join(work, 'dir'), H + '/fdir', noop)
    await fs1.download(H + '/fdir', join(work, 'fdir'), true, noop)
    await same(join(work, 'dir/sub/b.txt'), join(work, 'fdir/sub/b.txt'))
    await fs1.mkdir(H + '/novo')
    await fs1.rename(H + '/novo', H + '/novo2')
    await fs1.remove(H + '/novo2', true)
    await fs1.remove(H + '/fdir', true)
    await fs1.remove(H + '/ftp.bin', false)
    const after = await fs1.list(H)
    fs1.close?.()
    return `cwd ${l.path}, restam ${after.entries.length} itens`
  })

  const rfbBanner = async (url: string) =>
    new Promise<string>((res, rej) => {
      const ws = new WebSocket(url)
      ws.once('message', (d) => { res(d.toString().trim()); ws.close() })
      ws.once('error', rej)
      setTimeout(() => rej(new Error('sem resposta')), 8000)
    })
  await check('VNC ponte direta (handshake RFB)', async () => {
    const b = await vnc.open(P({ protocol: 'vnc', port: 5901 }))
    const r = await rfbBanner(b.url)
    vnc.close(b.id)
    if (!r.startsWith('RFB')) throw new Error(r)
    return r
  })
  await check('VNC via túnel SSH', async () => {
    const b = await vnc.open(P({ protocol: 'vnc', host: 'host.docker.internal', port: 5901 }), P({ port: 2222 }))
    const r = await rfbBanner(b.url).catch(async () => {
      vnc.close(b.id)
      const b2 = await vnc.open(P({ protocol: 'vnc', host: '172.17.0.1', port: 5901 }), P({ port: 2222 }))
      const r2 = await rfbBanner(b2.url)
      vnc.close(b2.id)
      return r2
    })
    vnc.close(b.id)
    if (!r.startsWith('RFB')) throw new Error(r)
    return r
  })
  await check('VNC ponte rejeita token errado', async () => {
    const b = await vnc.open(P({ protocol: 'vnc', port: 5901 }))
    const bad = b.url.replace(/\/[^/]+$/, '/errado')
    const r = await rfbBanner(bad).then(() => 'abriu', () => 'recusou')
    vnc.close(b.id)
    if (r !== 'recusou') throw new Error('aceitou token errado')
  })

  await check('RDP via guacd (recebe imagem da tela)', async () => {
    const s = { guacdHost: '127.0.0.1', guacdPort: 4822 }
    const url = await rdp.open(P({ protocol: 'rdp', port: 3390, username: 'ubuntu', password: 'ubuntu' }), s, 1024, 768)
    const got = await new Promise<string[]>((res, rej) => {
      const ws = new WebSocket(url, 'guacamole')
      const ops = new Set<string>()
      ws.on('message', (d) => {
        for (const ins of d.toString().split(';')) {
          const m = ins.match(/^\d+\.([a-z]+)/)
          if (m) ops.add(m[1])
          if (m?.[1] === 'error') { ws.close(); rej(new Error(ins)) }
        }
        if (ops.has('img') || ops.has('png')) { ws.close(); res([...ops]) }
      })
      ws.on('error', rej)
      setTimeout(() => { ws.close(); rej(new Error('sem imagem; instruções: ' + [...ops].join(','))) }, 25000)
    })
    return 'instruções: ' + got.join(',')
  })

  for (const [n, ok, info] of results) console.log(`${ok ? 'PASSOU' : 'FALHOU'}  ${n}${info ? '  — ' + info : ''}`)
  app.exit(results.every((r) => r[1]) ? 0 : 1)
})
