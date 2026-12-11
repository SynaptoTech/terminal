// No macOS o app aparece como "Terminal" no Dock e em Aplicativos;
// no Windows e Linux mantém "Synapto Terminal". Dentro do app o nome é sempre Synapto Terminal.
const mac = process.platform === 'darwin'

module.exports = {
  appId: 'com.synapto.terminal',
  productName: mac ? 'Terminal' : 'Synapto Terminal',
  directories: { buildResources: 'assets', output: 'dist' },
  asarUnpack: ['node_modules/node-pty/**', 'node_modules/@serialport/**'],
  files: ['out/**', 'package.json'],
  mac: {
    icon: 'assets/icon.icns',
    target: ['dmg', 'zip'],
    category: 'public.app-category.developer-tools',
    artifactName: 'Synapto-Terminal-${version}-${arch}.${ext}'
  },
  win: { icon: 'assets/icon.png', target: ['nsis', 'zip'] },
  linux: {
    maintainer: 'Synapto <https://github.com/SynaptoTech/terminal>',
    executableName: 'synapto-terminal',
    icon: 'assets/icon.png',
    target: ['AppImage', 'deb'],
    category: 'Development'
  },
  publish: null
}
