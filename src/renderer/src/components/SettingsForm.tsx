import { ReactNode, useEffect, useMemo, useState } from 'react'
import { Settings, MONO_FONTS, THEMES, fontInstalled, fontStack, themeOf } from '../settings'
import { cleanErr } from '../types'

type Section = 'aparencia' | 'terminal' | 'conexoes' | 'arquivos' | 'remoto' | 'hosts'
const SECTIONS: [Section, string][] = [
  ['aparencia', 'Aparência'],
  ['terminal', 'Terminal'],
  ['conexoes', 'Conexões SSH'],
  ['arquivos', 'Arquivos'],
  ['remoto', 'Desktop remoto'],
  ['hosts', 'Hosts conhecidos']
]

const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="srow">
    <div>
      <div>{label}</div>
      {hint && <div className="muted small">{hint}</div>}
    </div>
    <div className="sctl">{children}</div>
  </div>
)

export default function SettingsForm({
  settings,
  onChange,
  onClose
}: {
  settings: Settings
  onChange: (s: Partial<Settings>) => void
  onClose: () => void
}) {
  const [sec, setSec] = useState<Section>('aparencia')
  const s = settings
  const fonts = useMemo(() => MONO_FONTS.filter(fontInstalled), [])
  const [customFont, setCustomFont] = useState(fonts.includes(s.fontFamily) ? '' : s.fontFamily)
  const [hosts, setHosts] = useState<{ host: string; fingerprint: string }[]>([])
  const [msg, setMsg] = useState('')
  const [shells, setShells] = useState<{ id: string; name: string; path: string }[]>([])
  useEffect(() => { window.api.shell.list().then(setShells) }, [])

  useEffect(() => {
    if (sec === 'hosts') window.api.hosts.list().then(setHosts)
  }, [sec])

  const num = (k: keyof Settings, min: number, max: number, step = 1) => (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={s[k] as number}
      onChange={(e) => {
        const v = Number(e.target.value)
        if (!Number.isNaN(v)) onChange({ [k]: Math.min(max, Math.max(min, v)) })
      }}
    />
  )
  const chk = (k: keyof Settings) => (
    <input type="checkbox" className="switch" checked={s[k] as boolean} onChange={(e) => onChange({ [k]: e.target.checked })} />
  )
  const th = themeOf(s.theme)

  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal settings" onMouseDown={(e) => e.stopPropagation()}>
        <nav>
          <h3>Configurações</h3>
          {SECTIONS.map(([id, label]) => (
            <div key={id} className={'snav' + (sec === id ? ' on' : '')} onClick={() => setSec(id)}>{label}</div>
          ))}
        </nav>
        <section>
          <button className="sclose" onClick={onClose}>✕</button>

          {sec === 'aparencia' && (
            <>
              <h4>Fonte do terminal</h4>
              <Row label="Fonte" hint="Só aparecem as fontes monoespaçadas instaladas">
                <select
                  value={fonts.includes(s.fontFamily) ? s.fontFamily : '__custom'}
                  onChange={(e) => e.target.value !== '__custom' ? onChange({ fontFamily: e.target.value }) : onChange({ fontFamily: customFont || s.fontFamily })}
                >
                  {fonts.map((f) => <option key={f} value={f}>{f}</option>)}
                  <option value="__custom">Outra…</option>
                </select>
              </Row>
              {!fonts.includes(s.fontFamily) && (
                <Row label="Nome da fonte" hint="Exatamente como aparece no Catálogo de Fontes">
                  <input value={customFont} onChange={(e) => { setCustomFont(e.target.value); if (e.target.value) onChange({ fontFamily: e.target.value }) }} />
                </Row>
              )}
              <Row label="Tamanho">
                <div className="range">
                  <input type="range" min={8} max={32} value={s.fontSize} onChange={(e) => onChange({ fontSize: +e.target.value })} />
                  <span>{s.fontSize}px</span>
                </div>
              </Row>
              <Row label="Peso">
                <select value={s.fontWeight} onChange={(e) => onChange({ fontWeight: e.target.value })}>
                  <option value="300">Leve</option>
                  <option value="normal">Normal</option>
                  <option value="500">Médio</option>
                  <option value="bold">Negrito</option>
                </select>
              </Row>
              <Row label="Altura da linha">{num('lineHeight', 1, 2, 0.05)}</Row>
              <Row label="Espaço entre letras">{num('letterSpacing', -2, 5, 0.5)}</Row>

              <h4>Cores e cursor</h4>
              <div className="themes">
                {Object.entries(THEMES).map(([id, { label, t }]) => (
                  <div key={id} className={'theme' + (s.theme === id ? ' on' : '')} onClick={() => onChange({ theme: id })} style={{ background: t.background, color: t.foreground }}>
                    <div className="tname">{label}</div>
                    <div className="tdots">
                      {[t.red, t.green, t.yellow, t.blue, t.magenta, t.cyan].map((c, i) => <span key={i} style={{ background: c }} />)}
                    </div>
                  </div>
                ))}
              </div>
              <Row label="Estilo do cursor">
                <select value={s.cursorStyle} onChange={(e) => onChange({ cursorStyle: e.target.value as Settings['cursorStyle'] })}>
                  <option value="block">Bloco █</option>
                  <option value="bar">Barra │</option>
                  <option value="underline">Sublinhado _</option>
                </select>
              </Row>
              <Row label="Cursor piscando">{chk('cursorBlink')}</Row>

              <h4>Prévia</h4>
              <pre
                className="preview"
                style={{ background: th.background, color: th.foreground, fontFamily: fontStack(s.fontFamily), fontSize: s.fontSize, fontWeight: s.fontWeight as never, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing }}
              >
                <span style={{ color: th.green }}>user@server</span>:<span style={{ color: th.blue }}>~/projetos</span>$ ls -la{'\n'}
                <span style={{ color: th.blue }}>drwxr-xr-x</span>  4 root  <span style={{ color: th.yellow }}>4096</span>  app/{'\n'}
                <span style={{ color: th.red }}>error</span>: conexão recusada {'  '}<span style={{ color: th.magenta }}>0O1lI {'{}'} =&gt; !=</span>
              </pre>

              <h4>Interface</h4>
              <Row label="Tamanho da interface" hint="Zoom de toda a janela (barra lateral, abas, menus)">
                <div className="range">
                  <input type="range" min={0.8} max={1.5} step={0.05} value={s.uiZoom} onChange={(e) => onChange({ uiZoom: +e.target.value })} />
                  <span>{Math.round(s.uiZoom * 100)}%</span>
                </div>
              </Row>
            </>
          )}

          {sec === 'terminal' && (
            <>
              <h4>Terminal local</h4>
              <Row label="Shell padrão" hint="Usado no botão de terminal local e no atalho ⌘T">
                <select value={s.localShell} onChange={(e) => onChange({ localShell: e.target.value })}>
                  <option value="">Padrão do sistema{shells[0] ? ` (${shells[0].name.replace(/ \(.*\)$/, '')})` : ''}</option>
                  {shells.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.path}</option>)}
                </select>
              </Row>
              <h4>Comportamento</h4>
              <Row label="Linhas de histórico" hint="Quantas linhas ficam guardadas para rolar para cima">{num('scrollback', 500, 200000, 500)}</Row>
              <Row label="Copiar ao selecionar">{chk('copyOnSelect')}</Row>
              <Row label="Clique direito cola" hint="Com texto selecionado, o clique direito copia">{chk('rightClickPaste')}</Row>
              <Row label="Som de alerta (bell)">{chk('bell')}</Row>
              <Row label="Confirmar ao fechar aba conectada">{chk('confirmClose')}</Row>
              <h4>Atalhos</h4>
              <div className="muted small keys">
                <div><kbd>⌘ T</kbd> Novo terminal local · <kbd>⌘ B</kbd> Fixar/desafixar barra lateral</div>
                <div><kbd>⌘ ,</kbd> Configurações</div>
                <div><kbd>⌘ +</kbd> / <kbd>⌘ −</kbd> / <kbd>⌘ 0</kbd> Aumentar, diminuir, restaurar fonte</div>
                <div><kbd>⌘ W</kbd> Fechar aba · <kbd>⌘ 1…9</kbd> Ir para aba · <kbd>⌃ Tab</kbd> Próxima aba</div>
              </div>
            </>
          )}

          {sec === 'conexoes' && (
            <>
              <h4>SSH</h4>
              <Row label="Keepalive (segundos)" hint="Envia um sinal periódico para a conexão não cair por inatividade. 0 desliga.">{num('keepaliveInterval', 0, 600)}</Row>
              <Row label="Keepalives sem resposta até desconectar">{num('keepaliveCountMax', 1, 30)}</Row>
              <Row label="Tempo limite para conectar (segundos)">{num('readyTimeout', 5, 120)}</Row>
              <Row label="Tipo de terminal (TERM)">
                <select value={s.termType} onChange={(e) => onChange({ termType: e.target.value })}>
                  {['xterm-256color', 'xterm', 'screen-256color', 'tmux-256color', 'vt100', 'linux'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </Row>
              <p className="muted small">Vale para as próximas conexões; as abas abertas mantêm a configuração atual.</p>
            </>
          )}

          {sec === 'arquivos' && (
            <>
              <h4>Painéis de arquivos</h4>
              <Row label="Mostrar arquivos ocultos" hint="Arquivos que começam com ponto">{chk('showHidden')}</Row>
              <Row label="Confirmar antes de excluir">{chk('confirmDelete')}</Row>
            </>
          )}

          {sec === 'remoto' && (
            <>
              <h4>RDP (guacd)</h4>
              <p className="muted small">O RDP usa o guacd (Apache Guacamole). Por padrão roda no Docker local; informe outro servidor se já tiver um.</p>
              <Row label="Host do guacd"><input value={s.guacdHost} onChange={(e) => onChange({ guacdHost: e.target.value })} /></Row>
              <Row label="Porta">{num('guacdPort', 1, 65535)}</Row>
              <Row label="Docker">
                <button onClick={async () => {
                  setMsg('Iniciando…')
                  try { await window.api.rdp.startGuacd(); setMsg('guacd rodando.') } catch (e) { setMsg(cleanErr(e)) }
                }}>Iniciar guacd</button>
              </Row>
              {msg && <p className="muted small">{msg}</p>}
            </>
          )}

          {sec === 'hosts' && (
            <>
              <h4>Hosts conhecidos</h4>
              <p className="muted small">Impressões digitais gravadas na primeira conexão. Se um servidor foi reinstalado e o app bloquear a conexão, remova-o daqui.</p>
              {hosts.length === 0 && <p className="muted">Nenhum host gravado ainda.</p>}
              {hosts.map((h) => (
                <div key={h.host} className="srow">
                  <div>
                    <div>{h.host}</div>
                    <div className="muted small mono">SHA256:{h.fingerprint}</div>
                  </div>
                  <button onClick={async () => { await window.api.hosts.forget(h.host); setHosts(await window.api.hosts.list()) }}>Remover</button>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
