import { Router } from 'express';
import { generarCatalogoPdf } from '../controllers/catalogo.js';
import { listarTarifas } from '../controllers/catalogo.js';

export const CatalogoRoutes = () => {
    const router = Router();

    router.get('/pdf', generarCatalogoPdf);
    router.get('/tarifas', listarTarifas);

    return router;
};
