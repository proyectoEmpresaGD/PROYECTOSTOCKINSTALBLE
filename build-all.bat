@echo off
echo ⛔ Cerrando backend.exe si está en ejecución...
taskkill /f /im backend.exe >nul 2>&1

echo 🧹 Borrando carpetas anteriores...
rmdir /s /q dist
rmdir /s /q release
rmdir /s /q server\build

echo 🛠 Iniciando build completo...
npm run build && cd server && pkg . && cd .. && electron-builder

pause
