import { ReactNode, useEffect, useMemo, useRef, useState } from 'react'

export interface PaletteItem {
  id: string
  label: string
  hint?: string
  icon?: ReactNode
  run: () => void
}

const norm = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Paleta de comandos (⌘K): busca conexões, comandos salvos, abas e ações. */
export default function Palette({ items, onClose }: { items: PaletteItem[]; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    return items.filter((it) => {
      const t = norm(it.label + ' ' + (it.hint ?? ''))
      return words.every((w) => t.includes(w))
    }).slice(0, 50)
  }, [q, items])
  useEffect(() => setI(0), [q])
  useEffect(() => {
    list.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }, [i])
  const pick = (it?: PaletteItem): void => {
    if (!it) return
    onClose()
    it.run()
  }
  return (
    <div className="modal-bg palbg" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          placeholder="Conectar, executar comando salvo, ir para aba ou ação…"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            else if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(shown.length - 1, x + 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
            else if (e.key === 'Enter') pick(shown[i])
          }}
        />
        <div className="pallist" ref={list}>
          {shown.map((it, n) => (
            <div key={it.id} className={'palitem' + (n === i ? ' on' : '')} onMouseEnter={() => setI(n)} onClick={() => pick(it)}>
              <span className="palic">{it.icon}</span>
              <span className="pallabel">{it.label}</span>
              <span className="palhint">{it.hint}</span>
            </div>
          ))}
          {!shown.length && <div className="muted small palempty">Nada encontrado</div>}
        </div>
      </div>
    </div>
  )
}
