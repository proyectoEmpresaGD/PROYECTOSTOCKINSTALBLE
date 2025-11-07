// server/services/excelService.js
import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';

/**
 * Crea y devuelve un Workbook ExcelJS con el catálogo.
 * No hace side-effects (no escribe a disco ni responde HTTP).
 * @param {Array} productos
 */
export async function buildCatalogWorkbook(productos) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'App Stock';
    wb.created = new Date();

    const ws = wb.addWorksheet('Catálogo de Productos', {
        properties: { defaultRowHeight: 18 },
        views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }] // freeze header
    });

    const columns = [
        { header: 'Código', key: 'codprodu', width: 15 },
        { header: 'Nombre', key: 'nombre', width: 30 },
        { header: 'Marca', key: 'codmarca', width: 10 },
        { header: 'Ancho', key: 'ancho', width: 10 },
        { header: 'Composición', key: 'composicion', width: 20 },
        { header: 'Martindale', key: 'martindale', width: 15 },
        { header: 'Uso', key: 'uso', width: 15 },
        { header: 'Mantenimiento', key: 'mantenimiento', width: 15 },
        { header: 'Tipo', key: 'tipo', width: 15 },
        { header: 'Estilo', key: 'estilo', width: 15 },
        { header: 'Tonalidad', key: 'tonalidad', width: 15 },
        { header: 'Color', key: 'colorprincipal', width: 15 },
        { header: 'Colección', key: 'coleccion', width: 20 },
        { header: 'Imagen', key: 'imagen', width: 20 },
    ];
    ws.columns = columns;

    // estilo de cabecera + autofiltro
    ws.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length }
    };
    ws.getRow(1).font = { bold: true };

    // calcula índice de columna "Imagen" (0-based para posicionamiento de imágenes)
    const imgColIndex = columns.findIndex(c => c.key === 'imagen'); // 0..N-1

    for (const p of productos) {
        const { imagenexcel, ...data } = p;
        const row = ws.addRow(data);

        // inserción de imagen si el path existe
        if (imagenexcel && fs.existsSync(imagenexcel)) {
            try {
                const ext = (path.extname(imagenexcel).toLowerCase().replace('.', '') || 'jpeg');
                const buffer = fs.readFileSync(imagenexcel);
                const imageId = wb.addImage({
                    buffer,
                    extension: ext === 'png' ? 'png' : 'jpeg'
                });
                // Posicionar dentro de la celda de la columna imagen (coordenadas 0-based)
                const r = row.number - 1; // fila 2 => index 1
                ws.addImage(imageId, {
                    tl: { col: imgColIndex, row: r },
                    br: { col: imgColIndex + 1, row: r + 1 }
                });
                // opcional: aumentar altura de la fila para que se vea mejor
                row.height = 80;
            } catch (e) {
                // silencioso pero trazable
                console.warn(`No se pudo insertar imagen para ${p.codprodu}: ${e.message}`);
            }
        }
    }

    // bordes ligeros opcionales (rendimiento OK para cientos/miles)
    ws.eachRow((row, rowNumber) => {
        row.eachCell(cell => {
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' }
            };
            if (rowNumber === 1) {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEF' } };
            }
        });
    });

    return wb;
}
