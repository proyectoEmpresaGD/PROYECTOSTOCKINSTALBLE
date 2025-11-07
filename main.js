// electron-main.js
import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
        },
    });

    win.loadFile(path.join(__dirname, 'dist', 'index.html')); // frontend
}

app.whenReady().then(() => {
    // ✅ Levanta el backend al mismo tiempo
    const backend = exec('node server/index.js');
    backend.stdout.on('data', data => console.log(`[BACKEND]: ${data}`));
    backend.stderr.on('data', data => console.error(`[BACKEND ERROR]: ${data}`));

    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
