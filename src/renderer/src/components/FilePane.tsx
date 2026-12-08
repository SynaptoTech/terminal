import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react'
import { FileItem, cleanErr } from '../types'
import type { Settings } from '../settings'
import { PromptDialog } from './Dialog'

export interface FsAdapter {
  list: (path: string) => Promise<{ path: string; entries: FileItem[] }>
  mkdir: (path: string) => Promise<unknown>
  rename: (from: string, to: string) => Promise<unknown>
  remove: (path: string, isDir: boolean) => Promise<unknown>
  join: (base: string, name: string) => string
  parent: (path: string) => string
}

export interface PaneHandle {
  selected: () => FileItem[]
  path: () => string
  refresh: () => void
}

const fmtSize = (n: number): string => {
  if (n < 1024) return `${n} B`
  const u = ['KB', 'MB', 'GB', 'TB']
  let i = -1
  do {
    n /= 1024
    i++
  } while (n >= 1024 && i < u.length - 1)
  return `${n.toFixed(1)} ${u[i]}`
}

type Dlg = { kind: 'mkdir' } | { kind: 'rename'; item: FileItem } | null

const FilePane = forwardRef<PaneHandle, {
  side: 'local' | 'remote'
  title: string
  fs: FsAdapter
  settings: Settings
  onDropFrom: (side: 'local' | 'remote') => void
}>(({ side, title, fs, settings, onDropFrom }, ref) => {
  const [path, setPath] = useState('')
  const [entries, setEntries] = useState<FileItem[]>([])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [err, setErr] = useState('')
  const [dlg, setDlg] = useState<Dlg>(null)
  const [over, setOver] = useState(false)
  const [pathInput, setPathInput] = useState('')

  const load = useCallback(
    async (p: string) => {
      try {
        const r = await fs.list(p)
        r.entries.sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name))
        setPath(r.path)
        setPathInput(r.path)
        setEntries(r.entries)
        setSel(new Set())
        setErr('')
      } catch (e) {
        setErr(cleanErr(e))
      }
    },
    [fs]
  )

  useEffect(() => {
    load(side === 'local' ? '' : '.')
  }, [load, side])

  useImperativeHandle(ref, () => ({
    selected: () => entries.filter((e) => sel.has(e.name)),
    path: () => path,
    refresh: () => load(path)
  }))

  const click = (e: React.MouseEvent, name: string): void => {
    const n = new Set(e.metaKey || e.ctrlKey ? sel : [])
    if (n.has(name) && (e.metaKey || e.ctrlKey)) n.delete(name)
    else n.add(name)
    setSel(n)
  }

  const del = async (): Promise<void> => {
    const items = entries.filter((e) => sel.has(e.name))
    if (!items.length || (settings.confirmDelete && !confirm(`Excluir ${items.length} item(ns)?`))) return
    try {
      for (const i of items) await fs.remove(fs.join(path, i.name), i.isDir)
    } catch (e) {
      setErr(cleanErr(e))
    }
    load(path)
  }

  return (
    <div
      className={'pane' + (over ? ' over' : '')}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-side')) {
          e.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false)
        const from = e.dataTransfer.getData('application/x-side') as 'local' | 'remote'
        if (from && from !== side) onDropFrom(from)
      }}
    >
      <div className="pane-head">
        <strong>{title}</strong>
        <button title="Pasta acima" onClick={() => load(fs.parent(path))}>↑</button>
        <button title="Atualizar" onClick={() => load(path)}>⟳</button>
        <button title="Nova pasta" onClick={() => setDlg({ kind: 'mkdir' })}>＋📁</button>
        <button
          title="Renomear"
          disabled={sel.size !== 1}
          onClick={() => setDlg({ kind: 'rename', item: entries.find((e) => sel.has(e.name))! })}
        >✎</button>
        <button title="Excluir" disabled={!sel.size} onClick={del}>🗑</button>
      </div>
      <form className="pathbar" onSubmit={(e) => { e.preventDefault(); load(pathInput) }}>
        <input value={pathInput} onChange={(e) => setPathInput(e.target.value)} />
      </form>
      {err && <div className="err">{err}</div>}
      <div className="files">
        <table>
          <thead>
            <tr><th>Nome</th><th style={{ width: 90 }}>Tamanho</th><th style={{ width: 140 }}>Modificado</th></tr>
          </thead>
          <tbody>
            {entries.filter((f) => settings.showHidden || !f.name.startsWith('.')).map((f) => (
              <tr
                key={f.name}
                className={sel.has(f.name) ? 'sel' : ''}
                draggable
                onDragStart={(e) => {
                  if (!sel.has(f.name)) setSel(new Set([f.name]))
                  e.dataTransfer.setData('application/x-side', side)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={(e) => click(e, f.name)}
                onDoubleClick={() => f.isDir && load(fs.join(path, f.name))}
              >
                <td>{f.isDir ? '📁' : '📄'} {f.name}</td>
                <td className="num">{f.isDir ? '' : fmtSize(f.size)}</td>
                <td>{new Date(f.mtime).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {dlg?.kind === 'mkdir' && (
        <PromptDialog
          title="Nova pasta"
          onClose={() => setDlg(null)}
          onOk={async (v) => {
            setDlg(null)
            try { await fs.mkdir(fs.join(path, v)) } catch (e) { setErr(cleanErr(e)) }
            load(path)
          }}
        />
      )}
      {dlg?.kind === 'rename' && (
        <PromptDialog
          title="Renomear"
          initial={dlg.item.name}
          onClose={() => setDlg(null)}
          onOk={async (v) => {
            const item = dlg.item
            setDlg(null)
            try { await fs.rename(fs.join(path, item.name), fs.join(path, v)) } catch (e) { setErr(cleanErr(e)) }
            load(path)
          }}
        />
      )}
    </div>
  )
})

export default FilePane
