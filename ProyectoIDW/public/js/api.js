// CONFIGURACIÓN DE LA API
const API_URL = "/api";
// Función general para realizar solicitudes
async function solicitarAPI(ruta, opciones = {}) {
    try {
        const respuesta = await fetch(`${API_URL}${ruta}`, {
            ...opciones,
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...opciones.headers
            }
        });
        // Intentar leer la respuesta como JSON, si falla usar texto
        let resultado;
        const contentType = respuesta.headers.get("content-type");

        if (contentType && contentType.includes("application/json")) {
            resultado = await respuesta.json();
        } else {
            // Si el servidor devuelve HTML (ej. error interno de Express)
            const texto = await respuesta.text();
            resultado = { message: texto || `Error ${respuesta.status}` };
        }
        // Comprobar si ocurrió un error HTTP
        if (!respuesta.ok) {
            throw new Error(
                resultado.message ||
                resultado.error ||
                `Error ${respuesta.status}: ${respuesta.statusText}`
            );
        }

        return resultado ?? {};
    } catch (error) {
        console.error(`Error en la API (${ruta}):`, error);
        // Error de red (servidor caído, sin internet, etc.)
        if (error instanceof TypeError) {
            throw new Error("No se pudo conectar con el servidor");
        }
        throw error;
    }
}

// FUNCIONES DEL CATÁLOGO
export async function obtenerProductos(filtros = {}) {
    const params = new URLSearchParams();
    if (filtros.categoria) params.append("categoria", filtros.categoria);
    if (filtros.estado) params.append("estado", filtros.estado);

    const query = params.toString() ? `?${params.toString()}` : "";
    return await solicitarAPI(`/catalogo${query}`);
}
export async function obtenerProducto(id) {
    return await solicitarAPI(`/catalogo/${id}`);
}
export async function crearProducto(datos) {
    return await solicitarAPI("/catalogo", {
        method: "POST",
        body: JSON.stringify(datos)
    });
}
export async function actualizarProducto(id, datos) {
    return await solicitarAPI(`/catalogo/${id}`, {
        method: "PUT",
        body: JSON.stringify(datos)
    });
}
export async function eliminarProducto(id) {
    return await solicitarAPI(`/catalogo/${id}`, {
        method: "DELETE"
    });
}

// FUNCIONES DE AUTENTICACIÓN
export async function iniciarSesion(datos) {
    return await solicitarAPI("/auth/login", {
        method: "POST",
        body: JSON.stringify(datos)
    });
}
export async function registrarUsuario(datos) {
    return await solicitarAPI("/auth/registro", {
        method: "POST",
        body: JSON.stringify(datos)
    });
}
export async function obtenerSesionActual() {
    return await solicitarAPI("/auth/me");
}
export async function cerrarSesion() {
    return await solicitarAPI("/auth/logout", {
        method: "POST"
    });
}

// FUNCIONES DE PEDIDOS

export async function obtenerMisPedidos() {
    return await solicitarAPI("/pedidos/mios");
}

export async function crearPedido(items) {
    return await solicitarAPI("/pedidos", {
        method: "POST",
        body: JSON.stringify({ items })
    });
}