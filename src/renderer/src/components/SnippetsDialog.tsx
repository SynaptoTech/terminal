import { useState } from 'react'

export interface Snippet {
  id: string
  name: string
  cmd: string
}

/** Cadastro dos comandos salvos (snippets). */
export default function SnippetsDialog({ snippets, onSave, onClose }: { snippets: Snippet[]; onSave: (l: Snippet[]) => void; onClose: () => void }) {
  const [list, setList] = useState<Snippet[]>(snippets.length ? snippets : [{ id: crypto.randomUUID(), name: '', cmd: '' }])
  const upd = (id: string, patch: Partial<Snippet>): void => setList((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const save = (): void => {
    onSave(list.filter((x) => x.cmd.trim()).map((x) => ({ ...x, name: x.name.trim() || x.cmd.trim().split('\n')[0].slice(0, 40) })))
    onClose()
  }
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal snippets" onMouseDown={(e) => e.stopPropagation()}>
        <header>
          <h3>Comandos salvos</h3>
          <button className="sclose" onClick={onClose}>✕</button>
        </header>
        <p className="hint">Envie com um clique (ícone <b>&lt;/&gt;</b> na barra de abas, <kbd>⇧⌘S</kbd> ou <kbd>⌘K</kbd>). Várias linhas viram vários comandos. Com “digitar em todos” ligado, vai para todos os terminais.</p>
        <div className="sniplist">
          {list.map((x) => (
            <div className="snip" key={x.id}>
              <input placeholder="Nome (ex.: Ver logs)" value={x.name} onChange={(e) => upd(x.id, { name: e.target.value })} />
              <textarea placeholder="Comando (ex.: tail -f /var/log/syslog)" rows={Math.min(5, Math.max(1, x.cmd.split('\n').length))} value={x.cmd} onChange={(e) => upd(x.id, { cmd: e.target.value })} />
              <button title="Excluir" onClick={() => setList((l) => l.filter((y) => y.id !== x.id))}>✕</button>
            </div>
          ))}
        </div>
        <button className="link" onClick={() => setList((l) => [...l, { id: crypto.randomUUID(), name: '', cmd: '' }])}>＋ Adicionar comando</button>
        <footer>
          <span />
          <button onClick={onClose}>Cancelar</button>
          <button className="primary" onClick={save}>Salvar</button>
        </footer>
      </div>
    </div>
  )
}
