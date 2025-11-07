// src/utils/catalogo/generarHTMLCatalogo.js
export function generarHTMLCatalogo({
  productos = [],
  formatos = {},
  portadaBase64,
  ultimaBase64,
  iconos = {},
  logosMarcas = {},
  lang = 'en',          // 'en' | 'es' (admite variantes como es-ES)
  currency = 'EUR',     // ISO 4217
  codTarifa = '',       // código de la tarifa para el sello
}) {
  // ----------------------------
  // Configuración e internacionalización
  // ----------------------------
  const FILAS_POR_PAGINA = 15;
  const logoPredeterminado = 'https://bassari.eu/ImagenesTelasCjmw/Iconos/Logos/logoCJM_group.png';
  const logoEscudo = 'https://bassari.eu/ImagenesTelasCjmw/Iconos/Logos/CJMlogo.png';
  const anioActual = new Date().getFullYear();

  // Sello de descarga: ddmmyyyy + codTarifa (sin separadores)
  const ahora = new Date();
  const dd = String(ahora.getDate()).padStart(2, '0');
  const mm = String(ahora.getMonth() + 1).padStart(2, '0');
  const yyyy = String(ahora.getFullYear());
  const codigoDescarga = `${dd}${mm}${yyyy}${codTarifa || ''}`;

  // Helper para evitar errores al mapear
  const safeList = (maybeArray) => Array.isArray(maybeArray) ? maybeArray : [];

  // i18n
  const i18n = {
    en: {
      priceListYear: (y) => `PRICE LIST ${y}`,
      priceListWallYear: (y) => `WALLPAPERS ${y}`,
      catalogsYear: (y) => `CATALOGS ${y}`,
      toc: 'TABLE OF CONTENTS',
      description: 'DESCRIPTION',
      page: 'PAGE',
      generalInformation: 'GENERAL INFORMATION',
      orders: 'ORDERS',
      claims: 'CLAIMS, CANCELLATIONS AND RETURNS',
      exWorks: 'Incoterm EX WORKS',
      infoList: [
        'This price list is exclusively for professional use.',
        'This price list is valid from February 1st, 2025.',
        'This price list cancels all the previous ones.',
        'The specified prices do not include VAT.',
      ],
      // EN: orders@
      ordersPhoneEmail: 'They can be made through our telephone number 957 65 64 75 or by email at: orders@cjmgroup.es',
      ordersDataMustInclude: 'The following data must be specified:',
      ordersDataList: [
        'Name of the customer to whom the invoice should be made.',
        'Name of the fabric.',
        'Fabric colour number.',
        'Meters needed in 10 cm intervals.',
      ],
      minOrder: 'The minimum order that can be made is 50 cm.',
      claimsList: [
        'They will be requested through our telephone number +34 957 65 64 75 or by writing an email to info@cjmw.eu.',
        'Only claims made by the buyer within a maximum period of 10 days from the invoice date will be accepted.',
        'No cancellation, change or return of merchandise will be accepted without prior consent.',
        'In the event of detecting a defect in our fabric, we promise to replace the defective fabric but other additional costs such as make up, installation, handmade, etc. will never be covered.',
        'Cut fabrics cannot be returned.',
        'Once the fabric has been received, the client must inspect the fabric and, in the event of detecting an error, return it before cutting it with the prior authorization of CJM.',
        'Fabric returns will not be accepted through an unauthorized carrier.',
      ],
      propertyNote: 'The merchandise is considered the property of CJM until the buyer complies with the payment of the amount agreed on the invoice. Until then, CJM has the power to remove the merchandise from the buyer\'s address at the time it deems appropriate.',
      tocItems: [
        { label: 'General Information.', page: 4 },
        { label: 'Orders.', page: 4 },
        { label: 'Claims, Cancellations and Returns.', page: 4 },
        { label: 'Shipping within Spain.', page: 5 },
        { label: 'FLAMENCO Fabrics - Price List.', page: 6 },
        { label: 'FLAMENCO Catalogs', page: 13 },
        { label: 'ARENA Fabrics - Price List.', page: 14 },
        { label: 'ARENA Wallpapers – Price List.', page: 21 },
        { label: 'ARENA Catalogs', page: 25 },
        { label: 'CJM Fabrics - Price List.', page: 26 },
        { label: 'CJM Wallpapers – Price List.', page: 30 },
        { label: 'CJM Catalogs', page: 31 },
        { label: 'HARBOUR Fabrics - Price List.', page: 32 },
        { label: 'HARBOUR Catalogs', page: 36 },
        { label: 'BASSARI Fabrics - Price List.', page: 37 },
        { label: 'BASSARI Catalogs', page: 39 },
      ],
      tableHeaders: {
        fabricsBlock: { ref: 'FABRICS', width: 'WIDTH', comp: 'COMPOSITION', uses: 'USES', dir: 'DIRECTION', care: 'CARE', euros: 'EUROS (€)' },
        wallpaperBlock: { ref: 'REFERENCE', width: 'WIDTH', uses: 'USES', euros: 'EUROS (€)' },
        book: 'BOOK', size: 'SIZE', price: 'PRICE (€)', otherFormats: 'OTHER FORMATS', priceNoSymbol: 'PRICE',
      },
      website: 'www.cjmw.eu',
    },
    es: {
      priceListYear: (y) => `TARIFA ${y}`,
      priceListWallYear: (y) => `PAPELES PINTADOS ${y}`,
      catalogsYear: (y) => `CATÁLOGOS ${y}`,
      toc: 'ÍNDICE',
      description: 'DESCRIPCIÓN',
      page: 'PÁG.',
      generalInformation: 'INFORMACIÓN GENERAL',
      orders: 'PEDIDOS',
      claims: 'RECLAMACIONES, ANULACIONES Y DEVOLUCIONES',
      exWorks: 'Incoterm EX WORKS',
      infoList: [
        'Esta tarifa es exclusivamente para uso profesional.',
        'Esta tarifa es válida desde el 06 de noviembre de 2025.',
        'Esta tarifa anula todas las anteriores.',
        'Los precios indicados no incluyen IVA.',
      ],
      // ES: pedidos@
      ordersPhoneEmail: 'Se pueden realizar a través del teléfono 957 65 64 75 o por email: pedidos@cjmgroup.es',
      ordersDataMustInclude: 'Se debe especificar la siguiente información:',
      ordersDataList: [
        'Nombre del cliente al que debe facturarse.',
        'Nombre del tejido.',
        'Número de color del tejido.',
        'Metros necesarios en tramos de 10 cm.',
      ],
      minOrder: 'El pedido mínimo que puede realizarse es de 50 cm.',
      claimsList: [
        'Se solicitarán a través del teléfono +34 957 65 64 75 o por email a info@cjmw.eu.',
        'Solo se aceptarán reclamaciones realizadas por el comprador dentro de un plazo máximo de 10 días desde la fecha de la factura.',
        'No se aceptará anulación, cambio o devolución de mercancía sin consentimiento previo.',
        'En caso de detectar un defecto en nuestro tejido, nos comprometemos a sustituir el tejido defectuoso pero nunca se cubrirán costes adicionales como confección, instalación, trabajo artesanal, etc.',
        'No se admitirán devoluciones de tejidos ya cortados.',
        'Una vez recibido el tejido, el cliente deberá inspeccionarlo y, en caso de detectar un error, devolverlo antes de cortarlo con la autorización previa de CJM.',
        'No se aceptarán devoluciones de tejidos a través de un transportista no autorizado.',
      ],
      tableHeaders: {
        fabricsBlock: { ref: 'TEJIDOS', width: 'ANCHO', comp: 'COMPOSICIÓN', uses: 'USOS', dir: 'DIRECCIÓN', care: 'CUIDADO', euros: 'EUROS (€)' },
        wallpaperBlock: { ref: 'REFERENCIA', width: 'ANCHO', uses: 'USOS', euros: 'EUROS (€)' },
        book: 'LIBRO', size: 'TAMAÑO', price: 'PRECIO (€)', otherFormats: 'OTROS FORMATOS', priceNoSymbol: 'PRECIO',
      },
      website: 'www.cjmw.eu',
      tocItems: [
        { label: 'Información General.', page: 4 },
        { label: 'Pedidos.', page: 4 },
        { label: 'Reclamaciones, Anulaciones y Devoluciones.', page: 4 },
        { label: 'Envíos dentro de España.', page: 5 },
        { label: 'Tejidos FLAMENCO - Tarifa.', page: 6 },
        { label: 'Catálogos FLAMENCO', page: 13 },
        { label: 'Tejidos ARENA - Tarifa.', page: 14 },
        { label: 'Papeles ARENA – Tarifa.', page: 21 },
        { label: 'Catálogos ARENA', page: 25 },
        { label: 'Tejidos CJM - Tarifa.', page: 26 },
        { label: 'Papeles CJM – Tarifa.', page: 30 },
        { label: 'Catálogos CJM', page: 31 },
        { label: 'Tejidos HARBOUR - Tarifa.', page: 32 },
        { label: 'Catálogos HARBOUR', page: 36 },
        { label: 'Tejidos BASSARI - Tarifa.', page: 37 },
        { label: 'Catálogos BASSARI', page: 39 },
      ],
    },
  };

  // ✅ Normalizamos 'lang' (es, ES, es-ES → es; resto → en)
  const resolvedLang =
    typeof lang === 'string' && lang.toLowerCase().startsWith('es') ? 'es' : 'en';
  const t = i18n[resolvedLang];

  const nfCurrency = new Intl.NumberFormat(resolvedLang, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const nfNumber = new Intl.NumberFormat(resolvedLang, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formatMoney = (value) => {
    if (value == null || value === '') return '';
    const n = Number(value);
    return Number.isFinite(n) ? nfCurrency.format(n) : '';
  };

  // ----------------------------
  // Utilidades
  // ----------------------------
  const crearHeader = (texto, logoMarca = logoPredeterminado, escudo = logoEscudo) => `
<header>
  <div class="header-content">
    <img src="${logoMarca}" class="header-logo-left"/>
    <span class="header-text">${texto}</span>
    <img src="${escudo}" class="header-logo-right"/>
  </div>
</header>`;

  const crearFooter = (logo = logoPredeterminado) => `
<footer>
  <div class="footer-content">
    <img src="${logo}" class="footer-logo" />
  </div>
  <div class="footer-text">${t.website}</div>
</footer>`;

  const isWallpaper = (prod) => {
    const nombre = (prod?.nombre ?? '').toString().toUpperCase();
    const estilo = (prod?.estilo ?? '').toString().toUpperCase();
    const tipo = (prod?.tipo ?? '').toString().toUpperCase();
    return nombre.includes('WALLPAPER') || estilo.includes('WALLPAPER') || tipo.includes('WALLPAPER');
  };

  function renderIcons(cadena, diccionario) {
    if (!cadena || !diccionario) return '';
    return cadena
      .split(/[,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .map((clave) => {
        const src = diccionario[clave];
        return src ? `<img src="${src}" alt="${clave}" style="width:15px;height:15px;margin:1px;" />` : '';
      })
      .join('');
  }

  // ----------------------------
  // Agrupar productos por marca y tipo
  // ----------------------------
  const productosPorMarca = safeList(productos).reduce((acc, prod) => {
    if (!prod || !prod.marca) return acc;
    const marca = String(prod.marca).toUpperCase();
    if (!acc[marca]) acc[marca] = { normales: [], wallpapers: [] };
    (isWallpaper(prod) ? acc[marca].wallpapers : acc[marca].normales).push(prod);
    return acc;
  }, {});

  // ----------------------------
  // Portadas
  // ----------------------------
  const portadaHTML = portadaBase64
    ? `<div class="pagina sin-footer"><img src="${portadaBase64}" style="width: 100%; height: 270mm; object-fit: cover;" /></div>`
    : '';

  const ultimaImg = ultimaBase64
    ? `<img src="${ultimaBase64}" style="width: 100%; height: 270mm; object-fit: cover;"/>`
    : '';

  // -------------------------------------------------------
  // INCOTERM EX WORKS (dos formatos)
  // -------------------------------------------------------
  function paginaIncotermES(logo = logoPredeterminado) {
    return `
    <div class="pagina con-header-footer">
      ${crearHeader('TARIFA DE PRECIOS 2025', logo)}
      <div class="contenido margen-lateral">
        <ul style="font-size: 14px; line-height: 1.5;">
          <li>La mercancía se considera propiedad de CJM hasta que el comprador cumpla con el pago del importe convenido en la factura. Hasta entonces, CJM tiene potestad para retirar la mercancía del domicilio del comprador en el momento que estime oportuno.</li>
        </ul>
        <h3 style="text-align: start;">PORTES EN ESPAÑA hasta 10 kg</h3>
        <p style="font-size: 14px;">El tiempo de tránsito estimado de la mercancía desde que se realiza un pedido es de 48 horas.<br>
          El cargo correspondiente a portes por envío dependiendo de la situación del punto de venta es el siguiente:
        </p>
        <table style="width: 40%; font-size: 14px; border-collapse: collapse;">
          <thead><tr><th>PROVINCIA</th><th>PORTES</th></tr></thead>
          <tbody>
            <tr><td>Península</td><td style="text-align: right;">9,50€</td></tr>
            <tr><td>Baleares</td><td style="text-align: right;">12€</td></tr>
            <tr><td>Canarias</td><td style="text-align: right;">45€</td></tr>
          </tbody>
        </table>
        <p style="font-size: 14px;">Otros envíos se cotizan según pedido.</p>
      </div>
      ${crearFooter(logo)}
    </div>`;
  }

  // ✅ EN: solo la nota + título "Incoterm EX WORKS", sin tabla de portes
  function paginaIncotermEN(logo = logoPredeterminado) {
    return `
    <div class="pagina con-header-footer">
      ${crearHeader('PRICE LIST 2025', logo)}
      <div class="contenido margen-lateral">
        <ul style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
          <li>The merchandise is considered the property of CJM until the buyer complies with the payment of the amount agreed on the invoice. Until then, CJM has the power to remove the merchandise from the buyer's address at the time it deems appropriate.</li>
        </ul>
        <h3 style="text-align: start; margin-top: 8px;">Incoterm EX WORKS</h3>
      </div>
      ${crearFooter(logo)}
    </div>`;
  }

  const paginaIncoterm = (language, logo = logoPredeterminado) =>
    (typeof language === 'string' && language.toLowerCase().startsWith('en'))
      ? paginaIncotermEN(logo)
      : paginaIncotermES(logo);

  // ----------------------------
  // Intro fija (dos páginas) + Incoterm (tercera)
  // ----------------------------
  const introFija = `
  <div class="pagina con-header-footer">
    ${crearHeader(t.priceListYear(2025), logoPredeterminado)}
    <div class="contenido margen-lateral">
      <h3 style="text-align: center;">${t.toc}</h3>
      <table style="width:70%; margin:30px auto; font-size:22px; border:none !important; border-collapse:separate !important; border-spacing:0 !important;">
        <tr>
          <td style="text-align:left !important; padding:2px 4px !important; border:none !important; font-weight:bold;">${t.description}</td>
          <td style="text-align:right !important; padding:2px 4px !important; border:none !important; width:24px; white-space:nowrap; font-weight:bold;">${t.page}</td>
        </tr>
        ${safeList(t.tocItems).map(item => `
          <tr>
            <td style="text-align:left !important; padding:4px 4px !important; border:none !important;">${item.label}</td>
            <td style="text-align:left !important; padding:4px 4px !important; border:none !important; width:24px; white-space:nowrap;">${item.page}</td>
          </tr>
        `).join('')}
      </table>
    </div>
    ${crearFooter(logoPredeterminado)}
  </div>

  <div class="pagina con-header-footer">
    ${crearHeader(t.priceListYear(2025), logoPredeterminado)}
    <div class="contenido margen-lateral">
      <h3 style="text-align: start;">${t.generalInformation}</h3>
      <ul style="margin: 40px auto; max-width: 650px; font-size: 14px; line-height: 1.5;">
        ${safeList(t.infoList).map(li => `<li>${li}</li>`).join('')}
      </ul>
      <h3 style="text-align: start;">${t.orders}</h3>
      <p style="font-size: 14px;">${t.ordersPhoneEmail ?? ''}</p>
      <p style="font-size: 14px;">${t.ordersDataMustInclude ?? ''}</p>
      <ul style="margin: 40px auto; max-width: 650px; font-size: 14px; line-height: 1.5;">
        ${safeList(t.ordersDataList).map(li => `<li>${li}</li>`).join('')}
      </ul>
      <p style="font-size: 14px;">${t.minOrder ?? ''}</p>
      <h3 style="text-align: start;">${t.claims}</h3>
      <ul style="font-size: 14px; line-height: 2;">
        ${safeList(t.claimsList).map(li => `<li>${li}</li>`).join('')}
      </ul>
    </div>
    ${crearFooter(logoPredeterminado)}
  </div>

  ${paginaIncoterm(resolvedLang, logoPredeterminado)}
`;

  // ----------------------------
  // Render de tablas por marca
  // ---------------------------
  const renderBloque = (productosMarca, esWallpaper, logoMarcaImagen) => {
    const titulo = esWallpaper ? t.priceListWallYear(anioActual) : t.priceListYear(anioActual);
    const H = t.tableHeaders;

    const encabezado = esWallpaper
      ? `
        <tr>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.wallpaperBlock.ref}</th>
          <th style="width: 60px; font-size: 15px; font-weight: bold; height: 38px;">${H.wallpaperBlock.width}</th>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.wallpaperBlock.uses}</th>
          <th style="width: 80px; font-size: 15px; font-weight: bold; height: 38px;">${H.wallpaperBlock.euros}</th>
        </tr>`
      : `
        <tr>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.ref}</th>
          <th style="width: 60px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.width}</th>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.comp}</th>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.uses}</th>
          <th style="width: 80px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.dir}</th>
          <th style="width: 140px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.care}</th>
          <th style="width: 80px; font-size: 15px; font-weight: bold; height: 38px;">${H.fabricsBlock.euros}</th>
        </tr>`;

    const filas = safeList(productosMarca).map((prod) => {
      const usos = renderIcons(prod?.uso, iconos?.uso);
      const direccion = renderIcons(prod?.direcciontela, iconos?.direccion);
      const mantenimiento = renderIcons(prod?.mantenimiento, iconos?.mantenimiento);

      if (esWallpaper) {
        return `
          <tr style="height: 32px;">
            <td style="width: 140px; font-size: 14px; height: 38px;">${prod?.nombre ?? ''}</td>
            <td style="width: 60px; font-size: 14px; height: 38px;">${prod?.ancho ?? ''}</td>
            <td style="width: 140px; height: 38px;">${usos}</td>
            <td style="width: 80px; font-size: 14px; height: 38px;">${formatMoney(prod?.pvp)}</td>
          </tr>`;
      }

      return `
        <tr style="height: 32px;">
          <td style="width: 140px; font-size: 14px; height: 38px;">${prod?.nombre ?? ''}</td>
          <td style="width: 60px; font-size: 14px; height: 38px;">${prod?.ancho ?? ''}</td>
          <td style="width: 110px; font-size: 10px; height: 38px;">${prod?.composicion ?? ''}</td>
          <td style="width: 160px; height: 38px;">${usos}</td>
          <td style="width: 80px; height: 38px;">${direccion}</td>
          <td style="width: 160px; height: 38px;">${mantenimiento}</td>
          <td style="width: 70px; font-size: 14px; height: 38px;">${formatMoney(prod?.pvp)}</td>
        </tr>`;
    }).join('');

    return `
      <div class="pagina con-header-footer">
        ${crearHeader(titulo, logoMarcaImagen)}
        <div class="contenido">
          <table class="tabla-catalogo">
            <thead style="display: table-header-group;">
              ${encabezado}
            </thead>
            <tbody>
              ${filas}
            </tbody>
          </table>
          ${crearFooter(logoMarcaImagen)}
        </div>
      </div>`;
  };

  // ----------------------------
  // Recorrido de marcas
  // ----------------------------
  const bloquesTabla = [];

  for (const [marca, listas] of Object.entries(productosPorMarca)) {
    const logoMarcaImagen = logosMarcas?.[marca] || logoPredeterminado;

    for (let i = 0; i < safeList(listas.normales).length; i += FILAS_POR_PAGINA) {
      bloquesTabla.push(
        renderBloque(safeList(listas.normales).slice(i, i + FILAS_POR_PAGINA), false, logoMarcaImagen)
      );
    }
    for (let i = 0; i < safeList(listas.wallpapers).length; i += FILAS_POR_PAGINA) {
      bloquesTabla.push(
        renderBloque(safeList(listas.wallpapers).slice(i, i + FILAS_POR_PAGINA), true, logoMarcaImagen)
      );
    }

    // Bloque de "Catálogos / Otros formatos" por marca
    const formatosMarca = formatos?.[marca] || {};
    const librosMarca = safeList(formatosMarca.libros)
      .map(l => `<tr><td>${l?.nombre ?? ''}</td><td>${l?.tamanio ?? ''}</td><td>${l?.precio ?? ''}</td></tr>`)
      .join('');
    const otrosMarca = safeList(formatosMarca.otrosFormatos)
      .map(o => {
        if (safeList(o?.contenidos).length) {
          return `
            <tr>
              <td style="text-align: left;">
                <strong>${o?.tipo ?? ''}</strong>
                <ul style="margin: 6px 0 6px 16px; padding-left: 0; font-size: 12px;">
                  ${safeList(o?.contenidos).map(item => `<li>${item}</li>`).join('')}
                </ul>
              </td>
              <td>${o?.tamanio ?? ''}</td>
              <td>${o?.precio ?? ''}</td>
            </tr>`;
        }
        return `<tr><td>${o?.tipo ?? ''}</td><td>${o?.tamanio ?? ''}</td><td>${o?.precio ?? ''}</td></tr>`;
      })
      .join('');

    if (librosMarca || otrosMarca) {
      const H = t.tableHeaders;
      bloquesTabla.push(`
        <div class="pagina con-header-footer mx-20">
          ${crearHeader(t.catalogsYear(2025), logoMarcaImagen)}
          <div class="contenido">
            ${librosMarca ? `
              <table>
                <thead>
                  <tr style="background-color: #d4e1f5; font-weight: bold;">
                    <th>${H.book}</th><th>${H.size}</th><th>${H.price}</th>
                  </tr>
                </thead>
                <tbody>${librosMarca}</tbody>
              </table>` : ''
        }
            ${otrosMarca ? `
              <table>
                <thead>
                  <tr style="background-color: #d4e1f5; font-weight: bold;">
                    <th>${H.otherFormats}</th><th>${H.size}</th><th>${H.priceNoSymbol}</th>
                  </tr>
                </thead>
                <tbody>${otrosMarca}</tbody>
              </table>` : ''
        }
          </div>
          ${crearFooter(logoMarcaImagen)}
        </div>`);
    }
  }

  // ----------------------------
  // Inyectar sello en la PENÚLTIMA página (de bloquesTabla)
  // ----------------------------
  const insertarSello = (htmlPagina) =>
    typeof htmlPagina === 'string'
      ? htmlPagina.replace('<footer', `<div class="codigo-tarifa">${codigoDescarga}</div><footer`)
      : htmlPagina;

  if (bloquesTabla.length > 0) {
    const targetIndex = ultimaBase64
      ? (bloquesTabla.length - 1) // hay imagen final -> penúltima es el último bloque con header/footer
      : (bloquesTabla.length > 1 ? bloquesTabla.length - 2 : 0);
    bloquesTabla[targetIndex] = insertarSello(bloquesTabla[targetIndex]);
  }

  // ----------------------------
  // HTML completo
  // ----------------------------
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
  body { margin: 0; font-family: sans-serif; }
  .pagina { width: 100%; height: 260mm; position: relative; box-sizing: border-box; page-break-after: always; }
  .pagina.sin-footer footer { display: none !important; }
  header { height: 50px; background: #eee; z-index: 1000; }
  .margen-lateral{ margin-left:30px; margin-right:30px; }
  .header-content { font-size: 16px; display: flex; justify-content: space-between; align-items: center; padding: 0 1cm; background: #eee; }
  .header-logo-left { height: 47px; object-fit: contain; }
  .header-logo-right { height: 35px; object-fit: contain; }
  .header-text { font-size: 14px; color: #2a4e7b; margin-right: 7cm; }
  footer { position: absolute; bottom: 0; width: 100%; height: 30px; background: #eee; z-index: 1000; }
  .footer-content { background: #eee; text-align: center; padding-top: 2px; padding-bottom: 5.8px; }
  .footer-logo { height: 47px; object-fit: contain; display: block; margin: 0 auto 4px auto; }
  .footer-text { font-size: 10px; position: absolute; bottom: -28px; left: 50%; transform: translateX(-50%); text-align: center; }
  .contenido { padding: 1cm 0.03cm 1cm 0cm; box-sizing: border-box; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #ccc; padding: 6px; font-size: 12px; text-align: center; }
  .tabla-catalogo thead th { background-color: #e4ecf7; font-weight: bold; font-size: 13px; }
  thead { display: table-header-group; font-size: 20px; }
  tr { page-break-inside: avoid; }
  /* Sello de descarga: pegado al footer, izquierda */
  .codigo-tarifa {
    position: absolute;
    bottom: 32px; /* footer = 30px; queda visualmente pegado */
    left: 0px;
    font-size: 12px;
    font-weight: bold;
    letter-spacing: 0.5px;
  }
  </style>
</head>
<body>
  ${portadaHTML}
  ${introFija}
  ${bloquesTabla.join('')}
  <div>${ultimaImg || ''}</div>
</body>
</html>`;
}
