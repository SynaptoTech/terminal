<p align="center"><img src="build/icon.png" width="128" alt="Synapto Terminal"></p>
<h1 align="center">Synapto Terminal</h1>
<p align="center">Cliente de acesso remoto tudo-em-um: <b>SSH · SFTP · SCP · FTP/FTPS · Telnet · VNC · RDP</b></p>

<p align="center"><img src="docs/home.png" width="800" alt="Tela inicial"></p>

## Recursos

- **SSH** com senha, chave privada (com passphrase) ou ssh-agent; verificação de host key (TOFU) e túneis locais (port forwarding)
- **Arquivos em dois painéis** (local ⇄ remoto) sobre a mesma conexão SSH, via **SFTP** ou **SCP**, com arrastar e soltar e progresso
- **FTP / FTPS** nos mesmos painéis
- **Telnet**
- **VNC** embutido (noVNC), direto ou por túnel SSH
- **RDP** embutido via Apache Guacamole (`guacd` em Docker — o app inicia com um clique)
- Grupos de conexões, busca, temas (Tokyo Night, Dracula, Nord…), fontes, atalhos
- Senhas cifradas com o cofre do sistema (Keychain / DPAPI / libsecret)

<p align="center">
  <img src="docs/connection.png" width="400" alt="Conexão">
  <img src="docs/settings.png" width="400" alt="Configurações">
</p>

## Download

Baixe a versão para macOS, Windows ou Linux em [Releases](../../releases).

> **macOS:** o app ainda não é assinado. Na primeira vez, clique com o botão direito no app → **Abrir**.

### RDP

O RDP usa o [guacd](https://guacamole.apache.org/). Com Docker instalado, o app oferece o botão **Iniciar guacd**, ou rode:

```sh
docker run -d --name synapto-guacd -p 127.0.0.1:4822:4822 guacamole/guacd
```

## Desenvolvimento

```sh
npm install
npm run dev          # app em modo desenvolvimento
npm run typecheck
npm run dist         # instalador para o sistema atual
npm run test:e2e     # testes ponta a ponta (precisa dos servidores de teste em Docker)
```

Stack: Electron · React · TypeScript · xterm.js · ssh2 · basic-ftp · noVNC · guacamole-common-js.

### Publicar uma versão

```sh
npm version patch    # ou minor / major
git push --follow-tags
```

O GitHub Actions compila para os 3 sistemas e cria a Release com os instaladores.

## Licença

[MIT](LICENSE)
