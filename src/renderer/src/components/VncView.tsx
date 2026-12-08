import { useEffect, useRef, useState } from 'react'
import RFB from '@novnc/novnc'
import { cleanErr } from '../types'

export default function VncView({ profileId, active, onClosed }: { profileId: string; active: boolean; onClosed: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  const rfb = useRef<any>(null)
  const [status, setStatus] = useState('Conectando…')
  const [scale, setScale] = useState(true)
  const [viewOnly, setViewOnly] = useState(false)

  useEffect(() => {
    let bridgeId = ''
    let dead = false
    window.api.vnc
      .open(profileId)
      .then(({ id, url, password }) => {
        bridgeId = id
        if (dead) return window.api.vnc.close(id)
        const r = new RFB(el.current!, url, { credentials: { password } })
        r.scaleViewport = true
        r.resizeSession = true
        r.focusOnClick = true
        r.addEventListener('connect', () => setStatus(''))
        r.addEventListener('disconnect', (e: any) => {
          setStatus(e.detail.clean ? 'Desconectado.' : 'Conexão perdida.')
          window.api.vnc.close(bridgeId)
        })
        r.addEventListener('credentialsrequired', () => {
          const pw = prompt('Senha VNC') ?? ''
          r.sendCredentials({ password: pw, username: '' })
        })
        r.addEventListener('securityfailure', (e: any) => setStatus('Falha de autenticação: ' + (e.detail.reason || '')))
        rfb.current = r
      })
      .catch((e) => setStatus('Erro: ' + cleanErr(e)))
    return () => {
      dead = true
      rfb.current?.disconnect()
      if (bridgeId) window.api.vnc.close(bridgeId)
    }
  }, [profileId])

  useEffect(() => {
    if (active) rfb.current?.focus()
  }, [active])

  return (
    <div className="remote">
      <div className="rbar">
        <label className="check"><input type="checkbox" checked={scale} onChange={(e) => { setScale(e.target.checked); if (rfb.current) rfb.current.scaleViewport = e.target.checked }} /> Ajustar à janela</label>
        <label className="check"><input type="checkbox" checked={viewOnly} onChange={(e) => { setViewOnly(e.target.checked); if (rfb.current) rfb.current.viewOnly = e.target.checked }} /> Só visualizar</label>
        <button onClick={() => rfb.current?.sendCtrlAltDel()}>Ctrl+Alt+Del</button>
        <button onClick={() => rfb.current?.clipboardPasteFrom(prompt('Texto para enviar à área de transferência remota') ?? '')}>Colar texto</button>
        <span className="muted">{status}</span>
        {status && status !== 'Conectando…' && <button onClick={onClosed}>Fechar</button>}
      </div>
      <div className="screen" ref={el} />
    </div>
  )
}
