// server/routes/tools.routes.js
import { Router } from 'express';
import { ToolsController } from '../controllers/tools.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

export const createToolsRouter = () => {
    const router = Router();
    const controller = new ToolsController();

    // POST /api/tools/descargar-imagenes
    router.post('/descargar-imagenes', authMiddleware, controller.descargarImagenes.bind(controller));

    return router;
};
