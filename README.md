<div align="center">

<img src="build/icon.png" width="120" alt="Synapto Terminal" />

# Synapto Terminal

**Todos os seus acessos remotos em um só app.**
Terminal SSH, transferência de arquivos e área de trabalho remota — lado a lado, com a mesma conexão.

[![Release](https://img.shields.io/github/v/release/SynaptoTech/terminal?label=vers%C3%A3o&color=5b4cf0)](https://github.com/SynaptoTech/terminal/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/SynaptoTech/terminal/release.yml?label=build)](https://github.com/SynaptoTech/terminal/actions)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22c55e)](LICENSE)
![macOS](https://img.shields.io/badge/macOS-000?logo=apple&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-0078D4?logo=windows&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-FCC624?logo=linux&logoColor=black)

**[⬇ Baixar](https://github.com/SynaptoTech/terminal/releases/latest)** · [Recursos](#-recursos) · [Instalação](#-instala%C3%A7%C3%A3o) · [Atalhos](#%EF%B8%8F-atalhos) · [Perguntas frequentes](#-perguntas-frequentes) · [Contribuir](#-contribuir)

<br />

<img src="docs/home.png" width="900" alt="Synapto Terminal" />

</div>

---

## Por quê?

Administrar servidores normalmente exige um app para SSH, outro para SFTP, outro para RDP e mais um para VNC. O **Synapto Terminal** junta tudo: você salva a conexão uma vez, organiza em grupos e abre terminal, arquivos ou tela remota em abas, na mesma janela.

| | |
|---|---|
| 🔐 **SSH completo** | Senha, chave privada (com passphrase) ou ssh-agent. Verificação de host key, keepalive e túneis. |
| 📂 **Arquivos em dois painéis** | Seu computador à esquerda, o servidor à direita. Arraste e solte, via **SFTP** ou **SCP**, na mesma sessão SSH. |
| 🖥 **Área de trabalho remota** | **RDP** (Windows) e **VNC** (macOS/Linux) dentro do app, com Ctrl+Alt+Del e área de transferência. |
| 🗂 **Organizado** | Grupos com arrastar e soltar, busca instantânea e conexão rápida pela tela inicial. |
| 🎨 **Do seu jeito** | 8 temas, qualquer fonte monoespaçada, tamanho, cursor, histórico e atalhos. |
| 🛡 **Seguro** | Senhas cifradas no cofre do sistema (Keychain, DPAPI, libsecret). Nada sai do seu computador. |

## ✨ Recursos

### Terminal SSH e Telnet

<img src="docs/terminal.png" width="900" alt="Terminal SSH" />

- Abas com terminal completo (xterm.js, 256 cores, links clicáveis, redimensionamento)
- Autenticação por **senha**, **chave privada** (ed25519, RSA, ECDSA — com passphrase) ou **ssh-agent**; detecta as chaves do `~/.ssh` automaticamente
- **Host key TOFU**: grava a impressão digital na primeira conexão e bloqueia se ela mudar (proteção contra MITM)
- **Túneis locais** (port forwarding): acesse o banco do servidor em `localhost:5432` no seu computador
- Keepalive, tempo limite e tipo de terminal configuráveis
- Telnet para equipamentos legados (switches, roteadores)

### Arquivos: SFTP, SCP, FTP e FTPS

<img src="docs/sftp.png" width="900" alt="Transferência de arquivos" />

- Painel **local** e **remoto** lado a lado, no estilo FileZilla
- **Arraste e solte** entre os painéis ou use as setas; pastas inteiras são copiadas recursivamente
- Escolha **SFTP** ou **SCP** na mesma conexão SSH — sem novo login
- **FTP** e **FTPS** (TLS) com a mesma interface
- Criar pasta, renomear, excluir, barra de progresso por arquivo

### Área de trabalho remota: RDP e VNC

<img src="docs/rdp.png" width="900" alt="RDP" />

- **RDP** para Windows, via Apache Guacamole — o app sobe o `guacd` no Docker com um clique
- **VNC** para macOS e Linux, via noVNC — direto ou **através de um túnel SSH**
- Ajuste à janela, modo só visualizar, Ctrl+Alt+Del e envio da área de transferência

<details>
<summary><b>Ver VNC</b></summary>
<br />
<img src="docs/vnc.png" width="900" alt="VNC" />
</details>

### Conexões e configurações

<p>
<img src="docs/connection.png" width="445" alt="Nova conexão" />
<img src="docs/settings.png" width="445" alt="Configurações" />
</p>

- Cole `usuario@host:porta` no campo Host e o app preenche tudo
- **Testar conexão** antes de salvar
- Temas: Tokyo Night, Dracula, One Dark, Nord, Gruvbox, Solarized, Monokai e GitHub Claro — com prévia ao vivo
- Fonte, peso, altura da linha, espaçamento, cursor, copiar ao selecionar, colar com clique direito, zoom da interface
- Gerenciamento de hosts conhecidos

## 📦 Instalação

Baixe a última versão em **[Releases](https://github.com/SynaptoTech/terminal/releases/latest)**:

| Sistema | Arquivo |
|---|---|
| macOS (Apple Silicon e Intel) | `.dmg` |
| Windows 10/11 | `.exe` (instalador) ou `.zip` (portátil) |
| Linux | `.AppImage` ou `.deb` |

> **macOS:** o app ainda não é assinado pela Apple. Na primeira vez, clique com o botão direito no app → **Abrir** → **Abrir**.
> Se aparecer "o app está danificado", rode: `xattr -cr "/Applications/Synapto Terminal.app"`

### RDP (opcional)

O RDP usa o [guacd](https://guacamole.apache.org/) do Apache Guacamole. Com o [Docker](https://www.docker.com/products/docker-desktop/) instalado, clique em **Iniciar guacd** na aba RDP ou em Configurações → Desktop remoto. Manualmente:

```sh
docker run -d --name synapto-guacd --restart unless-stopped -p 127.0.0.1:4822:4822 guacamole/guacd
```

Já tem um guacd em outro servidor? Informe o endereço em **Configurações → Desktop remoto**.

## ⌨️ Atalhos

| Atalho | Ação |
|---|---|
| <kbd>⌘</kbd> <kbd>,</kbd> | Configurações |
| <kbd>⌘</kbd> <kbd>+</kbd> / <kbd>⌘</kbd> <kbd>−</kbd> / <kbd>⌘</kbd> <kbd>0</kbd> | Aumentar / diminuir / restaurar fonte |
| <kbd>⌘</kbd> <kbd>W</kbd> | Fechar aba |
| <kbd>⌘</kbd> <kbd>1</kbd>…<kbd>9</kbd> | Ir para a aba |
| <kbd>⌃</kbd> <kbd>Tab</kbd> | Próxima aba |
| <kbd>Esc</kbd> / <kbd>⌘</kbd> <kbd>Enter</kbd> | Fechar / salvar formulário |

No Windows e Linux, use <kbd>Ctrl</kbd> <kbd>Shift</kbd> no lugar de <kbd>⌘</kbd>.

## ❓ Perguntas frequentes

<details>
<summary><b>Onde ficam minhas senhas?</b></summary>

Somente no seu computador, cifradas com o cofre do sistema operacional (Keychain no macOS, DPAPI no Windows, libsecret no Linux). Elas nunca são enviadas para a interface nem para qualquer servidor externo.
</details>

<details>
<summary><b>"A chave do servidor mudou" — o que fazer?</b></summary>

O app bloqueia a conexão quando a impressão digital do servidor muda, o que pode indicar um ataque. Se você sabe que o servidor foi reinstalado, remova-o em **Configurações → Hosts conhecidos** e conecte de novo.
</details>

<details>
<summary><b>Preciso de Docker?</b></summary>

Só para RDP. SSH, SFTP, SCP, FTP, Telnet e VNC funcionam sem nada extra.
</details>

<details>
<summary><b>Qual a diferença entre SFTP e SCP no painel de arquivos?</b></summary>

Os dois usam a mesma conexão SSH. O SFTP é o padrão e mais completo; o SCP é útil em servidores onde o subsistema SFTP está desativado.
</details>

## 🗺 Roadmap

- [ ] Terminal local (shell da própria máquina)
- [ ] Painéis divididos (split) no terminal
- [ ] Importar `~/.ssh/config` e perfis do Tabby / PuTTY
- [ ] Jump host (ProxyJump) e túneis remotos/dinâmicos (SOCKS)
- [ ] Porta serial
- [ ] Snippets de comandos
- [ ] Sincronização de conexões entre dispositivos
- [ ] Assinatura e notarização para macOS e Windows

Tem uma ideia? [Abra uma issue](https://github.com/SynaptoTech/terminal/issues/new).

## 🤝 Contribuir

Contribuições são bem-vindas! Veja o [guia de contribuição](CONTRIBUTING.md).

```sh
git clone git@github.com:SynaptoTech/terminal.git
cd terminal
npm install
npm run dev
```

**Stack:** Electron · React · TypeScript · Vite · [xterm.js](https://xtermjs.org/) · [ssh2](https://github.com/mscdex/ssh2) · [basic-ftp](https://github.com/patrickjuchli/basic-ftp) · [noVNC](https://novnc.com/) · [Apache Guacamole](https://guacamole.apache.org/)

```
src/
├── main/        processo principal: SSH, SCP, FTP, Telnet, pontes VNC/RDP, armazenamento
├── preload/     ponte segura entre interface e sistema
└── renderer/    interface React: terminal, arquivos, VNC, RDP, configurações
```

## 📄 Licença

[MIT](LICENSE) © Synapto
