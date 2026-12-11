import { useEffect, useRef, useState } from 'react'
import { Profile, PROTOCOLS, protoInfo, cleanErr } from '../types'
import { ProtoIcon, IconKey, IconLock, IconShield, IconEye } from './Icons'

type Fwd = { local: string; host: string; remote: string }
const parseFwd = (s?: string): Fwd[] =>
  (s ?? '').split(/[\n,]/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const [local = '', host = '', remote = ''] = l.split(':')
    return { local, host, remote }
  })
const fmtFwd = (f: Fwd[]): string =>
  f.filter((x) => x.local && x.host && x.remote).map((x) => `${x.local}:${x.host}:${x.remote}`).join('\n')

const SHORT: Record<string, string> = { ssh: 'SSH', telnet: 'Telnet', ftp: 'FTP', ftps: 'FTPS', vnc: 'VNC', rdp: 'RDP', mosh: 'Mosh', serial: 'Serial' }
const DESC: Record<string, string> = {
  ssh: 'Terminal + arquivos',
  telnet: 'Terminal sem criptografia',
  ftp: 'Arquivos',
  ftps: 'Arquivos com TLS',
  vnc: 'Tela (Mac/Linux)',
  rdp: 'Tela (Windows)',
  mosh: 'SSH que aguenta internet ruim e troca de rede (precisa do mosh instalado aqui e no servidor)',
  serial: 'Roteadores, switches, Arduino pela porta serial/USB'
}

