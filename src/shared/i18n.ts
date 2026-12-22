// Idioma do Synapto Terminal: português, inglês ou espanhol, conforme o idioma do sistema.
// Qualquer outro idioma usa inglês. Usado pelo processo principal (menu) e pela interface.

export type Lang = 'pt' | 'en' | 'es'

export function langFromLocale(locale: string): Lang {
  const code = locale.split(/[-_.]/)[0].toLowerCase()
  if (code === 'pt') return 'pt'
  if (code === 'es') return 'es'
  return 'en'
}

const IDX: Record<Lang, number> = { pt: 0, en: 1, es: 2 }

// [português, inglês, espanhol]
const D = {
  // menu
  'menu.about': ['Sobre o Synapto Terminal', 'About Synapto Terminal', 'Acerca de Synapto Terminal'],
  'menu.checkUpdates': ['Verificar atualizações…', 'Check for Updates…', 'Buscar actualizaciones…'],
  'menu.settings': ['Configurações…', 'Settings…', 'Configuración…'],
  'menu.services': ['Serviços', 'Services', 'Servicios'],
  'menu.hide': ['Ocultar Synapto Terminal', 'Hide Synapto Terminal', 'Ocultar Synapto Terminal'],
  'menu.hideOthers': ['Ocultar outros', 'Hide Others', 'Ocultar otros'],
  'menu.showAll': ['Mostrar tudo', 'Show All', 'Mostrar todo'],
  'menu.quit': ['Sair do Synapto Terminal', 'Quit Synapto Terminal', 'Salir de Synapto Terminal'],
  'menu.file': ['Arquivo', 'File', 'Archivo'],
  'menu.newLocal': ['Novo terminal local', 'New Local Terminal', 'Nueva terminal local'],
  'menu.closeWindow': ['Fechar janela', 'Close Window', 'Cerrar ventana'],
  'menu.edit': ['Editar', 'Edit', 'Editar'],
  'menu.undo': ['Desfazer', 'Undo', 'Deshacer'],
  'menu.redo': ['Refazer', 'Redo', 'Rehacer'],
  'menu.cut': ['Recortar', 'Cut', 'Cortar'],
  'menu.copy': ['Copiar', 'Copy', 'Copiar'],
  'menu.paste': ['Colar', 'Paste', 'Pegar'],
  'menu.selectAll': ['Selecionar tudo', 'Select All', 'Seleccionar todo'],
  'menu.view': ['Exibir', 'View', 'Ver'],
  'menu.fullscreen': ['Tela cheia', 'Toggle Full Screen', 'Pantalla completa'],
  'menu.window': ['Janela', 'Window', 'Ventana'],
  'menu.minimize': ['Minimizar', 'Minimize', 'Minimizar'],
  'menu.help': ['Ajuda', 'Help', 'Ayuda'],
  'menu.github': ['Repositório no GitHub', 'GitHub Repository', 'Repositorio en GitHub'],
  'menu.news': ['Novidades', "What's New", 'Novedades'],
  'menu.report': ['Reportar problema', 'Report a Problem', 'Reportar un problema'],

  // configurações: seções
  'settings.title': ['Configurações', 'Settings', 'Configuración'],
  'sec.appearance': ['Aparência', 'Appearance', 'Apariencia'],
  'sec.terminal': ['Terminal', 'Terminal', 'Terminal'],
  'sec.connections': ['Conexões SSH', 'SSH Connections', 'Conexiones SSH'],
  'sec.files': ['Arquivos', 'Files', 'Archivos'],
  'sec.remote': ['Desktop remoto', 'Remote Desktop', 'Escritorio remoto'],
  'sec.hosts': ['Hosts conhecidos', 'Known Hosts', 'Hosts conocidos'],

  // aparência
  'ap.fontTitle': ['Fonte do terminal', 'Terminal Font', 'Fuente del terminal'],
  'ap.font': ['Fonte', 'Font', 'Fuente'],
  'ap.fontHint': ['Só aparecem as fontes monoespaçadas instaladas', 'Only installed monospaced fonts are listed', 'Solo aparecen las fuentes monoespaciadas instaladas'],
  'ap.other': ['Outra…', 'Other…', 'Otra…'],
  'ap.customFont': ['Nome da fonte', 'Font name', 'Nombre de la fuente'],
  'ap.customFontHint': ['Exatamente como aparece no Catálogo de Fontes', 'Exactly as it appears in Font Book', 'Exactamente como aparece en Libro de fuentes'],
  'ap.size': ['Tamanho', 'Size', 'Tamaño'],
  'ap.weight': ['Peso', 'Weight', 'Grosor'],
  'weight.light': ['Leve', 'Light', 'Ligera'],
  'weight.normal': ['Normal', 'Normal', 'Normal'],
  'weight.medium': ['Médio', 'Medium', 'Media'],
  'weight.bold': ['Negrito', 'Bold', 'Negrita'],
  'ap.lineHeight': ['Altura da linha', 'Line height', 'Altura de línea'],
  'ap.letterSpacing': ['Espaço entre letras', 'Letter spacing', 'Espacio entre letras'],
  'ap.colorsCursor': ['Cores e cursor', 'Colors and Cursor', 'Colores y cursor'],
  'ap.cursorStyle': ['Estilo do cursor', 'Cursor style', 'Estilo del cursor'],
  'cursor.block': ['Bloco █', 'Block █', 'Bloque █'],
  'cursor.bar': ['Barra │', 'Bar │', 'Barra │'],
  'cursor.underline': ['Sublinhado _', 'Underline _', 'Subrayado _'],
  'ap.cursorBlink': ['Cursor piscando', 'Blinking cursor', 'Cursor parpadeante'],
  'ap.preview': ['Prévia', 'Preview', 'Vista previa'],
  'ap.interface': ['Interface', 'Interface', 'Interfaz'],
  'ap.uiSize': ['Tamanho da interface', 'Interface size', 'Tamaño de la interfaz'],
  'ap.uiSizeHint': ['Zoom de toda a janela (barra lateral, abas, menus)', 'Zoom for the whole window (sidebar, tabs, menus)', 'Zoom de toda la ventana (barra lateral, pestañas, menús)'],

  // terminal
  'tm.localShell': ['Terminal local', 'Local Terminal', 'Terminal local'],
  'tm.defaultShell': ['Shell padrão', 'Default shell', 'Shell predeterminado'],
  'tm.defaultShellHint': ['Usado no botão de terminal local e no atalho ⌘T', 'Used by the local terminal button and the ⌘T shortcut', 'Usado por el botón de terminal local y el atajo ⌘T'],
  'tm.systemDefault': ['Padrão do sistema', 'System default', 'Predeterminado del sistema'],
  'tm.behavior': ['Comportamento', 'Behavior', 'Comportamiento'],
  'tm.scrollback': ['Linhas de histórico', 'Scrollback lines', 'Líneas de historial'],
  'tm.scrollbackHint': ['Quantas linhas ficam guardadas para rolar para cima', 'How many lines are kept to scroll back', 'Cuántas líneas se guardan para desplazarse hacia arriba'],
  'tm.copySelect': ['Copiar ao selecionar', 'Copy on select', 'Copiar al seleccionar'],
  'tm.rightPaste': ['Clique direito cola', 'Right-click pastes', 'Clic derecho pega'],
  'tm.rightPasteHint': ['Com texto selecionado, o clique direito copia', 'With text selected, right-click copies', 'Con texto seleccionado, el clic derecho copia'],
  'tm.bell': ['Som de alerta (bell)', 'Alert sound (bell)', 'Sonido de alerta (bell)'],
  'tm.confirmClose': ['Confirmar ao fechar aba conectada', 'Confirm closing a connected tab', 'Confirmar al cerrar una pestaña conectada'],
  'tm.notifyDone': ['Avisar quando um comando demorado terminar', 'Notify when a long command finishes', 'Avisar cuando termine un comando largo'],
  'tm.notifyDoneHint': ['Notificação do sistema quando o app está em segundo plano e o terminal para de trabalhar', 'System notification when the app is in the background and the terminal goes idle', 'Notificación del sistema cuando la app está en segundo plano y la terminal deja de trabajar'],
  'tm.shortcuts': ['Atalhos', 'Shortcuts', 'Atajos'],
  'kb.newLocal': ['Novo terminal local', 'New local terminal', 'Nueva terminal local'],
  'kb.sidebar': ['Fixar/desafixar barra lateral', 'Pin/unpin sidebar', 'Fijar/desfijar barra lateral'],
  'kb.font': ['Aumentar, diminuir, restaurar fonte', 'Increase, decrease, reset font', 'Aumentar, disminuir, restablecer fuente'],
  'kb.close': ['Fechar aba', 'Close tab', 'Cerrar pestaña'],
  'kb.goTab': ['Ir para aba', 'Go to tab', 'Ir a pestaña'],
  'kb.nextTab': ['Próxima aba', 'Next tab', 'Pestaña siguiente'],
  'kb.palette': ['Paleta de comandos', 'Command palette', 'Paleta de comandos'],
  'kb.find': ['Buscar no terminal', 'Find in terminal', 'Buscar en la terminal'],
  'kb.splitRight': ['Dividir ao lado', 'Split right', 'Dividir a la derecha'],
  'kb.splitDown': ['Dividir abaixo', 'Split down', 'Dividir abajo'],
  'kb.switchPane': ['Trocar de painel', 'Switch pane', 'Cambiar de panel'],
  'kb.broadcast': ['Digitar em todos os terminais', 'Type in all terminals', 'Escribir en todas las terminales'],
  'kb.snippets': ['Comandos salvos', 'Saved commands', 'Comandos guardados'],

  // conexões
  'cx.keepalive': ['Keepalive (segundos)', 'Keepalive (seconds)', 'Keepalive (segundos)'],
  'cx.keepaliveHint': ['Envia um sinal periódico para a conexão não cair por inatividade. 0 desliga.', "Sends a periodic signal so the connection doesn't drop from inactivity. 0 turns it off.", 'Envía una señal periódica para que la conexión no se corte por inactividad. 0 lo desactiva.'],
  'cx.keepaliveMax': ['Keepalives sem resposta até desconectar', 'Missed keepalives before disconnecting', 'Keepalives sin respuesta antes de desconectar'],
  'cx.timeout': ['Tempo limite para conectar (segundos)', 'Connection timeout (seconds)', 'Tiempo límite para conectar (segundos)'],
  'cx.term': ['Tipo de terminal (TERM)', 'Terminal type (TERM)', 'Tipo de terminal (TERM)'],
  'cx.autoReconnect': ['Reconectar sozinho quando a conexão cair', 'Reconnect automatically when the connection drops', 'Reconectar automáticamente cuando se cae la conexión'],
  'cx.autoReconnectHint': ['Desligado, o terminal mostra “Enter para reconectar”', 'When off, the terminal shows “Press Enter to reconnect”', 'Si está desactivado, la terminal muestra “Pulsa Intro para reconectar”'],
  'cx.appliesNext': ['Vale para as próximas conexões; as abas abertas mantêm a configuração atual.', 'Applies to new connections; open tabs keep their current settings.', 'Aplica a las próximas conexiones; las pestañas abiertas mantienen la configuración actual.'],
  'cx.importExport': ['Importar e exportar', 'Import and export', 'Importar y exportar'],
  'cx.importSsh': ['Importar do ~/.ssh/config', 'Import from ~/.ssh/config', 'Importar desde ~/.ssh/config'],
  'cx.importSshHint': ['Cria uma conexão para cada Host (com usuário, porta, chave e ProxyJump)', 'Creates a connection for each Host (with user, port, key and ProxyJump)', 'Crea una conexión para cada Host (con usuario, puerto, clave y ProxyJump)'],
  'cx.imported': ['{added} conexões importadas{extra}. Reabra a lista para ver.', '{added} connections imported{extra}. Reopen the list to see them.', '{added} conexiones importadas{extra}. Reabre la lista para verlas.'],
  'cx.skipped': [', {n} já existiam', ', {n} already existed', ', {n} ya existían'],
  'cx.exportConn': ['Exportar conexões', 'Export connections', 'Exportar conexiones'],
  'cx.exportConnHint': ['Arquivo .json com conexões, grupos e comandos salvos, sem senhas', '.json file with connections, groups and saved commands, without passwords', 'Archivo .json con conexiones, grupos y comandos guardados, sin contraseñas'],
  'cx.exported': ['Exportado para {path}', 'Exported to {path}', 'Exportado a {path}'],
  'cx.exportPw': ['Exportar com senhas', 'Export with passwords', 'Exportar con contraseñas'],
  'cx.exportPwHint': ['Cuidado: as senhas ficam legíveis no arquivo', 'Careful: passwords are readable in the file', 'Cuidado: las contraseñas quedan legibles en el archivo'],
  'cx.exportPwConfirm': ['As senhas vão ficar legíveis no arquivo. Continuar?', 'Passwords will be readable in the file. Continue?', 'Las contraseñas quedarán legibles en el archivo. ¿Continuar?'],
  'cx.importFile': ['Importar arquivo de conexões', 'Import connections file', 'Importar archivo de conexiones'],
  'cx.importFileHint': ['Arquivo exportado por este app', 'File exported by this app', 'Archivo exportado por esta app'],
  'cx.importedResult': ['{added} novas, {updated} atualizadas.', '{added} new, {updated} updated.', '{added} nuevas, {updated} actualizadas.'],

  // arquivos
  'fl.title': ['Painéis de arquivos', 'File panels', 'Paneles de archivos'],
  'fl.hidden': ['Mostrar arquivos ocultos', 'Show hidden files', 'Mostrar archivos ocultos'],
  'fl.hiddenHint': ['Arquivos que começam com ponto', 'Files that start with a dot', 'Archivos que empiezan por punto'],
  'fl.confirmDelete': ['Confirmar antes de excluir', 'Confirm before deleting', 'Confirmar antes de eliminar'],

  // desktop remoto
  'rd.hint': ['O RDP usa o guacd (Apache Guacamole). Por padrão roda no Docker local; informe outro servidor se já tiver um.', 'RDP uses guacd (Apache Guacamole). By default it runs in local Docker; enter another server if you already have one.', 'RDP usa guacd (Apache Guacamole). Por defecto se ejecuta en Docker local; indica otro servidor si ya tienes uno.'],
  'rd.host': ['Host do guacd', 'guacd host', 'Host de guacd'],
  'rd.port': ['Porta', 'Port', 'Puerto'],
  'rd.docker': ['Docker', 'Docker', 'Docker'],
  'rd.start': ['Iniciar guacd', 'Start guacd', 'Iniciar guacd'],
  'rd.starting': ['Iniciando…', 'Starting…', 'Iniciando…'],
  'rd.running': ['guacd rodando.', 'guacd is running.', 'guacd en ejecución.'],

  // hosts
  'ho.hint': ['Impressões digitais gravadas na primeira conexão. Se um servidor foi reinstalado e o app bloquear a conexão, remova-o daqui.', 'Fingerprints saved on the first connection. If a server was reinstalled and the app blocks the connection, remove it here.', 'Huellas guardadas en la primera conexión. Si un servidor se reinstaló y la app bloquea la conexión, quítalo aquí.'],
  'ho.none': ['Nenhum host gravado ainda.', 'No hosts saved yet.', 'Ningún host guardado todavía.'],
  'ho.remove': ['Remover', 'Remove', 'Quitar'],

  // comuns
  'btn.import': ['Importar', 'Import', 'Importar'],
  'btn.export': ['Exportar', 'Export', 'Exportar'],
  'btn.importFile': ['Importar arquivo', 'Import file', 'Importar archivo'],
  'btn.exportPw': ['Exportar com senhas', 'Export with passwords', 'Exportar con contraseñas'],
  'btn.check': ['Verificar agora', 'Check now', 'Verificar ahora'],

  // sobre e atualizações
  'about.title': ['Sobre', 'About', 'Acerca de'],
  'about.version': ['versão {v}', 'version {v}', 'versión {v}'],
  'about.desc': ['SSH, SFTP, Mosh, Telnet, Serial, FTP, VNC, RDP e terminal local num só lugar.', 'SSH, SFTP, Mosh, Telnet, Serial, FTP, VNC, RDP and local terminal in one place.', 'SSH, SFTP, Mosh, Telnet, Serial, FTP, VNC, RDP y terminal local en un solo lugar.'],
  'about.license': ['Código aberto, licença MIT · © Synapto', 'Open source, MIT license · © Synapto', 'Código abierto, licencia MIT · © Synapto'],
  'upd.title': ['Atualizações', 'Updates', 'Actualizaciones'],
  'upd.idle': ['Verifique se há uma versão nova.', 'Check whether a new version is available.', 'Comprueba si hay una versión nueva.'],
  'upd.checking': ['Procurando…', 'Checking…', 'Buscando…'],
  'upd.current': ['Você está usando a versão mais recente.', "You're on the latest version.", 'Estás usando la versión más reciente.'],
  'upd.available': ['Versão {v} disponível.', 'Version {v} available.', 'Versión {v} disponible.'],
  'upd.downloading': ['Baixando… {p}%', 'Downloading… {p}%', 'Descargando… {p}%'],
  'upd.ready': ['Versão {v} baixada. Reinicie para instalar.', 'Version {v} downloaded. Restart to install.', 'Versión {v} descargada. Reinicia para instalar.'],
  'upd.errNetwork': ['Não consegui verificar agora. Confira a internet e tente de novo.', "Couldn't check right now. Check your connection and try again.", 'No pude comprobarlo ahora. Revisa tu conexión e inténtalo de nuevo.'],
  'upd.errDownload': ['O download falhou. Tente de novo.', 'The download failed. Try again.', 'La descarga falló. Inténtalo de nuevo.'],
  'upd.errNotInstalled': ['A atualização automática só funciona no app instalado.', 'Automatic updates only work in the installed app.', 'Las actualizaciones automáticas solo funcionan en la app instalada.'],
  'upd.noAsset': ['Esta versão ainda não tem pacote para macOS. Baixe pela página de versões.', 'This version has no macOS package yet. Download it from the releases page.', 'Esta versión aún no tiene paquete para macOS. Descárgala desde la página de versiones.'],
  'upd.install': ['Baixar e instalar', 'Download and install', 'Descargar e instalar'],
  'upd.restart': ['Reiniciar para atualizar', 'Restart to update', 'Reiniciar para actualizar'],
  'upd.openPage': ['Abrir página da versão', 'Open release page', 'Abrir página de la versión'],
  'upd.auto': ['Verificar atualizações automaticamente', 'Check for updates automatically', 'Buscar actualizaciones automáticamente'],
  'upd.autoHint': ['Confere ao abrir o app e a cada 6 horas', 'Checks when the app opens and every 6 hours', 'Comprueba al abrir la app y cada 6 horas']
} as const

export type Key = keyof typeof D

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = D[key][IDX[lang]]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
  return s
}
