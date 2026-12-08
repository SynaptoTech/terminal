import { ReactNode, useState } from 'react'

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  )
}

export function PromptDialog({
  title,
  initial = '',
  onOk,
  onClose
}: {
  title: string
  initial?: string
  onOk: (v: string) => void
  onClose: () => void
}) {
  const [v, setV] = useState(initial)
  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (v.trim()) onOk(v.trim())
        }}
      >
        <input autoFocus value={v} onChange={(e) => setV(e.target.value)} />
        <div className="actions">
          <button type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">OK</button>
        </div>
      </form>
    </Modal>
  )
}