export default function ProfileForm({
  initial,
  defaultGroup,
  profiles,
  onSave,
  onClose
}: {
  initial?: Profile
  defaultGroup?: string
  profiles: Profile[]
  onSave: (p: Profile) => void
  onClose: () => void
}) {
  const [p, setP] = useState<Profile>(
    initial
      ? { ...initial, protocol: initial.protocol ?? 'ssh' }
      : { id: crypto.randomUUID(), name: '', protocol: 'ssh', host: '', port: 22, username: '', authType: 'password', group: defaultGroup }
  )
  const [fwd, setFwd] = useState<Fwd[]>(parseFwd(initial?.forwards))
  const [keys, setKeys] = useState<string[]>([])
  const [ports, setPorts] = useState<{ path: string; label: string }[]>([])
  useEffect(() => { if (p.protocol === 'serial') window.api.serial.list().then(setPorts) }, [p.protocol])
  const [deps, setDeps] = useState<{ brew: boolean; mosh: boolean; xquartz: boolean } | null>(null)
  const checkDeps = (): void => void window.api.deps().then(setDeps)
  useEffect(checkDeps, [])
  const mac = window.api.platform === 'darwin'
  const install = (brewCmd: string, url: string, linux?: string): void => {
    if (mac && deps?.brew) window.dispatchEvent(new CustomEvent('run-local', { detail: brewCmd }))
    else if (!mac && linux) window.dispatchEvent(new CustomEvent('run-local', { detail: linux }))
    else window.api.openUrl(url)
  }
  const [showPw, setShowPw] = useState(false)
  const [adv, setAdv] = useState(!!(defaultGroup || initial?.forwards || initial?.tunnelId || initial?.group || initial?.insecureTls || initial?.jumpId || initial?.x11))
  const [test, setTest] = useState<{ state: 'idle' | 'run' | 'ok' | 'err'; msg?: string }>({ state: 'idle' })
  const hostRef = useRef<HTMLInputElement>(null)

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setP((x) => ({ ...x, [k]: v }))
    setTest({ state: 'idle' })
  }
  const proto = p.protocol
  const sshLike = proto === 'ssh' || proto === 'mosh'
  const usesPassword = proto !== 'telnet' && proto !== 'serial' && (!sshLike || p.authType === 'password')
  const sshProfiles = profiles.filter((x) => (x.protocol ?? 'ssh') === 'ssh' && x.id !== p.id)
  const groups = [...new Set(profiles.map((x) => x.group).filter(Boolean))] as string[]

  useEffect(() => {
    window.api.keys.list().then(setKeys)
    if (!initial) hostRef.current?.focus()
  }, [])

  useEffect(() => {
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })

  /** Aceita colar "usuario@host:porta" no campo host. */
  const onHost = (v: string): void => {
    const m = v.trim().match(/^(?:([^@\s]+)@)?([^:\s@]+)(?::(\d+))?$/)
    if (m && (m[1] || m[3])) {
      setP((x) => ({ ...x, host: m[2], username: m[1] ?? x.username, port: m[3] ? +m[3] : x.port }))
    } else set('host', v)
  }

  const final = (): Profile => ({ ...p, name: p.name.trim() || p.host, forwards: fmtFwd(fwd) || undefined })
  const valid = !!p.host.trim() && (!sshLike && proto !== 'rdp' ? true : !!p.username.trim()) && (!sshLike || p.authType !== 'key' || !!p.keyPath)

  function submit(): void {
    if (valid) onSave(final())
  }

  const runTest = async (): Promise<void> => {
    setTest({ state: 'run' })
    try {
      const ms = await window.api.profiles.test(final())
      setTest({ state: 'ok', msg: proto === 'ssh' ? `Autenticou em ${ms} ms` : `Porta acessível (${ms} ms)` })
    } catch (e) {
      setTest({ state: 'err', msg: cleanErr(e) })
    }
  }

  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal pform" onMouseDown={(e) => e.stopPropagation()}>
        <header>
          <h3>{initial ? 'Editar conexão' : 'Nova conexão'}</h3>
          <button className="sclose" type="button" onClick={onClose}>✕</button>
        </header>

        <div className="pbody">
          <div className="protos">
            {PROTOCOLS.map((x) => (
              <button
                type="button"
                key={x.id}
                title={DESC[x.id]}
                className={'proto' + (proto === x.id ? ' on' : '')}
                onClick={() => {
                  setP((o) => ({ ...o, protocol: x.id, port: o.port === protoInfo(o.protocol).port ? x.port : o.port }))
                  setTest({ state: 'idle' })
                }}
              >
                <ProtoIcon p={x.id} />
                <span>{SHORT[x.id]}</span>
              </button>
            ))}
          </div>

          <p className="pdesc">{DESC[proto]}</p>
          {proto === 'mosh' && deps && !deps.mosh && (
            <div className="hint need">
              O Mosh não está instalado neste computador. O servidor também precisa dele (no servidor: <code>sudo apt install mosh</code>).
              <div className="row">
                <button type="button" onClick={() => install('brew install mosh', 'https://mosh.org/#getting', 'sudo apt install -y mosh')}>Instalar Mosh</button>
                <button type="button" onClick={checkDeps}>Já instalei</button>
              </div>
            </div>
          )}
          {proto === 'serial' ? (
            <div className="grid">
              <label className="span2">Porta
                <input list="ports" value={p.host} placeholder={window.api.platform === 'win32' ? 'COM3' : '/dev/tty.usbserial-…'} onChange={(e) => set('host', e.target.value)} />
                <datalist id="ports">{ports.map((x) => <option key={x.path} value={x.path}>{x.label}</option>)}</datalist>
              </label>
              <label>Velocidade (baud)
                <select value={p.baud ?? 115200} onChange={(e) => set('baud', +e.target.value)}>
                  {[1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className="span3">Nome<input value={p.name} placeholder={p.host || 'Ex.: Switch do rack'} onChange={(e) => set('name', e.target.value)} /></label>
              {!ports.length && (
                <div className="hint span3 need">
                  Nenhuma porta encontrada. Conecte o cabo USB-serial e clique em procurar de novo. Se mesmo assim não aparecer, instale o driver do seu adaptador.
                  <div className="row">
                    <button type="button" onClick={() => window.api.serial.list().then(setPorts)}>Procurar de novo</button>
                    <button type="button" onClick={() => window.api.openUrl('https://ftdichip.com/drivers/vcp-drivers/')}>Driver FTDI</button>
                    <button type="button" onClick={() => window.api.openUrl('https://www.wch-ic.com/downloads/CH34XSER_MAC_ZIP.html')}>Driver CH340</button>
                  </div>
                </div>
              )}
            </div>
          ) : (
          <div className="grid">
            <label className="span2">Host ou IP
              <input ref={hostRef} value={p.host} placeholder="servidor.com ou usuario@host:porta" onChange={(e) => onHost(e.target.value)} />
            </label>
            <label>Porta<input type="number" value={p.port} onChange={(e) => set('port', +e.target.value || protoInfo(proto).port)} /></label>
            <label className="span3">Nome
              <input value={p.name} placeholder={p.host || 'Ex.: Produção'} onChange={(e) => set('name', e.target.value)} />
            </label>
          </div>
          )}

          {proto !== 'telnet' && proto !== 'serial' && (
            <>
              <div className="sep" />
              <div className="grid">
                <label className={proto === 'rdp' ? '' : 'span3'}>Usuário{proto === 'vnc' || proto === 'ftp' || proto === 'ftps' ? ' (opcional)' : ''}
                  <input value={p.username} placeholder={proto === 'ftp' ? 'anonymous' : ''} onChange={(e) => set('username', e.target.value)} />
                </label>
                {proto === 'rdp' && (
                  <label className="span2">Domínio (opcional)<input value={p.domain ?? ''} onChange={(e) => set('domain', e.target.value)} /></label>
                )}
              </div>

              {sshLike && (
                <div className="seg">
                  {([['password', 'Senha', <IconLock key="l" />], ['key', 'Chave privada', <IconKey key="k" />], ['agent', 'SSH agent', <IconShield key="s" />]] as const).map(([v, l, ic]) => (
                    <button type="button" key={v} className={p.authType === v ? 'on' : ''} onClick={() => set('authType', v)}>{ic}{l}</button>
                  ))}
                </div>
              )}

              {usesPassword && (
                <label>Senha
                  <div className="inbtn">
                    <input type={showPw ? 'text' : 'password'} value={p.password ?? ''} placeholder={p.hasPassword ? '•••••• salva' : ''} onChange={(e) => set('password', e.target.value)} />
                    <button type="button" title={showPw ? 'Ocultar' : 'Mostrar'} onClick={() => setShowPw(!showPw)}><IconEye off={showPw} /></button>
                  </div>
                </label>
              )}

              {sshLike && p.authType === 'key' && (
                <>
                  <label>Chave privada
                    <div className="inbtn">
                      <select value={keys.includes(p.keyPath ?? '') ? p.keyPath : '__other'} onChange={(e) => e.target.value !== '__other' && set('keyPath', e.target.value)}>
                        {!p.keyPath && <option value="__other">Selecione uma chave…</option>}
                        {keys.map((k) => <option key={k} value={k}>{k}</option>)}
                        {p.keyPath && !keys.includes(p.keyPath) && <option value="__other">{p.keyPath}</option>}
                      </select>
                      <button type="button" onClick={async () => { const k = await window.api.keys.pick(); if (k) set('keyPath', k) }}>Outro arquivo…</button>
                    </div>
                  </label>
                  <label>Passphrase
                    <input type="password" value={p.passphrase ?? ''} placeholder={p.hasPassphrase ? '•••••• salva' : 'Opcional'} onChange={(e) => set('passphrase', e.target.value)} />
                  </label>
                </>
              )}
              {sshLike && p.authType === 'agent' && (
                <p className="hint">Usa as chaves carregadas no ssh-agent do sistema (<code>ssh-add</code>). Nenhuma senha é guardada no app.</p>
              )}
            </>
          )}
          {proto === 'telnet' && <p className="hint warn">⚠ Telnet não tem criptografia: tudo, inclusive senhas, trafega em texto puro.</p>}

          <button type="button" className="advtoggle" onClick={() => setAdv(!adv)}><span className={'chev' + (adv ? ' open' : '')}>▸</span> Opções avançadas</button>
          {adv && (
            <div className="adv">
              <label>Grupo
                <input list="groups" value={p.group ?? ''} placeholder="Ex.: Produção, Clientes, Casa" onChange={(e) => set('group', e.target.value)} />
                <datalist id="groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
              </label>

              {proto === 'ssh' && (
                <div>
                  <div className="lbl">Túneis (port forwarding)</div>
                  <p className="hint">Abre uma porta no seu Mac que leva a um serviço acessível pelo servidor. Ex.: banco em <code>localhost:5432</code> do servidor.</p>
                  {fwd.map((f, i) => (
                    <div className="fwd" key={i}>
                      <input placeholder="Porta local" value={f.local} onChange={(e) => setFwd(fwd.map((x, j) => (j === i ? { ...x, local: e.target.value.replace(/\D/g, '') } : x)))} />
                      <span>→</span>
                      <input placeholder="Host de destino" value={f.host} onChange={(e) => setFwd(fwd.map((x, j) => (j === i ? { ...x, host: e.target.value } : x)))} />
                      <span>:</span>
                      <input placeholder="Porta" value={f.remote} onChange={(e) => setFwd(fwd.map((x, j) => (j === i ? { ...x, remote: e.target.value.replace(/\D/g, '') } : x)))} />
                      <button type="button" onClick={() => setFwd(fwd.filter((_, j) => j !== i))}>✕</button>
                    </div>
                  ))}
                  <button type="button" className="link" onClick={() => setFwd([...fwd, { local: '', host: 'localhost', remote: '' }])}>＋ Adicionar túnel</button>
                </div>
              )}

              {sshLike && (
                <label>Passar antes por um servidor intermediário (jump host)
                  <select value={p.jumpId ?? ''} onChange={(e) => set('jumpId', e.target.value || undefined)}>
                    <option value="">Direto, sem servidor intermediário</option>
                    {sshProfiles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                </label>
              )}
              {proto === 'ssh' && (
                <label className="check">
                  <input type="checkbox" className="switch" checked={!!p.x11} onChange={(e) => set('x11', e.target.checked || undefined)} />
                  Abrir janelas gráficas do servidor (X11)
                </label>
              )}
              {proto === 'ssh' && p.x11 && deps && !deps.xquartz && (
                <div className="hint need">
                  Para ver as janelas gráficas, o Mac precisa do XQuartz (gratuito). Depois de instalar, saia e entre de novo na sua conta do Mac.
                  <div className="row">
                    <button type="button" onClick={() => install('brew install --cask xquartz', 'https://www.xquartz.org/')}>Instalar XQuartz</button>
                    <button type="button" onClick={checkDeps}>Já instalei</button>
                  </div>
                </div>
              )}
              {proto === 'vnc' && (
                <label>Conectar através de um servidor SSH
                  <select value={p.tunnelId ?? ''} onChange={(e) => set('tunnelId', e.target.value || undefined)}>
                    <option value="">Direto, sem túnel</option>
                    {sshProfiles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                </label>
              )}
              {proto === 'ftps' && (
                <label className="check">
                  <input type="checkbox" className="switch" checked={!!p.insecureTls} onChange={(e) => set('insecureTls', e.target.checked)} />
                  Aceitar certificado autoassinado
                </label>
              )}
            </div>
          )}
        </div>

        <footer>
          <button type="button" onClick={runTest} disabled={!valid || test.state === 'run'}>
            {test.state === 'run' ? 'Testando…' : 'Testar conexão'}
          </button>
          <span className={'tres ' + test.state}>
            {test.state === 'ok' && '✓ '}{test.state === 'err' && '✗ '}{test.msg}
          </span>
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="button" className="primary" disabled={!valid} onClick={submit} title="⌘ Enter">Salvar</button>
        </footer>
      </div>
    </div>
  )
}
