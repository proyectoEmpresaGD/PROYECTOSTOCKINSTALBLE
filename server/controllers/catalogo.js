import { ProductModel } from '../models/Postgres/productos.js';
import { generarHTMLCatalogo } from '../services/html.js';
import { generarPDFdesdeHTML } from '../services/pdf.js';
import { getPortadas } from '../services/portadas.js';
import { otherFormatsByBrand } from '../services/formatos.js';
import fetch from 'node-fetch';
import { parseStringPromise } from 'xml2js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadJSON(relPath) {
    const abs = path.resolve(__dirname, relPath);
    console.log('Cargando JSON:', abs, '| existe:', fs.existsSync(abs));
    return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

const mantenimientoB64 = loadJSON('../../public/LogosBase64/brandLogosMantenimiento.json');
const usoB64 = loadJSON('../../public/LogosBase64/brandLogosUsos.json');
const imageB64Cache = new Map();
const direccionB64 = loadJSON('../../public/LogosBase64/direccionLogos.json');
const brandLogosB64 = loadJSON('../../public/LogosBase64/brandLogos.json');

async function toBase64Cached(url) {
    if (!url) return '';
    if (imageB64Cache.has(url)) return imageB64Cache.get(url);
    const b64 = await convertirImagenURLaBase64(url);
    imageB64Cache.set(url, b64);
    return b64;
}

async function convertirImagenURLaBase64(url) {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = response.headers.get('content-type');
    return `data:${contentType};base64,${buffer.toString('base64')}`;
}

function normalizarMapaBase64(obj, mimePorDefecto = 'image/png', upperKeys = false) {
    const out = {};
    for (const [k, v0] of Object.entries(obj || {})) {
        if (!v0) continue;
        const v = String(v0);
        const key = upperKeys ? String(k).trim().toUpperCase() : k;
        out[key] = v.startsWith('data:')
            ? v
            : `data:${mimePorDefecto};base64,${v}`;
    }
    return out;
}

async function extraerValores(valorCrudo) {
    if (!valorCrudo || typeof valorCrudo !== 'string') return [];

    if (valorCrudo.trim().startsWith('<')) {
        try {
            const resultado = await parseStringPromise(valorCrudo);
            return (
                resultado?.ArrayOfCmpAdiAdmValMultiples?.CmpAdiAdmValMultiples?.map(
                    (item) => item?.Valor?.[0]
                ) || []
            );
        } catch (e) {
            console.error('❌ Error parseando XML:', e);
            return [];
        }
    }

    return valorCrudo
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
}

function normalizarIconos(obj, mimePorDefecto = 'image/png') {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
        if (!v) continue;
        out[k] = v.startsWith('data:')
            ? v
            : `data:${mimePorDefecto};base64,${v}`;
    }
    return out;
}

// controlador
export async function listarTarifas(req, res) {
    try {
        const tarifas = await ProductModel.getTarifas();
        console.log('📤 /api/catalogo/tarifas ->', tarifas);
        res.json({ tarifas });
    } catch (e) {
        console.error('❌ listarTarifas', e);
        res.status(500).json({ error: 'No se pudieron obtener las tarifas' });
    }
}

export async function generarCatalogoPdf(req, res) {
    try {
        const codtarifa = (req.query.codtarifa || '').trim();
        const langQS = String(req.query.lang || '').toLowerCase();
        const lang = ['es', 'en'].includes(langQS) ? langQS : 'es';
        const currency = (req.query.currency || 'EUR').toUpperCase();

        console.log('➡️ /api/catalogo/pdf', { codtarifa, lang, currency });

        if (req.query.debug === '1') {
            const productos = await ProductModel.getByMarca({ codtarifa });
            const conPrecio = productos.filter(p => p.pvp != null).length;
            return res.json({ codtarifa, lang, currency, total: productos.length, conPrecio, ejemplo: productos.slice(0, 5) });
        }

        const productos = await ProductModel.getByMarca({ codtarifa });
        const formatos = otherFormatsByBrand;

        const { portadaURL, ultimaURL } = getPortadas({ codtarifa, lang });
        console.log('🖼️ Portadas resueltas:', { portadaURL, ultimaURL });

        const [portadaBase64, ultimaBase64] = await Promise.all([
            toBase64Cached(portadaURL),
            toBase64Cached(ultimaURL),
        ]);

        const iconos = {
            mantenimiento: normalizarIconos(mantenimientoB64, 'image/jpeg'),
            uso: normalizarIconos(usoB64, 'image/jpeg'),
            direccion: normalizarIconos(direccionB64, 'image/png'),
        };

        const productosProcesados = await Promise.all(
            productos.map(async (p, i) => {
                const mantenimiento = await extraerValores(p.mantenimiento);
                const uso = await extraerValores(p.uso);
                const direccion = await extraerValores(p.direcciontela);
                if (i === 0) console.log('📋 Producto ejemplo:', p.nombre, mantenimiento, uso, direccion);
                return {
                    ...p,
                    mantenimiento: mantenimiento.join(';'),
                    uso: uso.join(';'),
                    direcciontela: direccion[0] || '',
                };
            })
        );

        const logosMarcas = normalizarMapaBase64(brandLogosB64, 'image/png', true);

        const html = generarHTMLCatalogo({
            productos: productosProcesados,
            formatos,
            portadaBase64,
            ultimaBase64,
            iconos,
            logosMarcas,
            lang,
            currency,
            codTarifa: codtarifa
        });

        const pdfBuffer = await generarPDFdesdeHTML(html);

        // ✅ Nombre de archivo: Tarifa DD-MM-AAAA CODTARIFA.pdf
        const now = new Date();
        const fechaES = new Intl.DateTimeFormat('es-ES', {
            timeZone: 'Europe/Madrid',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(now).replace(/\//g, '-'); // Ej: 05-11-2025

        const codSeguro = (codtarifa || 'SIN-COD').replace(/[^A-Za-z0-9_-]+/g, '-');
        const filename = `Tarifa ${fechaES} ${codSeguro}.pdf`;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`
        );
        res.setHeader('Content-Length', pdfBuffer.length);
        res.end(pdfBuffer);

    } catch (error) {
        console.error('❌ Error generando PDF:', error);
        res.status(500).json({ error: 'Error generando el catálogo PDF' });
    }
}
