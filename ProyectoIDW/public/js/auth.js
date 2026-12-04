// public/js/auth.js
import { obtenerSesionActual, cerrarSesion } from "./api.js";
let usuarioActual = null;
export function obtenerUsuarioActual() {
    return usuarioActual;
}
export function esAdmin() {
    const rol = (usuarioActual?.rol || "").toLowerCase();
    return rol === "admin" || rol === "administrador";
}
export function establecerUsuario(usuario) {
    usuarioActual = usuario;
    actualizarInterfazUsuario();
}

export async function verificarSesion() {
    try {
        const respuesta = await obtenerSesionActual();
        // Acepta { data: usuario }, { usuario: {...} } o el usuario directo
        usuarioActual = respuesta?.data ?? respuesta?.usuario ?? respuesta ?? null;
        // Si la respuesta es un objeto vacío, lo tratamos como sin sesión
        if (usuarioActual && typeof usuarioActual === "object" && Object.keys(usuarioActual).length === 0) {
            usuarioActual = null;
        }
    } catch {
        usuarioActual = null;
    }
    actualizarInterfazUsuario();
    return usuarioActual;
}
export async function ejecutarLogout(onLogoutExitoso) {
    try {
        await cerrarSesion();
    } catch (error) {
        console.warn("Error al cerrar sesión en el servidor:", error.message);
    } finally {
        usuarioActual = null;
        actualizarInterfazUsuario();
        if (onLogoutExitoso) await onLogoutExitoso();
    }
}

export function actualizarInterfazUsuario() {
    const guestControls = document.getElementById("guestControls");
    const userControls = document.getElementById("userControls");
    const userGreeting = document.getElementById("userGreeting");
    const userRoleBadge = document.getElementById("userRoleBadge");
    const btnNuevoProducto = document.getElementById("btnNuevoProducto");
    const avisoSesion = document.getElementById("avisoSesion");
    if (usuarioActual) {
        guestControls?.classList.add("hidden");
        userControls?.classList.remove("hidden");
        avisoSesion?.classList.add("hidden");
        if (userGreeting) {
            const nombre = usuarioActual.nombre || usuarioActual.username || "Usuario";
            userGreeting.textContent = `Hola, ${nombre}`;
        }
        if (esAdmin()) {
            userRoleBadge?.classList.remove("hidden");
            btnNuevoProducto?.classList.remove("hidden");
        } else {
            userRoleBadge?.classList.add("hidden");
            btnNuevoProducto?.classList.add("hidden");
        }
    } else {
        guestControls?.classList.remove("hidden");
        userControls?.classList.add("hidden");
        userRoleBadge?.classList.add("hidden");
        btnNuevoProducto?.classList.add("hidden");
        avisoSesion?.classList.remove("hidden");
    }
}