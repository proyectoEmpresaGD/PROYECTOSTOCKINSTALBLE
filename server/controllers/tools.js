// server/controllers/tools.js
import { ToolsModel } from '../models/Postgres/tools.js';
import { validateDescargaImagenes } from '../schemas/tools.js';

export class ToolsController {
    // POST /api/tools/descargar-imagenes
    async descargarImagenes(req, res) {
        try {
            const validation = validateDescargaImagenes(req.body ?? {});
            if (!validation.success) {
                return res.status(400).json({ error: validation.error.errors });
            }

            const { dir } = validation.data;
            const result = await ToolsModel.descargarImagenes({ dir });
            return res.status(200).json(result);
        } catch (error) {
            console.error('ToolsController.descargarImagenes:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
