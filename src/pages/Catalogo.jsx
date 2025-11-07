import { useEffect, useMemo, useRef, useState } from 'react';

export default function CatalogoPage() {
    // Estados UI
    const [generando, setGenerando] = useState(false);
    const [progresoTexto, setProgresoTexto] = useState('');

    // Progreso determinado (fluido con rAF)
    const progresoTargetRef = useRef(0); // valor real (0-100)
    const [progresoUI, setProgresoUI] = useState(null); // null = indeterminado
    const rafRef = useRef(null);

    // Control descarga / cancelación
    const abortRef = useRef(null);
    const animRunningRef = useRef(false);

    // Filtros
    const [codtarifa, setCodtarifa] = useState('');
    const [tarifas, setTarifas] = useState([]);
    const [lang, setLang] = useState('es'); // Español por defecto

    const apiBase = useMemo(() => import.meta.env.VITE_API_BASE_URL, []);
    const tarifasversiones = [
        { codigo: '01', nombre: 'TARIFA EUROS' },
        { codigo: '02', nombre: 'CLIENTES ESTUDIO' },
        { codigo: '03', nombre: 'CLIENTES PVP' },
        { codigo: '04', nombre: 'CLIENTES PARIS' },
        { codigo: '05', nombre: 'CLIENTES DECORACIÓN' },
        { codigo: '06', nombre: 'CLIENTES INGLATERRA/IRLANDA' },
        { codigo: '07', nombre: 'CLIENTES EMIRATOS ARABES' },
        { codigo: '08', nombre: 'TARIFA AMERICA/NORUEGA' },
    ];
    // -------------------------------------------
    // Animación suave del progreso (lerp con rAF)
    // -------------------------------------------
    const startProgressAnimation = () => {
        if (animRunningRef.current) return;
        animRunningRef.current = true;

        const animate = () => {
            setProgresoUI((prev) => {
                // Si estaba en modo indeterminado, inicializa en 0
                let current = typeof prev === 'number' ? prev : 0;
                const target = progresoTargetRef.current;

                // Interpolación: acercar current al target
                const delta = target - current;
                // velocidad: más rápida al principio, más suave al final
                const step = Math.max(0.5, Math.abs(delta) * 0.12); // px aproximados (%)
                if (Math.abs(delta) <= 0.6) {
                    current = target; // snap
                } else {
                    current += Math.sign(delta) * step;
                }

                return Math.max(0, Math.min(100, current));
            });

            // Continuar hasta que lleguemos al target o estemos generando
            if (generando || Math.abs((progresoTargetRef.current ?? 0) - (progresoUI ?? 0)) > 0.6) {
                rafRef.current = requestAnimationFrame(animate);
            } else {
                animRunningRef.current = false;
            }
        };

        rafRef.current = requestAnimationFrame(animate);
    };

    const stopProgressAnimation = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        animRunningRef.current = false;
        rafRef.current = null;
    };

    useEffect(() => {
        return () => stopProgressAnimation(); // limpiar al desmontar
    }, []);

    // Cargar tarifas
    useEffect(() => {
        let cancelado = false;

        (async () => {
            const usarFallback = () => {
                if (!cancelado) {
                    const lista = ['01'];
                    setTarifas(lista);
                    if (!codtarifa && lista.length) setCodtarifa(lista[0]);
                }
            };

            try {
                const url = `${apiBase}/api/catalogo/tarifas`;
                const res = await fetch(url);
                if (!res.ok) { usarFallback(); return; }
                const data = await res.json().catch(() => ({}));
                const lista = Array.isArray(data.tarifas) ? data.tarifas : [];
                if (!lista.length) { usarFallback(); return; }
                if (!cancelado) {
                    setTarifas(lista);
                    if (!codtarifa) setCodtarifa(lista[0]);
                }
            } catch {
                usarFallback();
            }
        })();

        return () => { cancelado = true; };
    }, [apiBase]);

    // Descargar con progreso (ReadableStream)
    const descargarConProgreso = async (url, filenameFallback) => {
        const controller = new AbortController();
        abortRef.current = controller;

        setGenerando(true);
        progresoTargetRef.current = 0;
        setProgresoUI(0);        // arrancamos determinada
        setProgresoTexto('Conectando…');
        startProgressAnimation();

        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const total = Number(res.headers.get('content-length')) || 0;

            // filename por cabecera
            let filename = filenameFallback;
            const cd = res.headers.get('content-disposition');
            if (cd) {
                const match = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i.exec(cd);
                if (match && match[1]) filename = match[1].replace(/["']/g, '');
            }

            // Si no soporta stream, blob directo
            if (!res.body || !res.body.getReader) {
                const blob = await res.blob();
                triggerDownload(blob, filename);
                progresoTargetRef.current = 100;
                setProgresoTexto('Completado');
                return;
            }

            const reader = res.body.getReader();
            const chunks = [];
            let received = 0;

            if (total > 0) {
                setProgresoTexto('Descargando… 0%');
            } else {
                // Cambiar a indeterminado si no hay tamaño
                setProgresoUI(null);
                setProgresoTexto('Descargando (tamaño desconocido)…');
            }

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                received += value.length;

                if (total > 0) {
                    const pct = Math.min(99, Math.floor((received / total) * 100));
                    progresoTargetRef.current = pct; // mover el objetivo
                    setProgresoTexto(`Descargando… ${pct}%`);
                    // animación ya en marcha
                } else {
                    // indeterminado: dejamos la animación CSS
                }
            }

            const blob = new Blob(chunks, { type: 'application/pdf' });
            triggerDownload(blob, filename);

            // Completar animación
            progresoTargetRef.current = 100;
            setProgresoTexto('Completado');
            // dar un pequeño tiempo para que la barra llegue a 100 visualmente
            await new Promise(r => setTimeout(r, 350));
        } finally {
            setGenerando(false);
            setTimeout(() => {
                stopProgressAnimation();
                setProgresoUI(null);
                setProgresoTexto('');
            }, 600);
            abortRef.current = null;
        }
    };

    const triggerDownload = (blob, filename) => {
        const urlBlob = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = urlBlob;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(urlBlob);
    };

    const cancelarDescarga = () => {
        if (abortRef.current) {
            abortRef.current.abort();
            setProgresoTexto('Cancelado');
            setGenerando(false);
            stopProgressAnimation();
            setTimeout(() => {
                setProgresoUI(null);
                setProgresoTexto('');
            }, 400);
        }
    };


    const onDescargarClick = async () => {
        if (!codtarifa) {
            alert('Selecciona un código de tarifa.');
            return;
        }
        const qs = new URLSearchParams({ codtarifa, lang });
        const url = `${apiBase}/api/catalogo/pdf?${qs.toString()}`;
        const filename = `catalogo_${codtarifa}_${lang}.pdf`;
        try {
            await descargarConProgreso(url, filename);
        } catch (err) {
            console.error(err);
            alert('❌ No se pudo descargar el catálogo.');
            setGenerando(false);
            stopProgressAnimation();
            setProgresoUI(null);
            setProgresoTexto('');
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
            <div className="w-full max-w-2xl bg-white/80 backdrop-blur rounded-2xl shadow-lg border border-slate-200">
                {/* Header */}
                <div className="px-6 sm:px-8 py-6 border-b border-slate-200">
                    <h1 className="text-2xl font-semibold text-slate-800 text-center">
                        Generador de Catálogos
                    </h1>
                    <p className="text-sm text-slate-500 text-center mt-1">
                        Descarga el catálogo en PDF con los textos en tu idioma.
                    </p>
                </div>

                {/* Contenido */}
                <div className="px-6 sm:px-8 py-6 space-y-5">
                    {/* Fila de selects */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Tarifa */}
                        <label className="block">
                            <span className="block text-sm font-medium text-slate-700 mb-1">Tarifa</span>
                            {tarifas.length === 0 ? (
                                <p className="text-sm text-slate-500 py-2">No hay tarifas disponibles.</p>
                            ) : (
                                <select
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={codtarifa}
                                    onChange={(e) => setCodtarifa(e.target.value)}
                                    disabled={generando}
                                >
                                    {tarifasversiones.map((t) => (
                                        <option key={t.codigo} value={t.codigo}>
                                            {t.nombre}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </label>

                        {/* Idioma */}
                        <label className="block">
                            <span className="block text-sm font-medium text-slate-700 mb-1">Idioma</span>
                            <select
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                value={lang}
                                onChange={(e) => setLang(e.target.value)}
                                disabled={generando}
                                data-testid="selector-idioma"
                            >
                                <option value="es">Español</option>
                                <option value="en">English</option>
                            </select>
                        </label>
                    </div>

                    {/* Botones */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={onDescargarClick}
                            disabled={generando || !codtarifa}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-60 transition"
                        >
                            {generando ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" opacity="0.2" />
                                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    </svg>
                                    Generando…
                                </>
                            ) : (
                                <>
                                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M5 20h14v-2H5v2zM12 2v12l4-4h-3V2h-2z" />
                                    </svg>
                                    Descargar PDF
                                </>
                            )}
                        </button>

                        <button
                            onClick={cancelarDescarga}
                            disabled={!generando}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition"
                        >
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                            Cancelar
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 sm:px-8 py-4 border-t border-slate-200 text-center text-xs text-slate-400">
                    La descarga incluirá textos estáticos en el idioma seleccionado. Los datos de producto no se traducen.
                </div>
            </div>
        </div>
    );
}
