const { app, BrowserWindow } = require('electron')
const path = require('path')

function criarJanela() {
  const janela = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  const arquivo = path.join(__dirname, 'dist', 'index.html')
  janela.loadFile(arquivo)

  janela.webContents.on('did-fail-load', () => {
    janela.webContents.openDevTools()
  })
}

app.whenReady().then(criarJanela)

app.on('window-all-closed', () => {
  app.quit()
})
