import { useEffect, useRef, useState } from 'react'
import { Profile, Tab, protoInfo, cleanErr } from './types'
import TerminalView from './components/TerminalView'
import FilesView from './components/FilesView'
import VncView from './components/VncView'
import RdpView from './components/RdpView'
import ProfileForm from './components/ProfileForm'
import ConnectionList from './components/ConnectionList'
import SettingsForm from './components/SettingsForm'
import { Settings } from './settings'
import logo from './assets/logo.png'
import { IconGear, IconPlus, IconEdit, IconTrash, IconSearch, IconFolder, IconFolderPlus, ProtoIcon, IconChevronDown, IconSidebar, IconPin } from './components/Icons'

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
    return window.api.term.onClose((sid) => dropTabs((x) => x.sessionId === sid))
  }, [])

  const addTab = (t: Omit<Tab, 'id'>): void => {
    const tab = { ...t, id: crypto.randomUUID() }
    setTabs((x) => [...x, tab])
    setActive(tab.id)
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
      window.api.term.close(t.sessionId)
      dropTabs((y) => y.sessionId === t.sessionId)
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
    const mod = e.metaKey || (window.api.platform !== 'darwin' && e.ctrlKey && e.shiftKey)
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
            <div key={t.id} className={'tab' + (t.id === active ? ' active' : '')} onClick={() => setActive(t.id)}>
              <span>{t.kind === 'files' ? <ProtoIcon p="ftp" size={13} /> : <ProtoIcon p={t.protocol} size={13} />} {t.title}</span>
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
          {activeTab?.kind === 'terminal' && activeTab.protocol === 'ssh' && (
            <button className="tool" onClick={() => openFiles(activeTab)}><IconFolder /> Arquivos (SFTP/SCP)</button>
          )}
        </div>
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
              {t.kind === 'terminal' && cfg && <TerminalView sessionId={t.sessionId} active={t.id === active} settings={cfg} />}
              {t.kind === 'files' && cfg && <FilesView sessionId={t.sessionId} profileName={t.profileName} protocol={t.protocol} settings={cfg} />}
              {t.kind === 'vnc' && <VncView profileId={t.profileId} active={t.id === active} onClosed={() => closeTab(t)} />}
              {t.kind === 'rdp' && <RdpView profileId={t.profileId} active={t.id === active} />}
            </div>
          ))}
        </div>
      </main>
      {form && <ProfileForm initial={form.p} defaultGroup={form.group} profiles={profiles} onSave={save} onClose={() => setForm(null)} />}
      {settings && cfg && <SettingsForm settings={cfg} onChange={changeCfg} onClose={() => setSettings(false)} />}
    </div>
  )
}
