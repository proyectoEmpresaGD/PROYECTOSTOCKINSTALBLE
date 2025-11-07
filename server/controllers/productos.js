import { ProductModel } from '../models/Postgres/productos.js';
// Si vas a usar el service en otro momento, puedes dejarlo importado; ahora no lo usamos.
// import { buildCatalogWorkbook } from '../services/excelService.js';

import ExcelJS from 'exceljs';
import fs from 'fs';
// import path from 'path'; // no se usa por ahora

// Compatibilidad ESM/CJS con image-size
import imageSizePkg from 'image-size';
const imageSize = imageSizePkg.imageSize ?? imageSizePkg;

export class ProductController {

  async getAll(req, res) {
    try {
      const { CodFamil, CodSubFamil, limit = 10, page = 1 } = req.query;
      const limitParsed = parseInt(limit, 10) || 10;
      const pageParsed = parseInt(page, 10) || 1;
      const offset = (pageParsed - 1) * limitParsed;

      const products = await ProductModel.getAll({ CodFamil, CodSubFamil, limit: limitParsed, offset });
      const total = await ProductModel.getProductCount({ CodFamil, CodSubFamil });

      res.json({ products, total });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // === CORREGIDO ===
  async exportarExcel(req, res) {
    try {
      const productos = await ProductModel.getAllWithImages();
      if (!productos || productos.length === 0) {
        return res.status(404).json({ error: 'No hay productos para exportar' });
      }

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Catálogo de Productos', {
        views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }]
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
        { header: 'Imagen', key: 'imagen', width: 20 }
      ];
      worksheet.columns = columns;

      worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length }
      };
      worksheet.getRow(1).font = { bold: true };

      const imgColIndex = columns.findIndex(c => c.key === 'imagen'); // 0-based

      for (const producto of productos) {
        const { imagenexcel, ...data } = producto;

        // Asegura que solo pasamos a addRow los keys definidos en columns (evita columnas “raras”)
        const rowData = {};
        for (const c of columns) {
          if (c.key !== 'imagen') rowData[c.key] = data[c.key] ?? null;
        }
        const row = worksheet.addRow(rowData);

        if (imagenexcel && fs.existsSync(imagenexcel)) {
          try {
            const buffer = fs.readFileSync(imagenexcel);
            const meta = imageSize(buffer);
            const width = meta?.width;
            const height = meta?.height;
            const type = meta?.type;

            if (!width || !height) {
              console.warn(`⚠️ Dimensiones no detectadas para ${producto.codprodu} (${imagenexcel})`);
              continue;
            }

            const extension = (type === 'png') ? 'png' : 'jpeg'; // ExcelJS soporta png/jpeg
            const imageId = workbook.addImage({ buffer, extension });

            // row.number empieza en 1 (fila 1 es cabecera)
            const r0 = row.number - 1; // 0-based
            worksheet.addImage(imageId, {
              tl: { col: imgColIndex, row: r0 },
              ext: { width, height } // tamaño original en píxeles
            });

            // Dejamos la altura de la fila sin tocar para conservar tamaño original visual.
            // Si quieres evitar solapes, puedes activar:
            // row.height = Math.max(row.height || 15, height * 0.75); // aprox conversión px->pt

          } catch (e) {
            console.warn(`⚠️ No se pudo insertar imagen para ${producto.codprodu}: ${e.message}`);
          }
        } else {
          console.warn(`⚠️ Imagen no encontrada en disco para ${producto.codprodu}`);
        }
      }

      // === Enviar el XLSX por streaming (compatible con Vercel) ===
      const fileName = `catalogo_${new Date().toISOString().slice(0, 10)}.xlsx`;
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      await workbook.xlsx.write(res);
      res.end();

    } catch (error) {
      console.error('Error al generar Excel:', error);
      res.status(500).json({ error: 'Error al generar Excel' });
    }
  }

  // --- el resto de métodos ya estaban bien cerrados ---
  async getAllProductos(req, res) {
    try {
      const { codfamil, codsubfamil } = req.query;
      const productos = await ProductModel.getAllProductos(codfamil, codsubfamil);
      res.json(productos);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const product = await ProductModel.getById({ id });
      if (product) return res.json(product);
      res.status(404).json({ message: 'Product not found' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const newProduct = await ProductModel.create({ input: req.body });
      res.status(201).json(newProduct);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const updatedProduct = await ProductModel.update({ id, input: req.body });
      if (updatedProduct) return res.json(updatedProduct);
      res.status(404).json({ message: 'Product not found' });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      const result = await ProductModel.delete({ id });
      if (result) return res.json({ message: 'Product deleted' });
      res.status(404).json({ message: 'Product not found' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async search(req, res) {
    try {
      const { query, limit } = req.query;
      if (!query) return res.status(400).json({ message: 'Query parameter is required' });
      const products = await ProductModel.search({ query, limit: parseInt(limit) || 20 });
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getByCodFamil(req, res) {
    try {
      const { codfamil } = req.params;
      const products = await ProductModel.getByCodFamil(codfamil);
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getFilters(req, res) {
    try {
      const filters = await ProductModel.getFilters();
      res.json(filters);
    } catch (error) {
      res.status(500).send({ error: 'Error fetching filters', details: error.message });
    }
  }

  async filterProducts(req, res) {
    const filters = req.body;
    try {
      const products = await ProductModel.filter(filters);
      const validProducts = products.filter(product => (
        !/^(LIBRO|PORTADA|SET|KIT|COMPOSICION ESPECIAL|COLECCIÓN|ALFOMBRA|ANUNCIADA|MULETON|ATLAS|QUALITY SAMPLE|PERCHA|ALQUILER|CALCUTA C35|TAPILLA|LÁMINA|ACCESORIOS MUESTRARIOS|CONTRAPORTADA|ALFOMBRAS|AGARRADERAS|ARRENDAMIENTOS INTRACOMUNITARIOS|\d+)/i.test(product.desprodu) &&
        !/(PERCHAS Y LIBROS)/i.test(product.desprodu) &&
        !/CUTTING/i.test(product.desprodu) &&
        !/(LIBROS)/i.test(product.desprodu) &&
        !/PERCHA/i.test(product.desprodu) &&
        !/(FUERA DE COLECCIÓN)/i.test(product.desprodu) &&
        !/(PERCHAS)/i.test(product.desprodu) &&
        !/(FUERA DE COLECCION)/i.test(product.desprodu) &&
        ['ARE', 'FLA', 'CJM', 'HAR'].includes(product.codmarca)
      ));
      res.json(validProducts);
    } catch (error) {
      res.status(500).json({ error: 'Error filtering products' });
    }
  }

  async getFilteredLibros(req, res) {
    try {
      const productos = await ProductModel.getLibrosExcluyendoTapillaYAcc();
      res.json(productos);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getLibrosByMarca(req, res) {
    try {
      const { codmarca } = req.params;
      const productos = await ProductModel.getLibrosByMarca({ codmarca });
      res.json(productos);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async filterByMarcaAndFilter(req, res) {
    try {
      const { codmarca, filter } = req.query;
      const products = await ProductModel.filterByMarcaAndFilter({ codmarca, filter });
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}
