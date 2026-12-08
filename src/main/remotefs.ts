/** Interface comum de sistema de arquivos remoto (SFTP/SCP via SSH, FTP, FTPS). */
export interface FileItem {
  name: string
  isDir: boolean
  size: number
  mtime: number
}
export type Progress = (name: string, done: number, total: number) => void
export type Mode = 'sftp' | 'scp'

export interface RemoteFs {
  list(path: string): Promise<{ path: string; entries: FileItem[] }>
  mkdir(path: string): Promise<void>
  rename(from: string, to: string): Promise<void>
  remove(path: string, isDir: boolean): Promise<void>
  upload(local: string, remote: string, onP: Progress, mode?: Mode): Promise<void>
  download(remote: string, local: string, isDir: boolean, onP: Progress, mode?: Mode): Promise<void>
  close?(): void
}

const fss = new Map<string, RemoteFs>()
export const setFs = (id: string, f: RemoteFs): void => void fss.set(id, f)
export function getFs(id: string): RemoteFs {
  const f = fss.get(id)
  if (!f) throw new Error('Sessão encerrada')
  return f
}
export function dropFs(id: string): void {
  fss.get(id)?.close?.()
  fss.delete(id)
}
export function dropAll(): void {
  for (const id of [...fss.keys()]) dropFs(id)
}
