import { ReactNode, useEffect, useMemo, useState } from 'react'
import { Settings, MONO_FONTS, THEMES, fontInstalled, fontStack, themeOf } from '../settings'
import { cleanErr } from '../types'
import { t } from '../i18n'
import type { UpdateState } from '../../../shared/update'

type Section = 'aparencia' | 'terminal' | 'conexoes' | 'arquivos' | 'remoto' | 'hosts'
const SECTIONS: [Section, string][] = [
  ['aparencia', t('sec.appearance')],
  ['terminal', t('sec.terminal')],
  ['conexoes', t('sec.connections')],
  ['arquivos', t('sec.files')],
  ['remoto', t('sec.remote')],
  ['hosts', t('sec.hosts')]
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

  const [ver, setVer] = useState('')
  useEffect(() => { window.api.version().then(setVer) }, [])
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal settings" onMouseDown={(e) => e.stopPropagation()}>
        <nav>
          <h3>{t('settings.title')}</h3>
          {SECTIONS.map(([id, label]) => (
            <div key={id} className={'snav' + (sec === id ? ' on' : '')} onClick={() => setSec(id)}>{label}</div>
          ))}
        </nav>
        <section>
          <button className="sclose" onClick={onClose}>✕</button>

          {sec === 'aparencia' && (
            <>
              <h4>{t('ap.fontTitle')}</h4>
              <Row label={t('ap.font')} hint={t('ap.fontHint')}>
                <select
                  value={fonts.includes(s.fontFamily) ? s.fontFamily : '__custom'}
                  onChange={(e) => e.target.value !== '__custom' ? onChange({ fontFamily: e.target.value }) : onChange({ fontFamily: customFont || s.fontFamily })}
                >
                  {fonts.map((f) => <option key={f} value={f}>{f}</option>)}
                  <option value="__custom">{t('ap.other')}</option>
                </select>
              </Row>
              {!fonts.includes(s.fontFamily) && (
                <Row label={t('ap.customFont')} hint={t('ap.customFontHint')}>
                  <input value={customFont} onChange={(e) => { setCustomFont(e.target.value); if (e.target.value) onChange({ fontFamily: e.target.value }) }} />
                </Row>
              )}
              <Row label={t('ap.size')}>
                <div className="range">
                  <input type="range" min={8} max={32} value={s.fontSize} onChange={(e) => onChange({ fontSize: +e.target.value })} />
                  <span>{s.fontSize}px</span>
                </div>
              </Row>
              <Row label={t('ap.weight')}>
                <select value={s.fontWeight} onChange={(e) => onChange({ fontWeight: e.target.value })}>
                  <option value="300">{t('weight.light')}</option>
                  <option value="normal">{t('weight.normal')}</option>
                  <option value="500">{t('weight.medium')}</option>
                  <option value="bold">{t('weight.bold')}</option>
                </select>
              </Row>
              <Row label={t('ap.lineHeight')}>{num('lineHeight', 1, 2, 0.05)}</Row>
              <Row label={t('ap.letterSpacing')}>{num('letterSpacing', -2, 5, 0.5)}</Row>

              <h4>{t('ap.colorsCursor')}</h4>
              <div className="themes">
                {Object.entries(THEMES).map(([id, { label, t: palette }]) => (
                  <div key={id} className={'theme' + (s.theme === id ? ' on' : '')} onClick={() => onChange({ theme: id })} style={{ background: palette.background, color: palette.foreground }}>
                    <div className="tname">{label}</div>
                    <div className="tdots">
                      {[palette.red, palette.green, palette.yellow, palette.blue, palette.magenta, palette.cyan].map((c, i) => <span key={i} style={{ background: c }} />)}
                    </div>
                  </div>
                ))}
              </div>
              <Row label={t('ap.cursorStyle')}>
                <select value={s.cursorStyle} onChange={(e) => onChange({ cursorStyle: e.target.value as Settings['cursorStyle'] })}>
                  <option value="block">{t('cursor.block')}</option>
                  <option value="bar">{t('cursor.bar')}</option>
                  <option value="underline">{t('cursor.underline')}</option>
                </select>
              </Row>
              <Row label={t('ap.cursorBlink')}>{chk('cursorBlink')}</Row>

              <h4>{t('ap.preview')}</h4>
              <pre
                className="preview"
                style={{ background: th.background, color: th.foreground, fontFamily: fontStack(s.fontFamily), fontSize: s.fontSize, fontWeight: s.fontWeight as never, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing }}
              >
                <span style={{ color: th.green }}>user@server</span>:<span style={{ color: th.blue }}>~/projetos</span>$ ls -la{'\n'}
                <span style={{ color: th.blue }}>drwxr-xr-x</span>  4 root  <span style={{ color: th.yellow }}>4096</span>  app/{'\n'}
                <span style={{ color: th.red }}>error</span>: conexão recusada {'  '}<span style={{ color: th.magenta }}>0O1lI {'{}'} =&gt; !=</span>
              </pre>

              <h4>{t('ap.interface')}</h4>
              <Row label={t('ap.uiSize')} hint={t('ap.uiSizeHint')}>
                <div className="range">
                  <input type="range" min={0.8} max={1.5} step={0.05} value={s.uiZoom} onChange={(e) => onChange({ uiZoom: +e.target.value })} />
                  <span>{Math.round(s.uiZoom * 100)}%</span>
                </div>
              </Row>
            </>
          )}

          {sec === 'terminal' && (
            <>
              <h4>{t('tm.localShell')}</h4>
              <Row label={t('tm.defaultShell')} hint={t('tm.defaultShellHint')}>
                <select value={s.localShell} onChange={(e) => onChange({ localShell: e.target.value })}>
                  <option value="">{t('tm.systemDefault')}{shells[0] ? ` (${shells[0].name.replace(/ \(.*\)$/, '')})` : ''}</option>
                  {shells.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.path}</option>)}
                </select>
              </Row>
              <h4>{t('tm.behavior')}</h4>
              <Row label={t('tm.scrollback')} hint={t('tm.scrollbackHint')}>{num('scrollback', 500, 200000, 500)}</Row>
              <Row label={t('tm.copySelect')}>{chk('copyOnSelect')}</Row>
              <Row label={t('tm.rightPaste')} hint={t('tm.rightPasteHint')}>{chk('rightClickPaste')}</Row>
              <Row label={t('tm.bell')}>{chk('bell')}</Row>
              <Row label={t('tm.confirmClose')}>{chk('confirmClose')}</Row>
              <Row label={t('tm.notifyDone')} hint={t('tm.notifyDoneHint')}>{chk('notifyDone')}</Row>
              <h4>{t('tm.shortcuts')}</h4>
              <div className="muted small keys">
                <div><kbd>⌘ T</kbd> {t('kb.newLocal')} · <kbd>⌘ B</kbd> {t('kb.sidebar')}</div>
                <div><kbd>⌘ ,</kbd> {t('settings.title')}</div>
                <div><kbd>⌘ +</kbd> / <kbd>⌘ −</kbd> / <kbd>⌘ 0</kbd> {t('kb.font')}</div>
                <div><kbd>⌘ W</kbd> {t('kb.close')} · <kbd>⌘ 1…9</kbd> {t('kb.goTab')} · <kbd>⌃ Tab</kbd> {t('kb.nextTab')}</div>
                <div><kbd>⌘ K</kbd> {t('kb.palette')} · <kbd>⌘ F</kbd> {t('kb.find')}</div>
                <div><kbd>⌘ D</kbd> {t('kb.splitRight')} · <kbd>⇧⌘ D</kbd> {t('kb.splitDown')} · <kbd>⌥⌘ ←→</kbd> {t('kb.switchPane')}</div>
                <div><kbd>⇧⌘ I</kbd> {t('kb.broadcast')} · <kbd>⇧⌘ S</kbd> {t('kb.snippets')}</div>
              </div>
            </>
          )}

          {sec === 'conexoes' && (
            <>
              <h4>SSH</h4>
              <Row label={t('cx.keepalive')} hint={t('cx.keepaliveHint')}>{num('keepaliveInterval', 0, 600)}</Row>
              <Row label={t('cx.keepaliveMax')}>{num('keepaliveCountMax', 1, 30)}</Row>
              <Row label={t('cx.timeout')}>{num('readyTimeout', 5, 120)}</Row>
              <Row label={t('cx.term')}>
                <select value={s.termType} onChange={(e) => onChange({ termType: e.target.value })}>
                  {['xterm-256color', 'xterm', 'screen-256color', 'tmux-256color', 'vt100', 'linux'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </Row>
              <Row label={t('cx.autoReconnect')} hint={t('cx.autoReconnectHint')}>{chk('autoReconnect')}</Row>
              <p className="muted small">{t('cx.appliesNext')}</p>
              <h4>{t('cx.importExport')}</h4>
              <Row label={t('cx.importSsh')} hint={t('cx.importSshHint')}>
                <button onClick={async () => {
                  try {
                    const r = await window.api.sshConfig.import()
                    setMsg(t('cx.imported', { added: r.added, extra: r.skipped ? t('cx.skipped', { n: r.skipped }) : '' }))
                    window.dispatchEvent(new Event('profiles-changed'))
                  } catch (e) { setMsg(cleanErr(e)) }
                }}>{t('btn.import')}</button>
              </Row>
              <Row label={t('cx.exportConn')} hint={t('cx.exportConnHint')}>
                <button onClick={async () => { const f = await window.api.data.export(false); if (f) setMsg(t('cx.exported', { path: f })) }}>{t('btn.export')}</button>
              </Row>
              <Row label={t('cx.exportPw')} hint={t('cx.exportPwHint')}>
                <button onClick={async () => { if (confirm(t('cx.exportPwConfirm'))) { const f = await window.api.data.export(true); if (f) setMsg(t('cx.exported', { path: f })) } }}>{t('btn.exportPw')}</button>
              </Row>
              <Row label={t('cx.importFile')} hint={t('cx.importFileHint')}>
                <button onClick={async () => {
                  try {
                    const r = await window.api.data.import()
                    if (r) { setMsg(t('cx.importedResult', { added: r.added, updated: r.updated })); window.dispatchEvent(new Event('profiles-changed')) }
                  } catch (e) { setMsg(cleanErr(e)) }
                }}>{t('btn.importFile')}</button>
              </Row>
              {msg && <p className="muted small">{msg}</p>}
            </>
          )}

          {sec === 'arquivos' && (
            <>
              <h4>{t('fl.title')}</h4>
              <Row label={t('fl.hidden')} hint={t('fl.hiddenHint')}>{chk('showHidden')}</Row>
              <Row label={t('fl.confirmDelete')}>{chk('confirmDelete')}</Row>
            </>
          )}

          {sec === 'remoto' && (
            <>
              <h4>RDP (guacd)</h4>
              <p className="muted small">{t('rd.hint')}</p>
              <Row label={t('rd.host')}><input value={s.guacdHost} onChange={(e) => onChange({ guacdHost: e.target.value })} /></Row>
              <Row label={t('rd.port')}>{num('guacdPort', 1, 65535)}</Row>
              <Row label={t('rd.docker')}>
                <button onClick={async () => {
                  setMsg(t('rd.starting'))
                  try { await window.api.rdp.startGuacd(); setMsg(t('rd.running')) } catch (e) { setMsg(cleanErr(e)) }
                }}>{t('rd.start')}</button>
              </Row>
              {msg && <p className="muted small">{msg}</p>}
            </>
          )}

          {sec === 'hosts' && (
            <>
              <h4>{t('sec.hosts')}</h4>
              <p className="muted small">{t('ho.hint')}</p>
              {hosts.length === 0 && <p className="muted">{t('ho.none')}</p>}
              {hosts.map((h) => (
                <div key={h.host} className="srow">
                  <div>
                    <div>{h.host}</div>
                    <div className="muted small mono">SHA256:{h.fingerprint}</div>
                  </div>
                  <button onClick={async () => { await window.api.hosts.forget(h.host); setHosts(await window.api.hosts.list()) }}>{t('ho.remove')}</button>
                </div>
              ))}
            </>
          )}
        </section>
        <section className="about">
          <h4>{t('about.title')}</h4>
          <p><b>Synapto Terminal</b> <span className="muted">{t('about.version', { v: ver })}</span></p>
          <p className="muted small">{t('about.desc')}</p>
          <p className="muted small">{t('about.license')}</p>
          <UpdateBox autoUpdate={s.autoUpdate} onAutoChange={(v) => onChange({ autoUpdate: v })} />
          <div className="row">
            <button onClick={() => window.api.openUrl('https://github.com/SynaptoTech/terminal')}>GitHub</button>
            <button onClick={() => window.api.openUrl('https://github.com/SynaptoTech/terminal/releases')}>{t('menu.news')}</button>
            <button onClick={() => window.api.openUrl('https://github.com/SynaptoTech/terminal/issues')}>{t('menu.report')}</button>
          </div>
        </section>
      </div>
    </div>
  )
}

