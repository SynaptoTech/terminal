# Contribuindo com o Synapto Terminal

Obrigado pelo interesse! 🎉

## Ambiente

```sh
npm install
npm run dev        # abre o app com recarga automática
npm run typecheck  # checagem de tipos
npm run dist       # gera o instalador do seu sistema em dist/
```

> Se o Electron não baixar no `npm install`, rode `node node_modules/electron/install.js`.

## Gerar instaladores

Veja [Compilar a partir do código](README.md#-compilar-a-partir-do-código) para macOS, Windows e Linux.

## Testes ponta a ponta

`npm run test:e2e` conecta em servidores reais de SSH, FTP, Telnet, VNC e RDP. Suba-os com Docker:

```sh
docker run -d --name st-ssh -p 127.0.0.1:2222:2222 -e PASSWORD_ACCESS=true -e USER_NAME=test -e USER_PASSWORD=test123 lscr.io/linuxserver/openssh-server
docker run -d --name st-ftp -p 127.0.0.1:2121:21 -p 127.0.0.1:21000-21010:21000-21010 -e USERS="test|test123" -e ADDRESS=127.0.0.1 -e MIN_PORT=21000 -e MAX_PORT=21010 delfer/alpine-ftp-server
docker run -d --name st-telnet -p 127.0.0.1:2323:23 alpine sh -c "apk add --no-cache busybox-extras && telnetd -F -l /bin/sh"
docker run -d --name st-vnc -p 127.0.0.1:5901:5901 -e VNC_PW=test123 consol/debian-xfce-vnc
docker run -d --name st-rdp -p 127.0.0.1:3390:3389 scottyhardy/docker-remote-desktop
docker run -d --name synapto-guacd -p 127.0.0.1:4822:4822 guacamole/guacd
```

## Pull requests

1. Crie uma branch a partir da `main`.
2. Mantenha o `npm run typecheck` passando.
3. Descreva o que mudou e, se for visual, anexe uma captura de tela.

## Publicar uma versão (mantenedores)

```sh
npm version patch   # ou minor / major
git push --follow-tags
```

O GitHub Actions verifica a compilação nos 3 sistemas e publica a Release com o código-fonte.
