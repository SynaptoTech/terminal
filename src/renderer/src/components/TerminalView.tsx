import { useEffect, useRef, useState } from 'react'
import { Terminal, ITerminalOptions } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { SearchAddon } from '@xterm/addon-search'
import { Settings, fontStack, themeOf } from '../settings'

const optionsOf = (s: Settings): ITerminalOptions => ({
  fontFamily: fontStack(s.fontFamily),
  fontSize: s.fontSize,
  fontWeight: s.fontWeight as ITerminalOptions['fontWeight'],
  lineHeight: s.lineHeight,
  letterSpacing: s.letterSpacing,
  cursorStyle: s.cursorStyle,
  cursorBlink: s.cursorBlink,
  scrollback: s.scrollback,
  theme: themeOf(s.theme)
})

let audio: AudioContext | undefined
function beep(): void {
  audio ??= new AudioContext()
  const o = audio.createOscillator()
  const g = audio.createGain()
  o.frequency.value = 880
  g.gain.setValueAtTime(0.08, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.15)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + 0.15)
}

export default function TerminalView({
  sessionId,
  active,
  settings,
  title = '',
  dead = false,
  onInput,
  onReconnect,
  onFocus
}: {
  sessionId: string
  active: boolean
  settings: Settings
  title?: string
  dead?: boolean
  /** substitui o envio normal (ex.: digitar em todos os terminais) */
  onInput?: (d: string) => void
  onReconnect?: () => void
  onFocus?: () => void
}) {
  const sid = useRef(sessionId)
  sid.current = sessionId
  const inputRef = useRef(onInput)
  inputRef.current = onInput
  const deadRef = useRef(dead)
  deadRef.current = dead
  const reconRef = useRef(onReconnect)
  reconRef.current = onReconnect
  const titleRef = useRef(title)
  titleRef.current = title
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef<FitAddon | undefined>(undefined)
  const term = useRef<Terminal | undefined>(undefined)
  const cfg = useRef(settings)
  cfg.current = settings
  const search = useRef<SearchAddon | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const [find, setFind] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<{ i: number; n: number }>({ i: -1, n: 0 })
  const [caseS, setCaseS] = useState(false)
  const deco = { matchBackground: '#6b5cff55', activeMatchBackground: '#f5c542', matchOverviewRuler: '#8b7cff', activeMatchColorOverviewRuler: '#f5c542' }
  const go = (dir: 1 | -1, text = q): void => {
    const s = search.current
    if (!s) return
    if (!text) { s.clearDecorations(); setHits({ i: -1, n: 0 }); return }
    const o = { caseSensitive: caseS, decorations: deco, incremental: dir === 1 && text !== q }
    if (dir === 1) s.findNext(text, o)
    else s.findPrevious(text, o)
  }
  const openFind = (): void => {
    setFind(true)
    const sel = term.current?.getSelection()
    if (sel && !sel.includes('\n')) setQ(sel)
    requestAnimationFrame(() => { input.current?.focus(); input.current?.select() })
  }
  const closeFind = (): void => {
    setFind(false)
    search.current?.clearDecorations()
    term.current?.focus()
  }

  const onFocusRef = useRef(onFocus)
  onFocusRef.current = onFocus
  const openFindRef = useRef(openFind)
  openFindRef.current = openFind

  useEffect(() => {
    const t = new Terminal({ ...optionsOf(cfg.current), allowProposedApi: true })
    const f = new FitAddon()
    t.loadAddon(f)
    t.loadAddon(new WebLinksAddon((_e, uri) => window.api.openUrl(uri)))
    const sa = new SearchAddon()
    t.loadAddon(sa)
    search.current = sa
    sa.onDidChangeResults(({ resultIndex, resultCount }) => setHits({ i: resultIndex, n: resultCount }))
    t.attachCustomKeyEventHandler((e) => {
      if (e.type === 'keydown' && (e.metaKey || e.ctrlKey) && e.shiftKey === false && e.key.toLowerCase() === 'f' && (e.metaKey || window.api.platform !== 'darwin')) {
        e.preventDefault()
        openFindRef.current()
        return false
      }
      return true
    })
    t.open(el.current!)
    f.fit()
    term.current = t
    fit.current = f
    const d1 = t.onData((d) => {
      if (deadRef.current) {
        if (d.includes('\r')) reconRef.current?.()
        return
      }
      if (inputRef.current) inputRef.current(d)
      else window.api.term.write(sid.current, d)
    })
    const d2 = t.onResize(({ cols, rows }) => window.api.term.resize(sid.current, cols, rows))
    const d3 = t.onSelectionChange(() => {
      if (cfg.current.copyOnSelect && t.hasSelection()) navigator.clipboard.writeText(t.getSelection())
    })
    const d4 = t.onBell(() => cfg.current.bell && beep())
    // aviso quando um comando demorado termina com o app em segundo plano
    let burstStart = 0
    let quiet = 0
    const off = window.api.term.onData((id, data) => {
      if (id !== sid.current) return
      t.write(data)
      const now = Date.now()
      if (!burstStart || now - lastOut > 4000) burstStart = now
      lastOut = now
      clearTimeout(quiet)
      quiet = window.setTimeout(() => {
        if (cfg.current.notifyDone && !document.hasFocus() && lastOut - burstStart > 8000)
          new Notification('Comando terminou', { body: titleRef.current || 'Terminal', silent: false })
        burstStart = 0
      }, 2500)
    })
    let lastOut = 0
    const ro = new ResizeObserver(() => el.current && el.current.offsetParent && f.fit())
    ro.observe(el.current!)
    const ctx = (e: MouseEvent): void => {
      if (!cfg.current.rightClickPaste) return
      e.preventDefault()
      if (t.hasSelection() && !cfg.current.copyOnSelect) {
        navigator.clipboard.writeText(t.getSelection())
        t.clearSelection()
      } else navigator.clipboard.readText().then((x) => t.paste(x))
    }
    el.current!.addEventListener('contextmenu', ctx)
    const foc = (): void => onFocusRef.current?.()
    el.current!.addEventListener('mousedown', foc)
    return () => {
      ;[d1, d2, d3, d4].forEach((d) => d.dispose())
      off()
      clearTimeout(quiet)
      ro.disconnect()
      t.dispose()
    }
  }, [])

  // nova sessão (reconexão): mantém o histórico e ajusta o tamanho
  useEffect(() => {
    const t = term.current
    if (t) window.api.term.resize(sessionId, t.cols, t.rows)
  }, [sessionId])

  useEffect(() => {
    if (dead) term.current?.write('\r\n\x1b[33m── Conexão encerrada. Pressione Enter para reconectar ──\x1b[0m\r\n')
  }, [dead])

  // aplica mudanças de configuração ao vivo
  useEffect(() => {
    const t = term.current
    if (!t) return
    Object.assign(t.options, optionsOf(settings))
    requestAnimationFrame(() => el.current?.offsetParent && fit.current?.fit())
  }, [settings])

  useEffect(() => {
    if (active) {
      fit.current?.fit()
      term.current?.focus()
    }
  }, [active])

  return (
    <div className={'termwrap' + (active ? ' focused' : '')}>
      <div className="term" ref={el} style={{ background: themeOf(settings.theme).background }} />
      {find && (
        <div className="findbar">
          <input
            ref={input}
            value={q}
            placeholder="Buscar no terminal"
            onChange={(e) => { setQ(e.target.value); go(1, e.target.value) }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') closeFind()
              else if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? -1 : 1) }
            }}
          />
          <span className="findcount">{q ? (hits.n ? `${hits.i + 1}/${hits.n}` : '0/0') : ''}</span>
          <button className={'findopt' + (caseS ? ' on' : '')} title="Diferenciar maiúsculas" onClick={() => setCaseS((c) => !c)}>Aa</button>
          <button title="Anterior (⇧Enter)" onClick={() => go(-1)}>↑</button>
          <button title="Próximo (Enter)" onClick={() => go(1)}>↓</button>
          <button title="Fechar (Esc)" onClick={closeFind}>✕</button>
        </div>
      )}
    </div>
  )
}
