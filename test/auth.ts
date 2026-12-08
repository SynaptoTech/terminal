import { app } from 'electron'
import { join } from 'path'
import { tmpdir } from 'os'
import * as ssh from '../src/main/ssh'
import type { Profile } from '../src/main/store'
app.setPath('userData', join(tmpdir(), 'st-auth-' + Date.now()))
const P = (o: Partial<Profile>) => ({ id: 'x', name: 't', protocol: 'ssh', host: '127.0.0.1', port: 2222, username: 'test', ...o }) as Profile
const cases: [string, Partial<Profile>, boolean][] = [
  ['Senha correta', { authType: 'password', password: 'test123' }, true],
  ['Senha errada', { authType: 'password', password: 'errada' }, false],
  ['Chave ed25519 sem passphrase', { authType: 'key', keyPath: '/tmp/stk/plain' }, true],
  ['Chave RSA com passphrase', { authType: 'key', keyPath: '/tmp/stk/pass', passphrase: 'segredo' }, true],
  ['Chave RSA passphrase errada', { authType: 'key', keyPath: '/tmp/stk/pass', passphrase: 'x' }, false],
  ['SSH agent', { authType: 'agent' }, true]
]
app.whenReady().then(async () => {
  for (const [n, o, expect] of cases) {
    let ok = false, msg = ''
    try { (await ssh.openClient(P(o))).end(); ok = true } catch (e) { msg = (e as Error).message }
    console.log(`${ok === expect ? 'PASSOU' : 'FALHOU'}  ${n} → ${ok ? 'conectou' : 'recusou: ' + msg}`)
  }
  app.exit(0)
})
