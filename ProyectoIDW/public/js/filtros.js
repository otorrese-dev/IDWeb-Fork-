// GESTIÓN DE FILTROS Y BÚSQUEDA
import { obtenerProductos } from "./api.js";
import { mostrarProductos } from "./productos.js";

// Estado global de los filtros (Versión avanzada)
const estadoFiltros = {
    busqueda: "",
    categoria: "",
    estado: "",
    precioMin: "",
    precioMax: "",
    orden: "relevancia"
};

// Utilidad para ignorar tildes y mayúsculas (ej. "Básquet" y "basquet" se tratan igual)
function normalizarTexto(texto = "") {
    return texto
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// Función principal para inicializar los filtros
export function inicializarFiltros(onCambioFiltros) {
    const formBuscador = document.getElementById("formBuscador");
    const inputBusqueda = document.getElementById("inputBusqueda");
    const filtroCategoria = document.getElementById("filtroCategoria");
    const filtroEstado = document.getElementById("filtroEstado");
    const precioMin = document.getElementById("precioMin");
    const precioMax = document.getElementById("precioMax");
    const btnAplicarPrecio = document.getElementById("btnAplicarPrecio");
    const ordenarPor = document.getElementById("ordenarPor");
    const btnLimpiarFiltros = document.getElementById("btnLimpiarFiltros");
    const catTabs = document.querySelectorAll(".cat-tab");

    // Función interna para cambiar de categoría
    const seleccionarCategoria = (categoria) => {
        estadoFiltros.categoria = categoria;
        if (filtroCategoria) filtroCategoria.value = categoria;
        catTabs.forEach((tab) => {
            tab.classList.toggle("active", (tab.dataset.categoria || "") === categoria);
        });
        if (onCambioFiltros) onCambioFiltros();
    };

    formBuscador?.addEventListener("submit", (e) => {
        e.preventDefault();
        estadoFiltros.busqueda = inputBusqueda?.value.trim() || "";
        if (onCambioFiltros) onCambioFiltros();
    });

    inputBusqueda?.addEventListener("input", (e) => {
        estadoFiltros.busqueda = e.target.value.trim();
        if (onCambioFiltros) onCambioFiltros();
    });

    catTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            seleccionarCategoria(tab.dataset.categoria || "");
        });
    });

    filtroCategoria?.addEventListener("change", (e) => {
        seleccionarCategoria(e.target.value);
    });

    filtroEstado?.addEventListener("change", (e) => {
        estadoFiltros.estado = e.target.value;
        if (onCambioFiltros) onCambioFiltros();
    });

    const aplicarRangoPrecio = () => {
        estadoFiltros.precioMin = precioMin?.value || "";
        estadoFiltros.precioMax = precioMax?.value || "";
        if (onCambioFiltros) onCambioFiltros();
    };

    btnAplicarPrecio?.addEventListener("click", aplicarRangoPrecio);
    precioMin?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") aplicarRangoPrecio();
    });
    precioMax?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") aplicarRangoPrecio();
    });

    ordenarPor?.addEventListener("change", (e) => {
        estadoFiltros.orden = e.target.value;
        if (onCambioFiltros) onCambioFiltros();
    });

    btnLimpiarFiltros?.addEventListener("click", () => {
        estadoFiltros.busqueda = "";
        estadoFiltros.categoria = "";
        estadoFiltros.estado = "";
        estadoFiltros.precioMin = "";
        estadoFiltros.precioMax = "";
        estadoFiltros.orden = "relevancia";

        if (inputBusqueda) inputBusqueda.value = "";
        if (filtroCategoria) filtroCategoria.value = "";
        if (filtroEstado) filtroEstado.value = "";
        if (precioMin) precioMin.value = "";
        if (precioMax) precioMax.value = "";
        if (ordenarPor) ordenarPor.value = "relevancia";

        catTabs.forEach((tab) => {
            tab.classList.toggle("active", (tab.dataset.categoria || "") === "");
        });

        if (onCambioFiltros) onCambioFiltros();
    });
}

// Función que aplica los filtros y el ordenamiento a la lista de productos
export function filtrarYOrdenarProductos(lista) {
    const filtrados = lista.filter((item) => {
        if (estadoFiltros.categoria) {
            if (normalizarTexto(item.categoria) !== normalizarTexto(estadoFiltros.categoria)) {
                return false;
            }
        }

        if (estadoFiltros.estado) {
            const estadoItem = item.estado || "activo";
            if (normalizarTexto(estadoItem) !== normalizarTexto(estadoFiltros.estado)) {
                return false;
            }
        }

        if (estadoFiltros.busqueda) {
            const q = normalizarTexto(estadoFiltros.busqueda);
            const coincide =
                normalizarTexto(item.nombre).includes(q) ||
                normalizarTexto(item.descripcion).includes(q) ||
                normalizarTexto(item.categoria).includes(q);
            if (!coincide) return false;
        }

        const precio = Number(item.precio);
        if (estadoFiltros.precioMin !== "" && precio < Number(estadoFiltros.precioMin)) {
            return false;
        }
        if (estadoFiltros.precioMax !== "" && precio > Number(estadoFiltros.precioMax)) {
            return false;
        }

        return true;
    });

    const ordenados = [...filtrados];
    switch (estadoFiltros.orden) {
        case "precio-asc":
            ordenados.sort((a, b) => Number(a.precio) - Number(b.precio));
            break;
        case "precio-desc":
            ordenados.sort((a, b) => Number(b.precio) - Number(a.precio));
            break;
        case "nombre-asc":
            ordenados.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
            break;
        default:
            break;
    }

    return ordenados;
}