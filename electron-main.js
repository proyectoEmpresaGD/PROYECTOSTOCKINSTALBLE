import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { spawn } from 'child_process';

const require = createRequire(import.meta.url);
const fs = require('fs');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let backendProcess;

function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: { nodeIntegration: true, contextIsolation: false }
    });
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
    // win.webContents.openDevTools();
}

app.whenReady().then(() => {
    const isPackaged = app.isPackaged;

    if (!isPackaged) {
        // Dev: lanzar backend embebido
        const nodeExecutable = process.execPath;
        const backendPath = path.join(__dirname, 'server', 'index.js');

        if (fs.existsSync(backendPath)) {
            console.log('[🧩 Dev] Iniciando backend en:', backendPath);
            backendProcess = spawn(nodeExecutable, [backendPath], {
                cwd: path.dirname(backendPath),
                stdio: 'inherit',
                shell: false,
                detached: false
            });
            backendProcess.on('error', (err) => console.error('[❌ Backend dev]', err));
            backendProcess.on('exit', (c, s) => console.log(`[ℹ️ Backend dev exit] c=${c} s=${s}`));
        } else {
            console.warn('[⚠️ Dev] No se encontró server/index.js');
        }
    } else {
        console.log('[ℹ️ Prod] Backend gestionado por el servicio Windows (no se spawnea).');
    }

    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        if (backendProcess) backendProcess.kill(); // solo dev
        app.quit();
    }
});
