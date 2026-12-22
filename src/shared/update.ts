// Estado da verificação de atualização, compartilhado entre o processo principal e a interface.
export type UpdateError = 'network' | 'download' | 'notInstalled'

export type UpdateState =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'current' }
  | { state: 'available'; version: string; pageUrl: string; canInstall: boolean }
  | { state: 'downloading'; version: string; progress: number }
  | { state: 'ready'; version: string }
  | { state: 'failed'; error: UpdateError }
