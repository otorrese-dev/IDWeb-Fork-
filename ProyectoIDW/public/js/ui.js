// UTILIDADES DE INTERFAZ (TOASTS, CONFIRMACIONES Y CONSULTA REGULADA)

export function mostrarToast(mensaje, tipo = "ok") {
    let toast = document.getElementById("appToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "appToast";
        toast.setAttribute("role", "status");
        toast.style.cssText = [
            "position: fixed",
            "bottom: 24px",
            "right: 24px",
            "z-index: 10000",
            "max-width: 360px",
            "padding: 14px 18px",
            "border-radius: 6px",
            "color: #fff",
            "font-size: 0.92rem",
            "box-shadow: 0 10px 25px rgba(0,0,0,0.25)",
            "transition: opacity 0.25s ease",
            "pointer-events: none"
        ].join(";");
        document.body.appendChild(toast);
    }

    toast.style.backgroundColor = tipo === "error" ? "#b91c1c" : "#15803d";
    toast.textContent = mensaje;
    toast.style.opacity = "1";

    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.style.opacity = "0";
    }, 3500);
}

export async function confirmarAccion(mensaje) {
    return window.confirm(mensaje);
}

export function abrirConsulta(producto) {
    // Si tu compañero dejó un modal de consulta en index.html, lo abre; si no, muestra un modal limpio
    const modalExistente = document.getElementById("modalConsulta");
    if (modalExistente) {
        const tituloEl = modalExistente.querySelector("[data-consulta-titulo]");
        if (tituloEl) tituloEl.textContent = producto.nombre;
        modalExistente.classList.remove("hidden");
        return;
    }

    let overlay = document.getElementById("modalConsultaDinamico");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "modalConsultaDinamico";
        overlay.style.cssText = [
            "position: fixed",
            "inset: 0",
            "background: rgba(0,0,0,0.6)",
            "display: flex",
            "align-items: center",
            "justify-content: center",
            "z-index: 9999",
            "padding: 16px"
        ].join(";");
        document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
        <div style="background:#fff; color:#111; max-width:440px; width:100%; border-radius:8px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.3);">
            <h3 style="margin:0 0 8px;">Consulta de artículo regulado</h3>
            <p style="margin:0 0 12px; font-weight:600;">${producto.nombre}</p>
            <p style="margin:0 0 16px; font-size:0.9rem; color:#444;">
                Este artículo requiere verificación de licencia SUCAMEC vigente y validación presencial en tienda (Arequipa).
            </p>
            <div style="display:flex; gap:8px; justify-content:flex-end;">
                <button type="button" id="btnCerrarConsultaDin" style="padding:8px 14px; border:1px solid #ccc; background:#f5f5f5; border-radius:4px; cursor:pointer;">Cerrar</button>
                <button type="button" id="btnEnviarConsultaDin" style="padding:8px 14px; border:none; background:#111; color:#fff; border-radius:4px; cursor:pointer;">Solicitar verificación</button>
            </div>
        </div>
    `;

    overlay.style.display = "flex";
    document.getElementById("btnCerrarConsultaDin").onclick = () => {
        overlay.style.display = "none";
    };
    document.getElementById("btnEnviarConsultaDin").onclick = () => {
        overlay.style.display = "none";
        mostrarToast(`Solicitud de verificación registrada para: ${producto.nombre}`, "ok");
    };
}