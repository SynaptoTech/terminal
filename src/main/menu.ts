import { app, BrowserWindow, Menu, MenuItemConstructorOptions, shell } from 'electron'
import { langFromLocale, translate, Key } from '../shared/i18n'

// Menu nativo no idioma do sistema (pt, en ou es; outros usam inglês).
// Ações que dependem da janela são enviadas para a interface pelo canal 'menu:action'.

type Action = 'settings' | 'updates' | 'new-local'

function send(action: Action): void {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  win?.webContents.send('menu:action', action)
}

export function buildMenu(): void {
  const lang = langFromLocale(app.getLocale())
  const T = (key: Key): string => translate(lang, key)
  const isMac = process.platform === 'darwin'
  const repo = 'https://github.com/SynaptoTech/terminal'

  const appMenu: MenuItemConstructorOptions[] = isMac
    ? [{
        label: 'Synapto Terminal',
        submenu: [
          { label: T('menu.about'), click: () => send('settings') },
          { label: T('menu.checkUpdates'), click: () => send('updates') },
          { type: 'separator' },
          { label: T('menu.settings'), click: () => send('settings') },
          { type: 'separator' },
          { role: 'services', label: T('menu.services') },
          { type: 'separator' },
          { role: 'hide', label: T('menu.hide') },
          { role: 'hideOthers', label: T('menu.hideOthers') },
          { role: 'unhide', label: T('menu.showAll') },
          { type: 'separator' },
          { role: 'quit', label: T('menu.quit') }
        ]
      }]
    : []

  const template: MenuItemConstructorOptions[] = [
    ...appMenu,
    {
      label: T('menu.file'),
      submenu: [
        // sem atalho aqui: ⌘T já é tratado pela interface, e um atalho de menu dispararia duas vezes
        { label: T('menu.newLocal'), click: () => send('new-local') },
        { type: 'separator' },
        { role: 'close', label: T('menu.closeWindow'), accelerator: 'Shift+CmdOrCtrl+W' }
      ]
    },
    {
      label: T('menu.edit'),
      submenu: [
        { role: 'undo', label: T('menu.undo') },
        { role: 'redo', label: T('menu.redo') },
        { type: 'separator' },
        { role: 'cut', label: T('menu.cut') },
        { role: 'copy', label: T('menu.copy') },
        { role: 'paste', label: T('menu.paste') },
        { role: 'selectAll', label: T('menu.selectAll') }
      ]
    },
    {
      label: T('menu.view'),
      submenu: [{ role: 'togglefullscreen', label: T('menu.fullscreen') }]
    },
    {
      label: T('menu.window'),
      submenu: [{ role: 'minimize', label: T('menu.minimize') }]
    },
    {
      label: T('menu.help'),
      submenu: [
        { label: T('menu.github'), click: () => void shell.openExternal(repo) },
        { label: T('menu.news'), click: () => void shell.openExternal(`${repo}/releases`) },
        { label: T('menu.report'), click: () => void shell.openExternal(`${repo}/issues`) }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