/** Atualizações no Sobre: mostra o estado, baixa e reinicia para instalar (mesmo esquema do Orla). */
function UpdateBox({ autoUpdate, onAutoChange }: { autoUpdate: boolean; onAutoChange: (v: boolean) => void }) {
  const [upd, setUpd] = useState<UpdateState>({ state: 'idle' })
  useEffect(() => {
    window.api.update.get().then(setUpd)
    return window.api.update.onState(setUpd)
  }, [])

  const busy = upd.state === 'checking' || upd.state === 'downloading'
  let text = t('upd.idle')
  if (upd.state === 'checking') text = t('upd.checking')
  if (upd.state === 'current') text = t('upd.current')
  if (upd.state === 'available') text = t('upd.available', { v: upd.version })
  if (upd.state === 'downloading') text = t('upd.downloading', { p: upd.progress })
  if (upd.state === 'ready') text = t('upd.ready', { v: upd.version })
  if (upd.state === 'failed') text = t(upd.error === 'network' ? 'upd.errNetwork' : upd.error === 'download' ? 'upd.errDownload' : 'upd.errNotInstalled')

  return (
    <div className="update-box">
      <div className="row"><b>{t('upd.title')}</b></div>
      <p className={'small ' + (upd.state === 'failed' ? '' : 'muted')}>{text}</p>
      {upd.state === 'available' && !upd.canInstall && <p className="muted small">{t('upd.noAsset')}</p>}
      <div className="row">
        {upd.state === 'available' && upd.canInstall && <button className="primary" onClick={() => window.api.update.download()}>{t('upd.install')}</button>}
        {upd.state === 'available' && !upd.canInstall && <button onClick={() => window.api.openUrl(upd.pageUrl)}>{t('upd.openPage')}</button>}
        {upd.state === 'ready' && <button className="primary" onClick={() => window.api.update.restart()}>{t('upd.restart')}</button>}
        {(upd.state === 'idle' || upd.state === 'current' || upd.state === 'failed') && (
          <button onClick={() => window.api.update.check()}>{t('btn.check')}</button>
        )}
        {busy && <span className="spin" />}
      </div>
      <label className="small row">
        <input type="checkbox" className="switch" checked={autoUpdate} onChange={(e) => onAutoChange(e.target.checked)} />
        <span>{t('upd.auto')} <span className="muted">— {t('upd.autoHint')}</span></span>
      </label>
    </div>
  )
}
