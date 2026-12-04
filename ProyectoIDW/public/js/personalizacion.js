// public/js/personalizacion.js
// Recuerda en qué sección del catálogo pasa más tiempo la persona
// y la muestra por defecto en su siguiente visita

const CLAVE_TIEMPOS = "sporttactico_tiempo_secciones";
// Tiempo mínimo acumulado para que una sección cuente como favorita
const MINIMO_MS = 5000;

let seccionEnCurso = null;
let inicio = 0;

function leerTiempos() {
    try {
        const datos = JSON.parse(localStorage.getItem(CLAVE_TIEMPOS));
        if (!datos || typeof datos !== "object" || Array.isArray(datos)) return {};
        const limpios = {};
        for (const [seccion, ms] of Object.entries(datos)) {
            if (Number.isFinite(ms) && ms > 0) limpios[seccion] = ms;
        }
        return limpios;
    } catch {
        return {};
    }
}

function guardarTiempos(tiempos) {
    try {
        localStorage.setItem(CLAVE_TIEMPOS, JSON.stringify(tiempos));
    } catch {
        // Si el navegador no permite guardar, simplemente no se personaliza
    }
}

// Suma al acumulado el tiempo transcurrido en la sección actual
function cerrarTramo() {
    if (seccionEnCurso && inicio) {
        const tiempos = leerTiempos();
        tiempos[seccionEnCurso] = (tiempos[seccionEnCurso] || 0) + (Date.now() - inicio);
        guardarTiempos(tiempos);
    }
    inicio = 0;
}

// Devuelve la sección con más tiempo acumulado, o null si todavía no hay una clara
export function seccionFavorita() {
    const tiempos = leerTiempos();
    let favorita = null;
    for (const [seccion, ms] of Object.entries(tiempos)) {
        if (ms >= MINIMO_MS && (favorita === null || ms > tiempos[favorita])) {
            favorita = seccion;
        }
    }
    return favorita;
}

// Indica en qué sección está la persona ahora (null si no está en ninguna, por ejemplo al buscar)
export function registrarSeccion(seccion) {
    cerrarTramo();
    seccionEnCurso = seccion || null;
    inicio = seccionEnCurso && !document.hidden ? Date.now() : 0;
}

// No cuenta el tiempo con la pestaña oculta y guarda el avance al salir de la página
export function iniciarSeguimientoTiempo() {
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            cerrarTramo();
        } else if (seccionEnCurso) {
            inicio = Date.now();
        }
    });
    window.addEventListener("pagehide", cerrarTramo);
}
