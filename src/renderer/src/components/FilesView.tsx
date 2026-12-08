import { useEffect, useMemo, useRef, useState } from 'react'
import { cleanErr } from '../types'
import type { Settings } from '../settings'
import FilePane, { FsAdapter, PaneHandle } from './FilePane'

interface Transfer {
  id: string
  label: string
  file: string
  done: number
  total: number
  status: 'run' | 'ok' | 'err'
  error?: string
}

const sepOf = (p: string): string => (p.includes('\\') && !p.includes('/') ? '\\' : '/')
const joinPath = (b: string, n: string): string => (b.endsWith(sepOf(b)) ? b + n : b + sepOf(b) + n)
const parentOf = (p: string): string => {
  const s = sepOf(p)
  const parts = p.split(s).filter(Boolean)
  parts.pop()
  const root = /^[A-Za-z]:/.test(p) ? '' : s
  return parts.length ? root + parts.join(s) + (/^[A-Za-z]:$/.test(parts.join(s)) ? s : '') : s
}

export default function FilesView({ sessionId, profileName, protocol, settings }: { sessionId: string; profileName: string; protocol: string; settings: Settings }) {
  const [mode, setMode] = useState<'sftp' | 'scp'>('sftp')
  const localRef = useRef<PaneHandle>(null)
  const remoteRef = useRef<PaneHandle>(null)
  const [transfers, setTransfers] = useState<Transfer[]>([])

  const localFs: FsAdapter = useMemo(
    () => ({
      list: (p) => window.api.local.list(p),
      mkdir: (p) => window.api.local.mkdir(p),
      rename: (a, b) => window.api.local.rename(a, b),
      remove: (p) => window.api.local.remove(p),
      join: joinPath,
      parent: parentOf
    }),
    []
  )
  const remoteFs: FsAdapter = useMemo(
    () => ({
      list: (p) => window.api.remote.list(sessionId, p),
      mkdir: (p) => window.api.remote.mkdir(sessionId, p),
      rename: (a, b) => window.api.remote.rename(sessionId, a, b),
      remove: (p, d) => window.api.remote.remove(sessionId, p, d),
      join: (b, n) => (b.endsWith('/') ? b + n : b + '/' + n),
      parent: (p) => p.replace(/\/[^/]*\/?$/, '') || '/'
    }),
    [sessionId]
  )

  useEffect(
    () =>
      window.api.transfer.onProgress((tid, name, done, total) =>
        setTransfers((t) => t.map((x) => (x.id === tid ? { ...x, file: name, done, total } : x)))
      ),
    []
  )

  const run = async (label: string, job: (tid: string) => Promise<unknown>, after: () => void): Promise<void> => {
    const id = crypto.randomUUID()
    setTransfers((t) => [{ id, label, file: '', done: 0, total: 1, status: 'run' }, ...t])
    try {
      await job(id)
      setTransfers((t) => t.map((x) => (x.id === id ? { ...x, status: 'ok', done: x.total } : x)))
    } catch (e) {
      setTransfers((t) => t.map((x) => (x.id === id ? { ...x, status: 'err', error: cleanErr(e) } : x)))
    }
    after()
  }

  const upload = (): void => {
    const lp = localRef.current!, rp = remoteRef.current!
    for (const it of lp.selected())
      run(`↑ ${it.name}`, (tid) => window.api.transfer.upload(sessionId, tid, localFs.join(lp.path(), it.name), remoteFs.join(rp.path(), it.name), mode), () => rp.refresh())
  }
  const download = (): void => {
    const lp = localRef.current!, rp = remoteRef.current!
    for (const it of rp.selected())
      run(`↓ ${it.name}`, (tid) => window.api.transfer.download(sessionId, tid, remoteFs.join(rp.path(), it.name), localFs.join(lp.path(), it.name), it.isDir, mode), () => lp.refresh())
  }

  return (
    <div className="sftp">
      <div className="panes">
        <FilePane ref={localRef} side="local" title="Local" fs={localFs} settings={settings} onDropFrom={() => download()} />
        <div className="mid">
          <button title="Enviar selecionados" onClick={upload}>→</button>
          <button title="Baixar selecionados" onClick={download}>←</button>
          {protocol === 'ssh' && (
            <select className="mode" title="Protocolo de transferência" value={mode} onChange={(e) => setMode(e.target.value as 'sftp' | 'scp')}>
              <option value="sftp">SFTP</option>
              <option value="scp">SCP</option>
            </select>
          )}
        </div>
        <FilePane ref={remoteRef} side="remote" title={`Remoto (${protocol.toUpperCase()}) — ${profileName}`} fs={remoteFs} settings={settings} onDropFrom={() => upload()} />
      </div>
      <div className="transfers">
        {transfers.length === 0 && <div className="muted">Arraste arquivos entre os painéis ou use as setas.</div>}
        {transfers.map((t) => (
          <div key={t.id} className={'tr ' + t.status}>
            <span className="tl">{t.label}</span>
            <span className="tf">{t.status === 'err' ? t.error : t.file}</span>
            <progress value={t.done} max={t.total || 1} />
            <span>{t.status === 'ok' ? '✓' : t.status === 'err' ? '✗' : Math.round((t.done / (t.total || 1)) * 100) + '%'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
