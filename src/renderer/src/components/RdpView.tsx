import { useEffect, useRef, useState } from 'react'
import Guacamole from 'guacamole-common-js'
import { cleanErr } from '../types'

const STATES = ['Parado', 'Conectando…', 'Aguardando…', '', 'Desconectando…', 'Desconectado.']

export default function RdpView({ profileId, active }: { profileId: string; active: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const client = useRef<any>(null)
  const kb = useRef<any>(null)
  const [status, setStatus] = useState('Conectando…')
  const [offline, setOffline] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let dead = false
    setStatus('Conectando…')
    setOffline(false)
    const box = host.current!
    const w = Math.max(800, Math.floor(box.clientWidth))
    const h = Math.max(600, Math.floor(box.clientHeight))
    window.api.rdp
      .open(profileId, w, h)
      .then((url) => {
        if (dead) return
        const tunnel = new Guacamole.WebSocketTunnel(url.split('?')[0])
        const c = new Guacamole.Client(tunnel)
        client.current = c
        const disp = c.getDisplay().getElement()
        box.innerHTML = ''
        box.appendChild(disp)
        c.onstatechange = (s: number) => setStatus(STATES[s] ?? '')
        c.onerror = (e: any) => setStatus('Erro: ' + (e.message || e.code))
        const fit = (): void => {
          const d = c.getDisplay()
          const sw = box.clientWidth / (d.getWidth() || 1)
          const sh = box.clientHeight / (d.getHeight() || 1)
          d.scale(Math.min(sw, sh, 1))
        }
        c.getDisplay().onresize = fit
        new ResizeObserver(fit).observe(box)

        const mouse = new Guacamole.Mouse(disp)
        const send = (st: any): void => {
          const scale = c.getDisplay().getScale()
          c.sendMouseState(new Guacamole.Mouse.State(st.x / scale, st.y / scale, st.left, st.middle, st.right, st.up, st.down))
        }
        mouse.onEach(['mousedown', 'mouseup', 'mousemove'], (e: any) => send(e.state))
        const k = new Guacamole.Keyboard(disp)
        disp.tabIndex = 0
        k.onkeydown = (sym: number) => c.sendKeyEvent(1, sym)
        k.onkeyup = (sym: number) => c.sendKeyEvent(0, sym)
        kb.current = k
        c.onclipboard = (stream: any, mime: string) => {
          if (!/^text\//.test(mime)) return
          const r = new Guacamole.StringReader(stream)
          let txt = ''
          r.ontext = (t: string) => (txt += t)
          r.onend = () => navigator.clipboard.writeText(txt).catch(() => undefined)
        }
        c.connect(url.split('?')[1])
      })
      .catch((e) => {
        const msg = cleanErr(e)
        if (msg.includes('GUACD_OFFLINE')) setOffline(true)
        setStatus(msg.replace('GUACD_OFFLINE: ', ''))
      })
    return () => {
      dead = true
      kb.current?.reset?.()
      client.current?.disconnect()
    }
  }, [profileId, attempt])

  useEffect(() => {
    if (active) (host.current?.firstChild as HTMLElement | null)?.focus()
  }, [active])

  const sendClipboard = async (): Promise<void> => {
    const c = client.current
    if (!c) return
    const text = await navigator.clipboard.readText()
    const stream = c.createClipboardStream('text/plain')
    const w = new Guacamole.StringWriter(stream)
    w.sendText(text)
    w.sendEnd()
  }
  const cad = (): void => {
    const c = client.current
    if (!c) return
    for (const k of [0xffe3, 0xffe9, 0xffff]) c.sendKeyEvent(1, k)
    for (const k of [0xffff, 0xffe9, 0xffe3]) c.sendKeyEvent(0, k)
  }

  return (
    <div className="remote">
      <div className="rbar">
        <button onClick={cad}>Ctrl+Alt+Del</button>
        <button onClick={sendClipboard}>Enviar área de transferência</button>
        <span className="muted">{status}</span>
        {offline && (
          <button
            className="primary"
            onClick={async () => {
              setStatus('Iniciando guacd no Docker (o primeiro download leva um minuto)…')
              try {
                await window.api.rdp.startGuacd()
                await new Promise((r) => setTimeout(r, 2000))
                setAttempt((a) => a + 1)
              } catch (e) {
                setStatus('Não foi possível iniciar o Docker: ' + cleanErr(e))
              }
            }}
          >
            Iniciar guacd (Docker)
          </button>
        )}
        {!offline && status.startsWith('Erro') && <button onClick={() => setAttempt((a) => a + 1)}>Reconectar</button>}
      </div>
      <div className="screen" ref={host} onMouseDown={(e) => (e.currentTarget.firstChild as HTMLElement | null)?.focus()} />
    </div>
  )
}
