import { useEffect, useRef, useState } from 'react'
import { Profile, Tab, Pane, cleanErr } from './types'
import Palette, { PaletteItem } from './components/Palette'
import SnippetsDialog, { Snippet } from './components/SnippetsDialog'
import TerminalView from './components/TerminalView'
import FilesView from './components/FilesView'
import VncView from './components/VncView'
import RdpView from './components/RdpView'
import ProfileForm from './components/ProfileForm'
import ConnectionList from './components/ConnectionList'
import SettingsForm from './components/SettingsForm'
import { Settings } from './settings'
import logo from './assets/logo.png'
import { IconGear, IconPlus, IconEdit, IconTrash, IconSearch, IconFolder, IconFolderPlus, ProtoIcon, IconChevronDown, IconSidebar, IconPin, IconSplit, IconSnippet, IconBroadcast, IconRecord } from './components/Icons'

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [tabs, setTabs] = useState<Tab[]>([])
  const [active, setActive] = useState<string>('')
  const [form, setForm] = useState<{ p?: Profile; group?: string } | null>(null)
  const [newGroup, setNewGroup] = useState(0)
  const [shells, setShells] = useState<{ id: string; name: string }[]>([])
  const [shellMenu, setShellMenu] = useState(false)
  // barra lateral fixada ou desafixada (aparece ao encostar o mouse na borda esquerda)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar') === 'off')
  const [peek, setPeek] = useState(false)
  const peekTimer = useRef<number>(0)
  const toggleSidebar = (): void => {
    setPeek(false)
    setCollapsed((c) => {
      localStorage.setItem('sidebar', c ? 'on' : 'off')
      return !c
    })
  }
  const showPeek = (): void => {
    clearTimeout(peekTimer.current)
    setPeek(true)
  }
  const hidePeek = (): void => {
    clearTimeout(peekTimer.current)
    peekTimer.current = window.setTimeout(() => setPeek(false), 250)
  }
  const [settings, setSettings] = useState(false)
  useEffect(() => {
    if (!collapsed || !peek) return
    const onMove = (e: MouseEvent): void => {
      const sb = document.querySelector('.sidebar')
      const right = sb ? sb.getBoundingClientRect().right : 240
      if (e.clientX > right + 8 && !form && !settings) hidePeek()
      else clearTimeout(peekTimer.current)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [collapsed, peek, form, settings])
  const [busy, setBusy] = useState('')
  const [focusPane, setFocusPane] = useState<Record<string, string>>({})
  const [broadcast, setBroadcast] = useState(false)
  const [palette, setPalette] = useState(false)
  const [snippets, setSnippets] = useState<Snippet[]>([])
  const [snipMenu, setSnipMenu] = useState(false)
  const [snipEdit, setSnipEdit] = useState(false)
  const [renaming, setRenaming] = useState('')
  const [tabMenu, setTabMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const dragTab = useRef('')
  const tabsRef = useRef<Tab[]>([])
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const [cfg, setCfg] = useState<Settings | null>(null)
  const saveTimer = useRef<number>(0)

  const changeCfg = (patch: Partial<Settings>): void => {
    setCfg((c) => {
      const next = { ...(c as Settings), ...patch }
      clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => window.api.settings.save(next), 300)
      return next
    })
  }

  const dropTabs = (pred: (t: Tab) => boolean): void =>
    setTabs((t) => {
      const rest = t.filter((x) => !pred(x))
      setActive((a) => (rest.some((x) => x.id === a) ? a : rest[rest.length - 1]?.id ?? ''))
      return rest
    })

  useEffect(() => {
    window.api.profiles.list().then(setProfiles)
    window.api.settings.get().then(setCfg)
    window.api.shell.list().then(setShells)
    window.api.snippets.get().then(setSnippets)
    const reload = (): void => void window.api.profiles.list().then(setProfiles)
    window.addEventListener('profiles-changed', reload)
    const runLocal = async (e: Event): Promise<void> => {
      const cmd = (e as CustomEvent<string>).detail
      try {
        const r = await window.api.shell.open(undefined, 100, 30)
        addTab({ kind: 'terminal', title: 'Instalação', sessionId: r.id, profileId: '', profileName: 'Local', protocol: 'local' })
        setTimeout(() => window.api.term.write(r.id, cmd + '\r'), 900)
      } catch (err) { setError('Não foi possível abrir o terminal local: ' + cleanErr(err)) }
    }
    window.addEventListener('run-local', runLocal)
    const off = window.api.term.onClose((sid) => onSessionClosed(sid))
    return () => {
      off()
      window.removeEventListener('profiles-changed', reload)
      window.removeEventListener('run-local', runLocal)
    }
  }, [])

  tabsRef.current = tabs
  const addTab = (t: Omit<Tab, 'id'>): void => {
    const tab: Tab = { ...t, id: crypto.randomUUID() }
    if (tab.kind === 'terminal' && !tab.panes) {
      const pane: Pane = { id: crypto.randomUUID(), sessionId: tab.sessionId, profileId: tab.profileId, protocol: tab.protocol }
      tab.panes = [pane]
      setFocusPane((f) => ({ ...f, [tab.id]: pane.id }))
    }
    setTabs((x) => [...x, tab])
    setActive(tab.id)
  }
  const updTab = (id: string, fn: (t: Tab) => Tab): void => setTabs((ts) => ts.map((t) => (t.id === id ? fn(t) : t)))

  /** abre uma nova sessão igual à do painel (para dividir, duplicar ou reconectar) */
  const openSession = async (profileId: string, protocol: Pane['protocol']): Promise<string> => {
    if (protocol === 'local') return (await window.api.shell.open(undefined, 100, 30)).id
    return window.api.term.connect(profileId, 100, 30)
  }

  const isRemote = (p: Pane['protocol']): boolean => p !== 'local'

  function onSessionClosed(sid: string): void {
    const ts = tabsRef.current
    const tab = ts.find((t) => t.panes?.some((p) => p.sessionId === sid))
    // abas de arquivos dessa sessão SSH não funcionam mais
    setTabs((x) => x.filter((t) => !(t.kind === 'files' && t.sessionId === sid && t.protocol === 'ssh')))
    if (!tab) return dropTabs((x) => x.sessionId === sid)
    const pane = tab.panes!.find((p) => p.sessionId === sid)!
    if (isRemote(pane.protocol)) {
      updTab(tab.id, (t) => ({ ...t, panes: t.panes!.map((p) => (p.id === pane.id ? { ...p, dead: true, logFile: undefined } : p)) }))
      if (cfgRef.current?.autoReconnect) window.setTimeout(() => reconnect(tab.id, pane.id), 2000)
      return
    }
    removePane(tab.id, pane.id)
  }

  const removePane = (tabId: string, paneId: string): void => {
    const tab = tabsRef.current.find((t) => t.id === tabId)
    if (!tab) return
    const rest = tab.panes!.filter((p) => p.id !== paneId)
    if (!rest.length) return dropTabs((x) => x.id === tabId)
    updTab(tabId, (t) => ({ ...t, panes: rest, sessionId: rest[0].sessionId }))
    setFocusPane((f) => ({ ...f, [tabId]: rest[rest.length - 1].id }))
  }

  const reconnect = async (tabId: string, paneId: string): Promise<void> => {
    const pane = tabsRef.current.find((t) => t.id === tabId)?.panes?.find((p) => p.id === paneId)
    if (!pane || !pane.dead) return
    updTab(tabId, (t) => ({ ...t, panes: t.panes!.map((p) => (p.id === paneId ? { ...p, dead: false } : p)) }))
    try {
      const sid = await openSession(pane.profileId, pane.protocol)
      updTab(tabId, (t) => {
        const panes = t.panes!.map((p) => (p.id === paneId ? { ...p, sessionId: sid, dead: false } : p))
        return { ...t, panes, sessionId: panes[0].sessionId }
      })
    } catch (e) {
      setError('Não foi possível reconectar: ' + cleanErr(e))
      updTab(tabId, (t) => ({ ...t, panes: t.panes!.map((p) => (p.id === paneId ? { ...p, dead: true } : p)) }))
    }
  }

  const split = async (dir: 'row' | 'col', tabId = active): Promise<void> => {
    const tab = tabsRef.current.find((t) => t.id === tabId)
    if (!tab || tab.kind !== 'terminal') return
    const cur = tab.panes!.find((p) => p.id === focusPane[tab.id]) ?? tab.panes![0]
    try {
      const sid = await openSession(cur.profileId, cur.protocol)
      const pane: Pane = { id: crypto.randomUUID(), sessionId: sid, profileId: cur.profileId, protocol: cur.protocol }
      updTab(tab.id, (t) => ({ ...t, split: t.panes!.length > 1 ? t.split : dir, panes: [...t.panes!, pane] }))
      setFocusPane((f) => ({ ...f, [tab.id]: pane.id }))
    } catch (e) {
      setError('Não foi possível dividir: ' + cleanErr(e))
    }
  }

  const duplicate = async (t: Tab): Promise<void> => {
    if (t.kind !== 'terminal') return
    const p0 = t.panes![0]
    try {
      const sid = await openSession(p0.profileId, p0.protocol)
      addTab({ kind: 'terminal', title: t.title, sessionId: sid, profileId: p0.profileId, profileName: t.profileName, protocol: p0.protocol })
    } catch (e) {
      setError('Não foi possível duplicar: ' + cleanErr(e))
    }
  }

  const focusedPane = (): Pane | undefined => {
    const tab = tabsRef.current.find((t) => t.id === active)
    return tab?.panes?.find((p) => p.id === focusPane[tab.id]) ?? tab?.panes?.[0]
  }
  const allSessions = (): string[] => tabsRef.current.flatMap((t) => (t.panes ?? []).filter((p) => !p.dead).map((p) => p.sessionId))

  /** envia texto ao painel atual, ou a todos se "digitar em todos" estiver ligado */
  const sendText = (d: string): void => {
    if (broadcastRef.current) allSessions().forEach((s) => window.api.term.write(s, d))
    else {
      const p = focusedPane()
      if (p && !p.dead) window.api.term.write(p.sessionId, d)
    }
  }
  const broadcastRef = useRef(false)
  broadcastRef.current = broadcast
  const cfgRef = useRef<Settings | null>(null)
  cfgRef.current = cfg

  const runSnippet = (sn: Snippet): void => {
    setSnipMenu(false)
    sendText(sn.cmd.replace(/\n/g, '\r') + (sn.cmd.endsWith('\n') ? '' : '\r'))
  }
  const saveSnippets = async (l: Snippet[]): Promise<void> => setSnippets(await window.api.snippets.save(l))

  const toggleLog = async (): Promise<void> => {
    const tab = tabsRef.current.find((t) => t.id === active)
    const p = focusedPane()
    if (!tab || !p) return
    if (p.logFile) {
      await window.api.log.stop(p.sessionId)
      updTab(tab.id, (t) => ({ ...t, panes: t.panes!.map((x) => (x.id === p.id ? { ...x, logFile: undefined } : x)) }))
      return
    }
    const f = await window.api.log.start(p.sessionId, tab.title)
    if (f) updTab(tab.id, (t) => ({ ...t, panes: t.panes!.map((x) => (x.id === p.id ? { ...x, logFile: f } : x)) }))
  }

  const moveTab = (from: string, to: string): void => {
    if (from === to) return
    setTabs((ts) => {
      const a = ts.findIndex((t) => t.id === from)
      const b = ts.findIndex((t) => t.id === to)
      if (a < 0 || b < 0) return ts
      const n = [...ts]
      const [x] = n.splice(a, 1)
      n.splice(b, 0, x)
      return n
    })
  }

  const connect = async (p: Profile): Promise<void> => {
    const proto = p.protocol ?? 'ssh'
    const base = { title: p.name, profileId: p.id, profileName: p.name, protocol: proto }
    if (proto === 'vnc') return addTab({ ...base, kind: 'vnc', sessionId: '' })
    if (proto === 'rdp') return addTab({ ...base, kind: 'rdp', sessionId: '' })
    setBusy(p.id)
    setError('')
    try {
      if (proto === 'ftp' || proto === 'ftps') {
        const sid = await window.api.ftp.connect(p.id)
        addTab({ ...base, kind: 'files', sessionId: sid })
      } else {
        const sid = await window.api.term.connect(p.id, 100, 30)
        addTab({ ...base, kind: 'terminal', sessionId: sid })
      }
    } catch (e) {
      setError(`Falha ao conectar em ${p.name}: ${cleanErr(e)}`)
    }
    setBusy('')
  }

  const openLocal = async (shellId?: string): Promise<void> => {
    setShellMenu(false)
    try {
      const r = await window.api.shell.open(shellId, 100, 30)
      addTab({ kind: 'terminal', title: r.name, sessionId: r.id, profileId: '', profileName: 'Local', protocol: 'local' })
    } catch (e) {
      setError('Não foi possível abrir o terminal local: ' + cleanErr(e))
    }
  }

  const openFiles = (t: Tab): void => {
    const ex = tabs.find((x) => x.kind === 'files' && x.sessionId === t.sessionId)
    if (ex) return setActive(ex.id)
    addTab({ ...t, kind: 'files', title: `Arquivos ${t.profileName}` })
  }

  const closeTab = (t: Tab): void => {
    if (cfg?.confirmClose && t.kind !== 'files' && t.protocol !== 'local' && !confirm(`Fechar a conexão "${t.title}"?`)) return
    if (t.kind === 'terminal') {
      const sids = (t.panes ?? []).map((p) => p.sessionId)
      sids.forEach((s) => window.api.term.close(s))
      dropTabs((y) => y.id === t.id || (y.kind === 'files' && sids.includes(y.sessionId)))
    } else {
      if (t.kind === 'files' && t.protocol !== 'ssh') window.api.ftp.close(t.sessionId)
      dropTabs((y) => y.id === t.id)
    }
  }

  const save = async (p: Profile): Promise<void> => {
    setProfiles(await window.api.profiles.save(p))
    setForm(null)
  }
  const remove = async (p: Profile): Promise<void> => {
    if (confirm(`Excluir a conexão "${p.name}"?`)) setProfiles(await window.api.profiles.remove(p.id))
  }

  const activeTab = tabs.find((t) => t.id === active)

  // atalhos de teclado
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined)
  keyRef.current = (e: KeyboardEvent) => {
    const mac = window.api.platform === 'darwin'
    const mod = e.metaKey || (!mac && e.ctrlKey && e.shiftKey)
    const k = e.key.toLowerCase()
    const stop = (): void => { e.preventDefault(); e.stopPropagation() }
    if (mod && k === 'k') { stop(); setPalette(true); return }
    if (mod && k === 'd' && (!mac || !e.shiftKey)) { stop(); split('row'); return }
    if ((mac && e.metaKey && e.shiftKey && k === 'd') || (!mac && mod && k === 'e')) { stop(); split('col'); return }
    if (mod && e.shiftKey && k === 'i') { stop(); setBroadcast((b) => !b); return }
    if (mod && e.shiftKey && k === 's') { stop(); setSnipMenu((m) => !m); return }
    if (mod && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') && activeTab?.panes && activeTab.panes.length > 1) {
      stop()
      const ps = activeTab.panes
      const i = Math.max(0, ps.findIndex((p) => p.id === focusPane[activeTab.id]))
      const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
      setFocusPane((f) => ({ ...f, [activeTab.id]: ps[(i + d + ps.length) % ps.length].id }))
      return
    }
    if (mod && k === 'w' && activeTab?.panes && activeTab.panes.length > 1) {
      stop()
      const p = focusedPane()
      if (p) { window.api.term.close(p.sessionId); removePane(activeTab.id, p.id) }
      return
    }
    if (mod && e.key === ',') { e.preventDefault(); setSettings(true) }
    else if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); toggleSidebar() }
    else if (mod && e.key.toLowerCase() === 't') { e.preventDefault(); openLocal() }
    else if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); cfg && changeCfg({ fontSize: Math.min(32, cfg.fontSize + 1) }) }
    else if (mod && e.key === '-') { e.preventDefault(); cfg && changeCfg({ fontSize: Math.max(8, cfg.fontSize - 1) }) }
    else if (mod && e.key === '0') { e.preventDefault(); changeCfg({ fontSize: 13 }) }
    else if (mod && e.key.toLowerCase() === 'w' && activeTab) { e.preventDefault(); closeTab(activeTab) }
    else if (mod && /^[1-9]$/.test(e.key) && tabs[+e.key - 1]) { e.preventDefault(); setActive(tabs[+e.key - 1].id) }
    else if (e.ctrlKey && e.key === 'Tab' && tabs.length) {
      e.preventDefault()
      const i = tabs.findIndex((t) => t.id === active)
      setActive(tabs[(i + (e.shiftKey ? -1 : 1) + tabs.length) % tabs.length].id)
    }
  }
  useEffect(() => {
    const h = (e: KeyboardEvent): void => keyRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [])
  // ações do menu nativo (Configurações, Verificar atualizações, Novo terminal local)
  const menuRef = useRef<(a: 'settings' | 'updates' | 'new-local') => void>(() => undefined)
  menuRef.current = (a) => {
    if (a === 'settings' || a === 'updates') {
      setSettings(true)
      if (a === 'updates') void window.api.update.check()
    }
    if (a === 'new-local') void openLocal()
  }
  useEffect(() => window.api.onMenu((a) => menuRef.current(a)), [])


  const paletteItems: PaletteItem[] = [
    ...profiles.map((p) => ({ id: 'c' + p.id, label: p.name, hint: `Conectar · ${(p.protocol ?? 'ssh').toUpperCase()} · ${p.username ? p.username + '@' : ''}${p.host}`, icon: <ProtoIcon p={p.protocol} />, run: () => connect(p) })),
    ...snippets.map((sn) => ({ id: 's' + sn.id, label: sn.name, hint: 'Executar comando salvo · ' + sn.cmd.split('\n')[0], icon: <IconSnippet />, run: () => runSnippet(sn) })),
    ...tabs.map((t) => ({ id: 't' + t.id, label: t.title, hint: 'Ir para a aba', icon: <ProtoIcon p={t.kind === 'files' ? 'ftp' : t.protocol} />, run: () => setActive(t.id) })),
    { id: 'a-local', label: 'Novo terminal local', hint: '⌘T', icon: <ProtoIcon p="local" />, run: () => openLocal() },
    { id: 'a-new', label: 'Nova conexão', hint: 'Cadastrar servidor', icon: <IconPlus />, run: () => setForm({}) },
    { id: 'a-split', label: 'Dividir ao lado', hint: '⌘D', icon: <IconSplit dir="row" />, run: () => split('row') },
    { id: 'a-split2', label: 'Dividir abaixo', hint: '⇧⌘D', icon: <IconSplit dir="col" />, run: () => split('col') },
    { id: 'a-bc', label: broadcast ? 'Parar de digitar em todos' : 'Digitar em todos os terminais', hint: '⇧⌘I', icon: <IconBroadcast />, run: () => setBroadcast((b) => !b) },
    { id: 'a-log', label: focusedPane()?.logFile ? 'Parar gravação da sessão' : 'Gravar sessão em arquivo', hint: '.log', icon: <IconRecord />, run: toggleLog },
    { id: 'a-snip', label: 'Gerenciar comandos salvos', hint: '⇧⌘S', icon: <IconSnippet />, run: () => setSnipEdit(true) },
    { id: 'a-ssh', label: 'Importar do ~/.ssh/config', hint: 'Cria as conexões', icon: <IconFolder />, run: async () => { try { const r = await window.api.sshConfig.import(); setProfiles(await window.api.profiles.list()); setError(`${r.added} conexões importadas${r.skipped ? `, ${r.skipped} já existiam` : ''}`) } catch (e) { setError(cleanErr(e)) } } },
    { id: 'a-sb', label: collapsed ? 'Fixar barra lateral' : 'Desafixar barra lateral', hint: '⌘B', icon: <IconSidebar />, run: toggleSidebar },
    { id: 'a-set', label: 'Configurações', hint: '⌘,', icon: <IconGear />, run: () => setSettings(true) }
  ]
  const fp = focusedPane()

  return (
    <div className={'app' + (collapsed ? ' collapsed' : '') + (collapsed && peek ? ' peek' : '')}>
      {collapsed && <div className="hotzone" onMouseEnter={showPeek} />}
      <aside className="sidebar" onMouseEnter={() => collapsed && showPeek()} onMouseLeave={() => collapsed && !form && !settings && hidePeek()}>
        <div className={'drag brand' + (window.api.platform === 'darwin' ? ' mac' : '')}>
          <img src={logo} alt="" />
          <span>Synapto <b>Terminal</b></span>
          <button className={'sbtoggle' + (collapsed ? '' : ' pinned')} title={collapsed ? 'Fixar barra lateral (⌘B)' : 'Desafixar barra lateral — aparece ao passar o mouse na borda (⌘B)'} onClick={toggleSidebar}><IconPin off={collapsed} /></button>
        </div>
        <div className="side-head">
          <span>Conexões</span>
          <span className="hbtns">
            <button className="icon ghost" title="Novo grupo" onClick={() => setNewGroup((n) => n + 1)}><IconFolderPlus /></button>
            <button className="icon" title="Nova conexão" onClick={() => setForm({})}><IconPlus /></button>
          </span>
        </div>
        <div className="search">
          <IconSearch />
          <input placeholder="Buscar conexão…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <div className="plist">
          <ConnectionList
            profiles={profiles}
            setProfiles={setProfiles}
            filter={filter}
            busy={busy}
            onConnect={connect}
            onEdit={(p) => setForm({ p })}
            onRemove={remove}
            onNewIn={(g) => setForm({ group: g })}
            newGroupSignal={newGroup}
          />
        </div>
        <div className="side-foot">
          <button onClick={() => setSettings(true)}><IconGear /> Configurações <kbd>⌘,</kbd></button>
        </div>
      </aside>
      <main className="main">
        <div className={'tabbar' + (collapsed && window.api.platform === 'darwin' ? ' mac' : '')}>
          {collapsed && <button className="sbtoggle open" title="Fixar barra lateral (⌘B) — ou passe o mouse para ver" onMouseEnter={showPeek} onClick={toggleSidebar}><IconSidebar /></button>}
          {tabs.map((t) => (
            <div
              key={t.id}
              className={'tab' + (t.id === active ? ' active' : '') + (t.panes?.some((p) => p.dead) ? ' dead' : '')}
              draggable={renaming !== t.id}
              onDragStart={() => (dragTab.current = t.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => moveTab(dragTab.current, t.id)}
              onClick={() => setActive(t.id)}
              onDoubleClick={() => setRenaming(t.id)}
              onContextMenu={(e) => { e.preventDefault(); setTabMenu({ id: t.id, x: e.clientX, y: e.clientY }) }}
              title={t.panes?.some((p) => p.dead) ? 'Conexão caiu: clique no terminal e pressione Enter' : 'Duplo clique para renomear · arraste para reordenar'}
            >
              {renaming === t.id ? (
                <input
                  className="tabname"
                  autoFocus
                  defaultValue={t.title}
                  onClick={(e) => e.stopPropagation()}
                  onBlur={(e) => { const v = e.target.value.trim(); if (v) updTab(t.id, (x) => ({ ...x, title: v, custom: true })); setRenaming('') }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenaming('') }}
                />
              ) : (
                <span>
                  {t.kind === 'files' ? <ProtoIcon p="ftp" size={13} /> : <ProtoIcon p={t.protocol} size={13} />} {t.title}
                  {(t.panes?.length ?? 0) > 1 && <em className="pcount">{t.panes!.length}</em>}
                  {t.panes?.some((p) => p.logFile) && <i className="recdot" title="Gravando sessão" />}
                </span>
              )}
              <button onClick={(e) => { e.stopPropagation(); closeTab(t) }}>✕</button>
            </div>
          ))}
          <div className="newlocal">
            <button title="Novo terminal local (⌘T)" onClick={() => openLocal()}><ProtoIcon p="local" size={14} /></button>
            {shells.length > 1 && <button className="dd" title="Escolher shell" onClick={() => setShellMenu(!shellMenu)}><IconChevronDown /></button>}
            {shellMenu && (
              <div className="menu" onMouseLeave={() => setShellMenu(false)}>
                {shells.map((sh) => <div key={sh.id} onClick={() => openLocal(sh.id)}>{sh.name}</div>)}
              </div>
            )}
          </div>
          <div className="tools">
            {activeTab?.kind === 'terminal' && (
              <>
                <button className="ticon tip" data-tip="Dividir ao lado (⌘D)" aria-label="Dividir ao lado" onClick={() => split('row')}><IconSplit dir="row" /></button>
                <button className="ticon tip" data-tip="Dividir abaixo (⇧⌘D)" aria-label="Dividir abaixo" onClick={() => split('col')}><IconSplit dir="col" /></button>
                <button className={'ticon tip' + (fp?.logFile ? ' rec' : '')} data-tip={fp?.logFile ? 'Gravando em ' + fp.logFile + ' (clique para parar)' : 'Gravar sessão em arquivo .log'} aria-label="Gravar sessão" onClick={toggleLog}><IconRecord on={!!fp?.logFile} /></button>
              </>
            )}
            <button className={'ticon tip' + (broadcast ? ' bc' : '')} data-tip={broadcast ? 'Digitando em TODOS os terminais (⇧⌘I para parar)' : 'Digitar em todos os terminais (⇧⌘I)'} aria-label="Digitar em todos os terminais" onClick={() => setBroadcast(!broadcast)}><IconBroadcast /></button>
            <div className="snipwrap">
              <button className="ticon tip" data-tip="Comandos salvos (⇧⌘S)" aria-label="Comandos salvos" onClick={() => setSnipMenu(!snipMenu)}><IconSnippet /></button>
              {snipMenu && (
                <div className="menu right" onMouseLeave={() => setSnipMenu(false)}>
                  {snippets.length === 0 && <div className="muted small nohover">Nenhum comando salvo ainda</div>}
                  {snippets.map((sn) => <div key={sn.id} onClick={() => runSnippet(sn)} title={sn.cmd}><b>{sn.name}</b> <span className="muted small">{sn.cmd.split('\n')[0]}</span></div>)}
                  <div className="msep" onClick={() => { setSnipMenu(false); setSnipEdit(true) }}>＋ Gerenciar comandos…</div>
                </div>
              )}
            </div>
            {activeTab?.kind === 'terminal' && activeTab.protocol === 'ssh' && (
              <button className="tool" onClick={() => openFiles(activeTab)}><IconFolder /> Arquivos (SFTP/SCP)</button>
            )}
          </div>
        </div>
        {broadcast && <div className="bcbar">Digitando em todos os {allSessions().length} terminais abertos <button onClick={() => setBroadcast(false)}>Parar</button></div>}
        {error && <div className="err bar">{error} <button onClick={() => setError('')}>✕</button></div>}
        <div className="content">
          {tabs.length === 0 && (
            <div className="empty">
              <img className="hero" src={logo} alt="" />
              <h2>Synapto <span>Terminal</span></h2>
              <div className="pills">{['SSH', 'SFTP', 'SCP', 'FTP/FTPS', 'Telnet', 'VNC', 'RDP'].map((x) => <span key={x}>{x}</span>)}</div>
              <div className="quick">
                <button className="primary" onClick={() => setForm({})}><IconPlus /> Nova conexão</button>
                <button onClick={() => openLocal()}><ProtoIcon p="local" /> Terminal local</button>
                <button onClick={() => setSettings(true)}><IconGear /> Configurações</button>
              </div>
              {profiles.length > 0 && (
                <div className="recent">
                  <div className="muted small">Conectar rapidamente</div>
                  {profiles.slice(0, 6).map((p) => (
                    <button key={p.id} className={busy === p.id ? 'connecting' : ''} disabled={busy === p.id} onClick={() => connect(p)}>
                      <span>{busy === p.id ? <i className="spin" /> : <ProtoIcon p={p.protocol} />}</span>
                      <b>{p.name}</b>
                      <small>{busy === p.id ? 'Conectando…' : (p.username ? p.username + '@' : '') + p.host}</small>
                    </button>
                  ))}
                </div>
              )}
              <div className="muted small tips"><kbd>⌘T</kbd> terminal local · <kbd>⌘,</kbd> configurações · <kbd>⌘1…9</kbd> trocar de aba · <kbd>⌘+</kbd> <kbd>⌘−</kbd> fonte</div>
            </div>
          )}
          {tabs.map((t) => (
            <div key={t.id} className="tabpane" style={{ display: t.id === active ? 'flex' : 'none' }}>
              {t.kind === 'terminal' && cfg && (
                <div className={'panes ' + (t.split ?? 'row')}>
                  {t.panes!.map((p) => (
                    <div key={p.id} className={'pane' + (t.panes!.length > 1 && focusPane[t.id] === p.id ? ' on' : '')}>
                      <TerminalView
                        sessionId={p.sessionId}
                        active={t.id === active && (focusPane[t.id] ?? t.panes![0].id) === p.id}
                        settings={cfg}
                        title={t.title}
                        dead={p.dead}
                        onInput={broadcast ? (d) => allSessions().forEach((s) => window.api.term.write(s, d)) : undefined}
                        onReconnect={() => reconnect(t.id, p.id)}
                        onFocus={() => setFocusPane((f) => ({ ...f, [t.id]: p.id }))}
                      />
                    </div>
                  ))}
                </div>
              )}
              {t.kind === 'files' && cfg && <FilesView sessionId={t.sessionId} profileName={t.profileName} protocol={t.protocol} settings={cfg} />}
              {t.kind === 'vnc' && <VncView profileId={t.profileId} active={t.id === active} onClosed={() => closeTab(t)} />}
              {t.kind === 'rdp' && <RdpView profileId={t.profileId} active={t.id === active} />}
            </div>
          ))}
        </div>
      </main>
      {form && <ProfileForm initial={form.p} defaultGroup={form.group} profiles={profiles} onSave={save} onClose={() => setForm(null)} />}
      {palette && <Palette items={paletteItems} onClose={() => setPalette(false)} />}
      {snipEdit && <SnippetsDialog snippets={snippets} onSave={saveSnippets} onClose={() => setSnipEdit(false)} />}
      {tabMenu && (() => {
        const t = tabs.find((x) => x.id === tabMenu.id)
        if (!t) return null
        return (
          <div className="ctxbg" onMouseDown={() => setTabMenu(null)}>
            <div className="menu ctx" style={{ left: tabMenu.x, top: tabMenu.y }} onMouseDown={(e) => e.stopPropagation()}>
              <div onClick={() => { setRenaming(t.id); setTabMenu(null) }}>Renomear</div>
              {t.kind === 'terminal' && <div onClick={() => { duplicate(t); setTabMenu(null) }}>Duplicar</div>}
              {t.kind === 'terminal' && <div onClick={() => { setActive(t.id); setTabMenu(null); split('row', t.id) }}>Dividir ao lado</div>}
              {t.panes?.some((p) => p.dead) && <div onClick={() => { t.panes!.filter((p) => p.dead).forEach((p) => reconnect(t.id, p.id)); setTabMenu(null) }}>Reconectar</div>}
              <div onClick={() => { const others = tabs.filter((x) => x.id !== t.id); setTabMenu(null); others.forEach((x) => closeTab(x)) }}>Fechar as outras abas</div>
              <div onClick={() => { setTabMenu(null); closeTab(t) }}>Fechar</div>
            </div>
          </div>
        )
      })()}
      {settings && cfg && <SettingsForm settings={cfg} onChange={changeCfg} onClose={() => setSettings(false)} />}
    </div>
  )
}
