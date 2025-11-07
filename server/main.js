const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let backend, frontend;

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
        },
    });

    // ⚠️ Asegúrate de que la URL sea la misma que `vite preview` (o `serve`) use
    setTimeout(() => {
        win.loadURL('http://localhost:4173'); // <-- cambia el puerto si es diferente
    }, 3000);
}

app.whenReady().then(() => {
    // 👉 Lanzar backend
    backend = spawn('node', ['index.js'], {
        shell: true,
        env: process.env,
        stdio: 'inherit',
    });

    // 👉 Lanzar frontend compilado
    frontend = spawn('npx', ['vite', 'preview', '--port', '4173'], {
        cwd: path.join(__dirname, '../frontend'), // Cambia esta ruta a donde esté tu frontend
        shell: true,
        env: process.env,
        stdio: 'inherit',
    });

    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (backend) backend.kill();
    if (frontend) frontend.kill();
    if (process.platform !== 'darwin') app.quit();
});
