import { useEffect, useState } from 'react'
import { PROTOCOLS, Profile } from '../types'
import { PromptDialog } from './Dialog'
import { IconEdit, IconTrash, IconPlus, ProtoIcon } from './Icons'

const NONE = ''

export default function ConnectionList({
  profiles,
  setProfiles,
  filter,
  busy,
  onConnect,
  onEdit,
  onRemove,
  onNewIn,
  newGroupSignal
}: {
  profiles: Profile[]
  setProfiles: (p: Profile[]) => void
  filter: string
  busy: string
  onConnect: (p: Profile) => void
  onEdit: (p: Profile) => void
  onRemove: (p: Profile) => void
  onNewIn: (group: string) => void
  newGroupSignal: number
}) {
  const [groups, setGroups] = useState<string[]>([])
  const [collapsed, setCollapsed] = useState<string[]>([])
  const [dlg, setDlg] = useState<{ kind: 'new' } | { kind: 'rename'; name: string } | null>(null)
  const [dragOver, setDragOver] = useState<string | null>(null)
  const [dragGroup, setDragGroup] = useState<string | null>(null)

  const apply = (g: { groups: string[]; collapsed: string[] }): void => {
    setGroups(g.groups)
    setCollapsed(g.collapsed)
  }
  useEffect(() => {
    window.api.groups.get().then(apply)
  }, [profiles])
  useEffect(() => {
    if (newGroupSignal) setDlg({ kind: 'new' })
  }, [newGroupSignal])

  const q = filter.toLowerCase()
  const match = (p: Profile): boolean =>
    `${p.name} ${p.host} ${p.username} ${p.group ?? ''} ${p.protocol}`.toLowerCase().includes(q)
  const shown = profiles.filter(match)
  const ungrouped = shown.filter((p) => !p.group || !groups.includes(p.group))
  const sections: string[] = [...groups, ...(ungrouped.length || groups.length === 0 ? [NONE] : [])]

  const toggle = (g: string): void => {
    const c = collapsed.includes(g) ? collapsed.filter((x) => x !== g) : [...collapsed, g]
    setCollapsed(c)
    window.api.groups.save({ collapsed: c })
  }
  const drop = async (target: string, e: React.DragEvent): Promise<void> => {
    setDragOver(null)
    const pid = e.dataTransfer.getData('application/x-profile')
    const gname = e.dataTransfer.getData('application/x-group')
    if (pid) setProfiles(await window.api.groups.move(pid, target))
    else if (gname && gname !== target && target !== NONE) {
      const order = groups.filter((x) => x !== gname)
      order.splice(order.indexOf(target), 0, gname)
      apply(await window.api.groups.save({ groups: order }))
    }
    setDragGroup(null)
  }
  const removeGroup = async (g: string): Promise<void> => {
    const n = profiles.filter((p) => p.group === g).length
    if (!confirm(n ? `Excluir o grupo "${g}"? As ${n} conexões dele vão para "Sem grupo".` : `Excluir o grupo "${g}"?`)) return
    const r = await window.api.groups.remove(g)
    apply(r.groups)
    setProfiles(r.profiles)
  }

  if (profiles.length === 0 && groups.length === 0)
    return <div className="muted pad">Nenhuma conexão ainda. Clique em ＋ para criar.</div>

  return (
    <>
      {sections.map((g) => {
        const items = g === NONE ? ungrouped : shown.filter((p) => p.group === g)
        if (q && items.length === 0) return null
        const closed = !q && collapsed.includes(g)
        return (
          <div
            key={g || '__none'}
            className={'gsec' + (dragOver === g ? ' over' : '')}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('application/x-profile') || (dragGroup && g !== NONE)) {
                e.preventDefault()
                setDragOver(g)
              }
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragOver(null)}
            onDrop={(e) => drop(g, e)}
          >
            {(groups.length > 0 || g !== NONE) && (
              <div
                className="ghead"
                draggable={g !== NONE}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-group', g)
                  setDragGroup(g)
                }}
                onDragEnd={() => setDragGroup(null)}
                onClick={() => toggle(g)}
              >
                <span className={'chev' + (closed ? '' : ' open')}>▸</span>
                <span className="gname">{g || 'Sem grupo'}</span>
                <span className="gcount">{items.length}</span>
                {g !== NONE && (
                  <span className="gact" onClick={(e) => e.stopPropagation()}>
                    <button title="Nova conexão neste grupo" onClick={() => onNewIn(g)}><IconPlus /></button>
                    <button title="Renomear grupo" onClick={() => setDlg({ kind: 'rename', name: g })}><IconEdit /></button>
                    <button title="Excluir grupo" onClick={() => removeGroup(g)}><IconTrash /></button>
                  </span>
                )}
              </div>
            )}
            {!closed && items.map((p) => (
              <div
                key={p.id}
                className={'profile' + (g !== NONE || groups.length ? ' nested' : '')}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-profile', p.id)
                  e.dataTransfer.effectAllowed = 'move'
                }}
              >
                <div className="pinfo" onClick={() => onConnect(p)} title="Clique para conectar · arraste para outro grupo">
                  <div className="pname">{busy === p.id ? <span className="spin" /> : <ProtoIcon p={p.protocol} size={14} />} {p.name}</div>
                  <div className="phost" title={`${(p.protocol ?? 'ssh').toUpperCase()} · ${p.username ? p.username + '@' : ''}${p.host}${p.port ? ':' + p.port : ''}`}>
                    {(p.protocol ?? 'ssh').toUpperCase()} · {p.username ? p.username + '@' : ''}{p.host}{p.port && p.port !== PROTOCOLS.find((x) => x.id === (p.protocol ?? 'ssh'))?.port ? ':' + p.port : ''}
                  </div>
                </div>
                <button title="Editar" onClick={() => onEdit(p)}><IconEdit /></button>
                <button title="Excluir" onClick={() => onRemove(p)}><IconTrash /></button>
              </div>
            ))}
            {!closed && items.length === 0 && g !== NONE && (
              <div className="gempty">Arraste conexões para cá ou use ＋</div>
            )}
          </div>
        )
      })}

      {dlg?.kind === 'new' && (
        <PromptDialog
          title="Novo grupo"
          onClose={() => setDlg(null)}
          onOk={async (v) => {
            setDlg(null)
            if (!groups.includes(v)) apply(await window.api.groups.save({ groups: [...groups, v] }))
          }}
        />
      )}
      {dlg?.kind === 'rename' && (
        <PromptDialog
          title="Renomear grupo"
          initial={dlg.name}
          onClose={() => setDlg(null)}
          onOk={async (v) => {
            const from = dlg.name
            setDlg(null)
            if (v === from) return
            const r = await window.api.groups.rename(from, v)
            apply(r.groups)
            setProfiles(r.profiles)
          }}
        />
      )}
    </>
  )
}
