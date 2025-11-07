import isDev from 'isdev';
import puppeteer from 'puppeteer';
import chromium from 'chrome-aws-lambda';
import fs from 'fs';

export async function generarPDFdesdeHTML(html) {
    console.log('🖨️ Generando PDF...');
    let browser;

    try {
        // DEBUG: guarda HTML temporal para inspección
        fs.writeFileSync('temp-debug.html', html);
        console.log('✅ HTML guardado como temp-debug.html');

        browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 60000 });

        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '50px', bottom: '50px', left: '30px', right: '30px' }
        });

        await browser.close();
        return pdfBuffer;
    } catch (error) {
        console.error('❌ Error al generar PDF con Puppeteer:', error);
        if (browser) await browser.close();
        throw error;
    }
}