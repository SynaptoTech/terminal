// node-pty: garante permissão de execução do spawn-helper (macOS/Linux)
const fs = require('fs'), path = require('path')
const dir = path.join(__dirname, '..', 'node_modules', 'node-pty', 'prebuilds')
try {
  for (const d of fs.readdirSync(dir)) {
    const f = path.join(dir, d, 'spawn-helper')
    if (fs.existsSync(f)) fs.chmodSync(f, 0o755)
  }
} catch { /* sem prebuilds (ex.: Linux compila na instalação) */ }
