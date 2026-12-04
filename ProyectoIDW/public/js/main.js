import { verificarSesion, ejecutarLogout } from "./auth.js";
import {
    cargarProductos,
    refrescarVistaProductos,
    registrarCallbackEditar,
    establecerSeccionActiva
} from "./productos.js";
import { inicializarCarrito } from "./carrito.js";
import { seccionFavorita, registrarSeccion, iniciarSeguimientoTiempo } from "./personalizacion.js";
import {
    abrirModal,
    abrirModalProducto,
    inicializarFormularios
} from "./formularios.js";

// Registra la sección visible (null mientras se busca en todo el catálogo)
function registrarSeccionVisible() {
    registrarSeccion(document.querySelector(".tab-btn.active")?.dataset.cat ?? null);
}

// PESTAÑAS DE SECCIÓN
function inicializarPestanasSeccion() {
    const botones = document.querySelectorAll(".tab-btn");
    const inputBusqueda = document.getElementById("inputBusqueda");
    const formBuscador = document.getElementById("formBuscador");
    const selectOrden = document.getElementById("ordenarPor");

    botones.forEach((btn) => {
        btn.addEventListener("click", () => {
            botones.forEach((b) => {
                b.classList.remove("active");
                b.setAttribute("aria-selected", "false");
            });
            btn.classList.add("active");
            btn.setAttribute("aria-selected", "true");

            if (inputBusqueda) inputBusqueda.value = "";
            establecerSeccionActiva(btn.dataset.cat);
            registrarSeccionVisible();
        });
    });

    document.getElementById("sectionTabs")?.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const lista = [...botones];
        const actual = lista.indexOf(document.activeElement);
        if (actual === -1) return;
        const paso = e.key === "ArrowRight" ? 1 : -1;
        const siguiente = lista[(actual + paso + lista.length) % lista.length];
        siguiente.focus();
        siguiente.click();
    });

    formBuscador?.addEventListener("submit", (e) => {
        e.preventDefault();
        refrescarVistaProductos();
        registrarSeccionVisible();
    });

    inputBusqueda?.addEventListener("input", () => {
        refrescarVistaProductos();
        registrarSeccionVisible();
    });

    selectOrden?.addEventListener("change", () => {
        refrescarVistaProductos();
    });
}

// INICIALIZACIÓN PRINCIPAL
document.addEventListener("DOMContentLoaded", async () => {
    // Verificar sesión
    await verificarSesion();

    // Inicializar formularios (login/registro/producto)
    inicializarFormularios(async () => {
        if (document.getElementById("gridSeccionActiva")) {
            await cargarProductos();
        }
    });

    // Catálogo principal (index.html)
    const contenedor = document.getElementById("gridSeccionActiva");
    if (contenedor) {
        inicializarPestanasSeccion();
        iniciarSeguimientoTiempo();

        registrarCallbackEditar((producto) => {
            abrirModalProducto(producto);
        });

        // Si la persona tiene una sección favorita, se abre esa por defecto
        const favorita = seccionFavorita();
        const botonFavorito = [...document.querySelectorAll(".tab-btn")].find((b) => b.dataset.cat === favorita);
        if (botonFavorito) {
            botonFavorito.click();
        } else {
            registrarSeccionVisible();
        }

        contenedor.textContent = "Cargando catálogo...";
        await cargarProductos();
    }

    // Carrito
    inicializarCarrito(() => {
        abrirModal("modalLogin");
    });

    // Cerrar sesión
    document.getElementById("btnCerrarSesion")?.addEventListener("click", async () => {
        await ejecutarLogout(async () => {
            await cargarProductos();
        });
    });
});