export type Protocol = 'ssh' | 'telnet' | 'ftp' | 'ftps' | 'vnc' | 'rdp'

export const PROTOCOLS: { id: Protocol; label: string; port: number; icon: string }[] = [
  { id: 'ssh', label: 'SSH (terminal + SFTP/SCP)', port: 22, icon: '▸' },
  { id: 'telnet', label: 'Telnet', port: 23, icon: '⌨' },
  { id: 'ftp', label: 'FTP', port: 21, icon: '📂' },
  { id: 'ftps', label: 'FTPS (FTP sobre TLS)', port: 21, icon: '🔒' },
  { id: 'vnc', label: 'VNC (compartilhamento de tela)', port: 5900, icon: '🖥' },
  { id: 'rdp', label: 'RDP (Área de Trabalho Remota)', port: 3389, icon: '🪟' }
]
export const protoInfo = (p?: Protocol) => PROTOCOLS.find((x) => x.id === (p ?? 'ssh'))!

export interface Profile {
  id: string
  name: string
  protocol: Protocol
  host: string
  port: number
  username: string
  authType: 'password' | 'key' | 'agent'
  keyPath?: string
  group?: string
  domain?: string
  tunnelId?: string
  forwards?: string
  insecureTls?: boolean
  password?: string
  passphrase?: string
  hasPassword?: boolean
  hasPassphrase?: boolean
}
export interface FileItem {
  name: string
  isDir: boolean
  size: number
  mtime: number
}
export interface Tab {
  id: string
  kind: 'terminal' | 'files' | 'vnc' | 'rdp'
  title: string
  /** id da sessão (terminal/arquivos) no processo principal */
  sessionId: string
  profileId: string
  profileName: string
  protocol: Protocol | 'local'
}

export const cleanErr = (e: unknown): string =>
  String((e as Error)?.message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
