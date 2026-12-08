import { promises as fs } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import type { FileItem } from './remotefs'

export async function list(path: string): Promise<{ path: string; entries: FileItem[] }> {
  const dir = path || homedir()
  const names = await fs.readdir(dir, { withFileTypes: true })
  const entries: FileItem[] = []
  for (const d of names) {
    try {
      const st = await fs.stat(join(dir, d.name))
      entries.push({ name: d.name, isDir: st.isDirectory(), size: st.size, mtime: st.mtimeMs })
    } catch {
      /* link quebrado / sem permissão */
    }
  }
  return { path: dir, entries }
}
export const mkdir = (p: string): Promise<void> => fs.mkdir(p).then(() => undefined)
export const rename = (a: string, b: string): Promise<void> => fs.rename(a, b)
export const remove = (p: string): Promise<void> => fs.rm(p, { recursive: true })
