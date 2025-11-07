// server/models/Postgres/tools.js
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { pool } from '../../db/pool.js';

export class ToolsModel {
    /**
     * Descarga imágenes (codclaarchivo='buena'), guarda en disco y actualiza imagenexcel.
     * @param {{ dir?: string }} params
     * @returns {{ processed:number, downloaded:number, updated:number, outputDir:string }}
     */
    static async descargarImagenes({ dir } = {}) {
        const outputDir = dir || 'C:/imagenes';

        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const { rows } = await pool.query(`
      SELECT codprodu, ficadjunto
      FROM imagenesocproductos
      WHERE LOWER(codclaarchivo) = 'buena'
    `);

        let downloaded = 0;
        let updated = 0;

        for (const row of rows) {
            const codprodu = String(row.codprodu ?? '').trim();
            const ficadjunto = String(row.ficadjunto ?? '').trim();
            if (!codprodu || !ficadjunto) continue;

            // Normaliza y codifica URL
            const normalizedUrl = ficadjunto.startsWith('http') ? ficadjunto : `https://${ficadjunto}`;
            const encodedUrl = encodeURI(normalizedUrl);

            // Extensión por defecto (ajustable por content-type)
            let ext = ficadjunto.toLowerCase().includes('.png') ? 'png' : 'jpg';
            let filename = `${codprodu}.${ext}`;
            let filepath = path.join(outputDir, filename);

            // Si ya existe, solo actualiza BD y sigue
            if (fs.existsSync(filepath)) {
                await pool.query(
                    `UPDATE imagenesocproductos
           SET imagenexcel = $1
           WHERE codprodu = $2 AND LOWER(codclaarchivo) = 'buena'`,
                    [filepath, codprodu]
                );
                updated++;
                continue;
            }

            try {
                const resp = await axios.get(encodedUrl, {
                    responseType: 'arraybuffer',
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });

                // Ajusta extensión por content-type si procede
                const ct = String(resp.headers['content-type'] || '').toLowerCase();
                if (ct.includes('png')) ext = 'png';
                else if (ct.includes('webp')) ext = 'webp';
                else if (ct.includes('jpeg') || ct.includes('jpg')) ext = 'jpg';

                filename = `${codprodu}.${ext}`;
                filepath = path.join(outputDir, filename);

                fs.writeFileSync(filepath, resp.data);

                await pool.query(
                    `UPDATE imagenesocproductos
           SET imagenexcel = $1
           WHERE codprodu = $2 AND LOWER(codclaarchivo) = 'buena'`,
                    [filepath, codprodu]
                );

                downloaded++;
            } catch (err) {
                console.error(`Error al descargar ${codprodu}: ${err.message}`);
            }
        }

        return {
            processed: rows.length,
            downloaded,
            updated,
            outputDir
        };
    }
}
