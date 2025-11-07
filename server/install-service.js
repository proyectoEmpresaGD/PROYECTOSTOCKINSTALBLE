// server/install-service.cjs (CommonJS)
const { Service } = require('node-windows');
const path = require('path');

const svc = new Service({
    name: 'ProyectoStockBackend',
    description: 'Servicio backend de ProyectoStock',
    script: path.join(__dirname, 'index.js'),
    wait: 2,
    grow: 0.5,
    maxRetries: 40,
    workingDirectory: __dirname,
    env: [
        { name: 'NODE_ENV', value: 'production' }
        // { name: 'PORT', value: '3001' } // si quieres fijarlo
    ]
});

svc.on('install', () => {
    console.log('✅ Servicio instalado correctamente.');
    svc.start();
});
svc.on('alreadyinstalled', () => {
    console.log('ℹ️ El servicio ya estaba instalado. Intentando iniciar…');
    try { svc.start(); } catch (e) { console.error('❌ No se pudo iniciar:', e); }
});
svc.on('error', (err) => {
    console.error('❌ Error al instalar el servicio:', err);
});

svc.install();
