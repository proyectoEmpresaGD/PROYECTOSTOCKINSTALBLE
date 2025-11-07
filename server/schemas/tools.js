// server/schemas/tools.js
export function validateDescargaImagenes(input = {}) {
    const out = { dir: 'C:/imagenes' };

    if (input.dir !== undefined) {
        if (typeof input.dir !== 'string' || !input.dir.trim()) {
            return {
                success: false,
                error: { errors: [{ message: 'dir debe ser una cadena no vacía' }] }
            };
        }
        out.dir = input.dir.trim();
    }

    return { success: true, data: out };
}
