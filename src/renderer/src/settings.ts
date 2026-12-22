import type { ITheme } from '@xterm/xterm'

export interface Settings {
  fontFamily: string
  fontSize: number
  fontWeight: string
  lineHeight: number
  letterSpacing: number
  theme: string
  cursorStyle: 'block' | 'bar' | 'underline'
  cursorBlink: boolean
  uiZoom: number
  scrollback: number
  copyOnSelect: boolean
  rightClickPaste: boolean
  bell: boolean
  confirmClose: boolean
  keepaliveInterval: number
  keepaliveCountMax: number
  readyTimeout: number
  termType: string
  showHidden: boolean
  confirmDelete: boolean
  localShell: string
  guacdHost: string
  guacdPort: number
  notifyDone: boolean
  autoReconnect: boolean
  autoUpdate: boolean
}

export const MONO_FONTS = [
  'Menlo', 'SF Mono', 'Monaco', 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Cascadia Mono',
  'Hack', 'Source Code Pro', 'IBM Plex Mono', 'Roboto Mono', 'Ubuntu Mono', 'Inconsolata',
  'MesloLGS NF', 'Consolas', 'DejaVu Sans Mono', 'Courier New'
]

/** Detecta fonte instalada comparando a largura com a fonte genérica. */
export function fontInstalled(name: string): boolean {
  const c = document.createElement('canvas').getContext('2d')!
  const sample = 'mmmmmmmmmmlli10OO@@'
  return ['monospace', 'serif'].some((fb) => {
    c.font = `72px ${fb}`
    const base = c.measureText(sample).width
    c.font = `72px "${name}", ${fb}`
    return c.measureText(sample).width !== base
  })
}

export const fontStack = (f: string): string => `"${f}", Menlo, "Cascadia Mono", Consolas, monospace`

export const THEMES: Record<string, { label: string; t: ITheme }> = {
  'tokyo-night': { label: 'Tokyo Night', t: { background: '#1a1b26', foreground: '#c0caf5', cursor: '#c0caf5', selectionBackground: '#33467c', black: '#15161e', red: '#f7768e', green: '#9ece6a', yellow: '#e0af68', blue: '#7aa2f7', magenta: '#bb9af7', cyan: '#7dcfff', white: '#a9b1d6', brightBlack: '#414868', brightRed: '#f7768e', brightGreen: '#9ece6a', brightYellow: '#e0af68', brightBlue: '#7aa2f7', brightMagenta: '#bb9af7', brightCyan: '#7dcfff', brightWhite: '#c0caf5' } },
  dracula: { label: 'Dracula', t: { background: '#282a36', foreground: '#f8f8f2', cursor: '#f8f8f2', selectionBackground: '#44475a', black: '#21222c', red: '#ff5555', green: '#50fa7b', yellow: '#f1fa8c', blue: '#bd93f9', magenta: '#ff79c6', cyan: '#8be9fd', white: '#f8f8f2', brightBlack: '#6272a4', brightRed: '#ff6e6e', brightGreen: '#69ff94', brightYellow: '#ffffa5', brightBlue: '#d6acff', brightMagenta: '#ff92df', brightCyan: '#a4ffff', brightWhite: '#ffffff' } },
  'one-dark': { label: 'One Dark', t: { background: '#282c34', foreground: '#abb2bf', cursor: '#528bff', selectionBackground: '#3e4451', black: '#282c34', red: '#e06c75', green: '#98c379', yellow: '#e5c07b', blue: '#61afef', magenta: '#c678dd', cyan: '#56b6c2', white: '#abb2bf', brightBlack: '#5c6370', brightRed: '#e06c75', brightGreen: '#98c379', brightYellow: '#e5c07b', brightBlue: '#61afef', brightMagenta: '#c678dd', brightCyan: '#56b6c2', brightWhite: '#ffffff' } },
  nord: { label: 'Nord', t: { background: '#2e3440', foreground: '#d8dee9', cursor: '#d8dee9', selectionBackground: '#434c5e', black: '#3b4252', red: '#bf616a', green: '#a3be8c', yellow: '#ebcb8b', blue: '#81a1c1', magenta: '#b48ead', cyan: '#88c0d0', white: '#e5e9f0', brightBlack: '#4c566a', brightRed: '#bf616a', brightGreen: '#a3be8c', brightYellow: '#ebcb8b', brightBlue: '#81a1c1', brightMagenta: '#b48ead', brightCyan: '#8fbcbb', brightWhite: '#eceff4' } },
  'gruvbox-dark': { label: 'Gruvbox Dark', t: { background: '#282828', foreground: '#ebdbb2', cursor: '#ebdbb2', selectionBackground: '#504945', black: '#282828', red: '#cc241d', green: '#98971a', yellow: '#d79921', blue: '#458588', magenta: '#b16286', cyan: '#689d6a', white: '#a89984', brightBlack: '#928374', brightRed: '#fb4934', brightGreen: '#b8bb26', brightYellow: '#fabd2f', brightBlue: '#83a598', brightMagenta: '#d3869b', brightCyan: '#8ec07c', brightWhite: '#ebdbb2' } },
  'solarized-dark': { label: 'Solarized Dark', t: { background: '#002b36', foreground: '#839496', cursor: '#93a1a1', selectionBackground: '#073642', black: '#073642', red: '#dc322f', green: '#859900', yellow: '#b58900', blue: '#268bd2', magenta: '#d33682', cyan: '#2aa198', white: '#eee8d5', brightBlack: '#586e75', brightRed: '#cb4b16', brightGreen: '#586e75', brightYellow: '#657b83', brightBlue: '#839496', brightMagenta: '#6c71c4', brightCyan: '#93a1a1', brightWhite: '#fdf6e3' } },
  monokai: { label: 'Monokai', t: { background: '#272822', foreground: '#f8f8f2', cursor: '#f8f8f0', selectionBackground: '#49483e', black: '#272822', red: '#f92672', green: '#a6e22e', yellow: '#f4bf75', blue: '#66d9ef', magenta: '#ae81ff', cyan: '#a1efe4', white: '#f8f8f2', brightBlack: '#75715e', brightRed: '#f92672', brightGreen: '#a6e22e', brightYellow: '#f4bf75', brightBlue: '#66d9ef', brightMagenta: '#ae81ff', brightCyan: '#a1efe4', brightWhite: '#f9f8f5' } },
  'github-light': { label: 'GitHub Claro', t: { background: '#ffffff', foreground: '#24292f', cursor: '#0969da', selectionBackground: '#b6d7ff', black: '#24292f', red: '#cf222e', green: '#116329', yellow: '#4d2d00', blue: '#0969da', magenta: '#8250df', cyan: '#1b7c83', white: '#6e7781', brightBlack: '#57606a', brightRed: '#a40e26', brightGreen: '#1a7f37', brightYellow: '#633c01', brightBlue: '#218bff', brightMagenta: '#a475f9', brightCyan: '#3192aa', brightWhite: '#8c959f' } }
}
export const themeOf = (id: string): ITheme => (THEMES[id] ?? THEMES['tokyo-night']).t
