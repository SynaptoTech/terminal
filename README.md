<div align="center">

<img src="assets/icon.png" width="120" alt="Synapto Terminal" />

# Synapto Terminal

**Todos os seus acessos remotos em um só app.**
Terminal SSH, transferência de arquivos e área de trabalho remota — lado a lado, com a mesma conexão.

[![Release](https://img.shields.io/github/v/release/SynaptoTech/terminal?label=vers%C3%A3o&color=5b4cf0)](https://github.com/SynaptoTech/terminal/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/SynaptoTech/terminal/release.yml?branch=main&label=CI)](https://github.com/SynaptoTech/terminal/actions)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22c55e)](LICENSE)
![macOS](https://img.shields.io/badge/macOS-000?logo=apple&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-0078D4?logo=windows&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-FCC624?logo=linux&logoColor=black)

**[🛠 Compilar](#-compilar-a-partir-do-c%C3%B3digo)** · [Recursos](#-recursos) · [Instalação](#-instala%C3%A7%C3%A3o) · [Atalhos](#%EF%B8%8F-atalhos) · [Perguntas frequentes](#-perguntas-frequentes) · [Contribuir](#-contribuir)

<br />

<img src="docs/home.png" width="900" alt="Synapto Terminal" />

</div>

---

## Por quê?

Administrar servidores normalmente exige um app para SSH, outro para SFTP, outro para RDP e mais um para VNC. O **Synapto Terminal** junta tudo: você salva a conexão uma vez, organiza em grupos e abre terminal, arquivos ou tela remota em abas, na mesma janela.

| | |
|---|---|
| 💻 **Terminal local** | O shell do seu computador em uma aba: zsh/bash no macOS e Linux, PowerShell ou cmd no Windows. |
| 🔐 **SSH completo** | Senha, chave privada (com passphrase) ou ssh-agent. Verificação de host key, keepalive e túneis. |
| 📂 **Arquivos em dois painéis** | Seu computador à esquerda, o servidor à direita. Arraste e solte, via **SFTP** ou **SCP**, na mesma sessão SSH. |
| 🖥 **Área de trabalho remota** | **RDP** (Windows) e **VNC** (macOS/Linux) dentro do app, com Ctrl+Alt+Del e área de transferência. |
| 🗂 **Organizado** | Grupos com arrastar e soltar, busca instantânea e conexão rápida pela tela inicial. |
| 🎨 **Do seu jeito** | 8 temas, qualquer fonte monoespaçada, tamanho, cursor, histórico e atalhos. |
| 🛡 **Seguro** | Senhas cifradas no cofre do sistema (Keychain, DPAPI, libsecret). Nada sai do seu computador. |

## ✨ Recursos

### Terminal local, SSH e Telnet

<img src="docs/terminal.png" width="900" alt="Terminal SSH" />

- **Terminal local** (<kbd>⌘</kbd> <kbd>T</kbd>): shell padrão do sistema — zsh/bash no macOS e Linux, PowerShell, PowerShell 7, cmd, Git Bash ou WSL no Windows — com escolha do shell padrão nas Configurações
- Abas com terminal completo (xterm.js, 256 cores, links clicáveis, redimensionamento)
- Autenticação por **senha**, **chave privada** (ed25519, RSA, ECDSA — com passphrase) ou **ssh-agent**; detecta as chaves do `~/.ssh` automaticamente
- **Host key TOFU**: grava a impressão digital na primeira conexão e bloqueia se ela mudar (proteção contra MITM)
- **Túneis locais** (port forwarding): acesse o banco do servidor em `localhost:5432` no seu computador
- Keepalive, tempo limite e tipo de terminal configuráveis
- Telnet para equipamentos legados (switches, roteadores)
- **Dividir o terminal** em painéis, **paleta de comandos** (⌘K), **comandos salvos** e **digitar em todos os terminais**
- **Reconectar** com Enter (ou automático), **gravar sessão** em arquivo, aviso quando um comando demorado termina
- Abas renomeáveis, duplicáveis e arrastáveis
- **Jump host** (ProxyJump), **X11** (requer XQuartz no macOS), **Mosh** (requer `mosh` local e `mosh-server` no servidor) e **porta Serial**
- Importa o `~/.ssh/config`; exporta/importa conexões em JSON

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

O Synapto Terminal é distribuído como **código-fonte**: você gera o app para o seu sistema em poucos minutos — veja [Compilar a partir do código](#-compilar-a-partir-do-c%C3%B3digo) (macOS, Windows e Linux).

> **macOS:** como o app é compilado localmente e não é assinado pela Apple, se aparecer "o app está danificado", rode: `xattr -cr "/Applications/Synapto Terminal.app"`

### RDP (opcional)

O RDP usa o [guacd](https://guacamole.apache.org/) do Apache Guacamole. Com o [Docker](https://www.docker.com/products/docker-desktop/) instalado, clique em **Iniciar guacd** na aba RDP ou em Configurações → Desktop remoto. Manualmente:

```sh
docker run -d --name synapto-guacd --restart unless-stopped -p 127.0.0.1:4822:4822 guacamole/guacd
```

Já tem um guacd em outro servidor? Informe o endereço em **Configurações → Desktop remoto**.

## 🛠 Compilar a partir do código

Prefere gerar o instalador você mesmo? Cada sistema compila o próprio pacote.

**Requisitos (todos os sistemas):** [Node.js 22+](https://nodejs.org/) e [Git](https://git-scm.com/).

```sh
git clone https://github.com/SynaptoTech/terminal.git
cd terminal
npm install
```

> Se o `npm install` não baixar o Electron (npm 11 bloqueia scripts de instalação), rode `node node_modules/electron/install.js`.

<details open>
<summary><b>🍎 macOS</b></summary>

Requer as ferramentas de linha de comando do Xcode: `xcode-select --install`.

```sh
# Apple Silicon (M1/M2/M3/M4) e Intel
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist -- --mac dmg zip --arm64 --x64
```

Saída em `dist/`: `Synapto Terminal-<versão>-arm64.dmg` (Apple Silicon) e `Synapto Terminal-<versão>.dmg` (Intel).
Abra o `.dmg` e arraste o app para **Aplicativos**.

Para só testar sem gerar instalador: `npm run dist:dir` → `dist/mac-arm64/Synapto Terminal.app`.
</details>

<details>
<summary><b>🪟 Windows</b></summary>

Compile no próprio Windows 10/11 (PowerShell). Se o `npm install` reclamar de compilação nativa, instale as [Build Tools do Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) com "Desenvolvimento para desktop com C++" — é opcional, o app funciona sem.

```powershell
$env:CSC_IDENTITY_AUTO_DISCOVERY="false"
npm run dist -- --win nsis zip --x64
```

Saída em `dist\`: `Synapto Terminal Setup <versão>.exe` (instalador) e `Synapto Terminal-<versão>-win.zip` (portátil).
O Windows SmartScreen pode avisar por o app não ser assinado: clique em **Mais informações → Executar assim mesmo**.
</details>

<details>
<summary><b>🐧 Linux</b></summary>

Testado em Ubuntu/Debian. Para gerar o `.deb` é preciso `fakeroot` e `dpkg`; o terminal local (node-pty) é compilado na instalação e precisa de `build-essential` e `python3`:

```sh
sudo apt install -y fakeroot dpkg build-essential python3
npm run dist -- --linux AppImage deb --x64
```

Saída em `dist/`: `Synapto Terminal-<versão>.AppImage` e `synapto-terminal_<versão>_amd64.deb`.

```sh
chmod +x "dist/Synapto Terminal-"*.AppImage && "./dist/Synapto Terminal-"*.AppImage   # executar direto
sudo apt install ./dist/synapto-terminal_*_amd64.deb                                  # ou instalar
```
</details>

### Integração contínua

Todo push e pull request é verificado no GitHub Actions (checagem de tipos e compilação no macOS, Windows e Linux). As tags `v*` publicam uma Release com o código-fonte:

```sh
npm version patch      # ou minor / major
git push --follow-tags
```

## ⌨️ Atalhos

| Atalho | Ação |
|---|---|
| <kbd>⌘</kbd> <kbd>T</kbd> | Novo terminal local |
| <kbd>⌘</kbd> <kbd>,</kbd> | Configurações |
| <kbd>⌘</kbd> <kbd>B</kbd> | Fixar / desafixar a barra lateral (desafixada, aparece ao passar o mouse na borda esquerda) |
| <kbd>⌘</kbd> <kbd>F</kbd> | Buscar no terminal (Enter próximo, ⇧Enter anterior, Esc fecha) |
| <kbd>⌘</kbd> <kbd>+</kbd> / <kbd>⌘</kbd> <kbd>−</kbd> / <kbd>⌘</kbd> <kbd>0</kbd> | Aumentar / diminuir / restaurar fonte |
| <kbd>⌘</kbd> <kbd>K</kbd> | Paleta de comandos |
| <kbd>⌘</kbd> <kbd>D</kbd> / <kbd>⇧</kbd> <kbd>⌘</kbd> <kbd>D</kbd> | Dividir lado a lado / em cima e embaixo |
| <kbd>⌥</kbd> <kbd>⌘</kbd> <kbd>setas</kbd> | Mudar de painel |
| <kbd>⇧</kbd> <kbd>⌘</kbd> <kbd>I</kbd> | Digitar em todos os terminais |
| <kbd>⇧</kbd> <kbd>⌘</kbd> <kbd>S</kbd> | Gravar sessão em arquivo |
| <kbd>⌘</kbd> <kbd>W</kbd> | Fechar painel / aba |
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

- [ ] Painéis divididos (split) no terminal
- [ ] Importar `~/.ssh/config` e perfis do Tabby / PuTTY
- [ ] Jump host (ProxyJump) e túneis remotos/dinâmicos (SOCKS)
- [ ] Porta serial
- [ ] Snippets de comandos
- [ ] Sincronização de conexões entre dispositivos
- [ ] Instaladores prontos (assinados) para macOS, Windows e Linux

Tem uma ideia? [Abra uma issue](https://github.com/SynaptoTech/terminal/issues/new).

## 🤝 Contribuir

Contribuições são bem-vindas! Veja o [guia de contribuição](CONTRIBUTING.md).

```sh
git clone git@github.com:SynaptoTech/terminal.git
cd terminal
npm install
npm run dev
```

**Stack:** Electron · React · TypeScript · Vite · [xterm.js](https://xtermjs.org/) · [node-pty](https://github.com/microsoft/node-pty) · [ssh2](https://github.com/mscdex/ssh2) · [basic-ftp](https://github.com/patrickjuchli/basic-ftp) · [noVNC](https://novnc.com/) · [Apache Guacamole](https://guacamole.apache.org/)

```
src/
├── main/        processo principal: terminal local, SSH, SCP, FTP, Telnet, pontes VNC/RDP, armazenamento
├── preload/     ponte segura entre interface e sistema
└── renderer/    interface React: terminal, arquivos, VNC, RDP, configurações
```

## 📄 Licença

[MIT](LICENSE) © Synapto
