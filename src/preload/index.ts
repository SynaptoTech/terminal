import { contextBridge, ipcRenderer } from 'electron'
import type { UpdateState } from '../shared/update'

const inv = (ch: string, ...a: unknown[]): Promise<any> => ipcRenderer.invoke(ch, ...a)
const on = (ch: string, fn: (...a: any[]) => void): (() => void) => {
  const l = (_e: unknown, ...a: any[]): void => fn(...a)
  ipcRenderer.on(ch, l)
  return () => ipcRenderer.removeListener(ch, l)
}

const api = {
  profiles: {
    list: () => inv('profiles:list'),
    save: (p: unknown) => inv('profiles:save', p),
    remove: (id: string) => inv('profiles:delete', id),
    test: (p: unknown): Promise<number> => inv('profiles:test', p)
  },
  groups: {
    get: (): Promise<{ groups: string[]; collapsed: string[] }> => inv('groups:get'),
    save: (g: { groups?: string[]; collapsed?: string[] }): Promise<{ groups: string[]; collapsed: string[] }> => inv('groups:save', g),
    rename: (a: string, b: string) => inv('groups:rename', a, b),
    remove: (n: string) => inv('groups:delete', n),
    move: (id: string, g: string) => inv('profiles:move', id, g)
  },
  keys: {
    list: (): Promise<string[]> => inv('keys:list'),
    pick: (): Promise<string | null> => inv('keys:pick')
  },
  settings: {
    get: () => inv('settings:get'),
    save: (s: unknown) => inv('settings:save', s)
  },
  hosts: {
    list: (): Promise<{ host: string; fingerprint: string }[]> => inv('hosts:list'),
    forget: (h: string) => inv('hosts:forget', h)
  },
  term: {
    connect: (id: string, cols: number, rows: number): Promise<string> => inv('term:connect', id, cols, rows),
    write: (id: string, d: string) => ipcRenderer.send('term:write', id, d),
    resize: (id: string, c: number, r: number) => ipcRenderer.send('term:resize', id, c, r),
    close: (id: string) => inv('term:close', id),
    onData: (fn: (id: string, d: string) => void) => on('term:data', fn),
    onClose: (fn: (id: string) => void) => on('term:close', fn)
  },
  shell: {
    list: (): Promise<{ id: string; name: string; path: string }[]> => inv('local:shells'),
    open: (shellId: string | undefined, cols: number, rows: number): Promise<{ id: string; name: string }> =>
      inv('local:open', shellId, cols, rows)
  },
  ftp: {
    connect: (profileId: string): Promise<string> => inv('ftp:connect', profileId),
    close: (id: string) => inv('fs:close', id)
  },
  remote: {
    list: (id: string, p: string) => inv('remote:list', id, p),
    mkdir: (id: string, p: string) => inv('remote:mkdir', id, p),
    rename: (id: string, a: string, b: string) => inv('remote:rename', id, a, b),
    remove: (id: string, p: string, d: boolean) => inv('remote:remove', id, p, d)
  },
  local: {
    list: (p: string) => inv('local:list', p),
    mkdir: (p: string) => inv('local:mkdir', p),
    rename: (a: string, b: string) => inv('local:rename', a, b),
    remove: (p: string) => inv('local:remove', p)
  },
  transfer: {
    upload: (id: string, tid: string, l: string, r: string, mode: string) => inv('transfer:upload', id, tid, l, r, mode),
    download: (id: string, tid: string, r: string, l: string, d: boolean, mode: string) =>
      inv('transfer:download', id, tid, r, l, d, mode),
    onProgress: (fn: (tid: string, name: string, done: number, total: number) => void) =>
      on('transfer:progress', fn)
  },
  vnc: {
    open: (profileId: string): Promise<{ id: string; url: string; password: string }> => inv('vnc:open', profileId),
    close: (id: string) => inv('vnc:close', id)
  },
  rdp: {
    open: (profileId: string, w: number, h: number): Promise<string> => inv('rdp:open', profileId, w, h),
    startGuacd: (): Promise<string> => inv('rdp:startGuacd')
  },
  serial: { list: (): Promise<{ path: string; label: string }[]> => inv('serial:list') },
  sshConfig: { import: (): Promise<{ added: number; skipped: number }> => inv('sshconfig:import') },
  snippets: {
    get: (): Promise<{ id: string; name: string; cmd: string }[]> => inv('snippets:get'),
    save: (l: { id: string; name: string; cmd: string }[]) => inv('snippets:save', l)
  },
  data: {
    export: (withSecrets: boolean): Promise<string | null> => inv('data:export', withSecrets),
    import: (): Promise<{ added: number; updated: number } | null> => inv('data:import')
  },
  log: {
    start: (id: string, name: string): Promise<string | null> => inv('log:start', id, name),
    stop: (id: string) => inv('log:stop', id),
    reveal: (f: string) => inv('log:reveal', f)
  },
  deps: () => inv('deps:check') as Promise<{ brew: boolean; mosh: boolean; xquartz: boolean }>,
  version: () => ipcRenderer.invoke('app:version') as Promise<string>,
  openUrl: (url: string) => ipcRenderer.invoke('open:url', url),
  // idioma do sistema: pt, en ou es (outros viram en)
  lang: ipcRenderer.sendSync('app:locale') as 'pt' | 'en' | 'es',
  // ações vindas do menu nativo (configurações, atualizações, novo terminal local)
  onMenu: (fn: (action: 'settings' | 'updates' | 'new-local') => void) => on('menu:action', fn),
  update: {
    get: (): Promise<UpdateState> => inv('update:get'),
    check: (): Promise<UpdateState> => inv('update:check'),
    download: (): Promise<UpdateState> => inv('update:download'),
    restart: (): Promise<boolean> => inv('update:restart'),
    onState: (fn: (s: UpdateState) => void) => on('update:state', fn)
  },
  platform: process.platform
}

contextBridge.exposeInMainWorld('api', api)
export type Api = typeof api
