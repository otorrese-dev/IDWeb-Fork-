// public/js/productos.js
import { obtenerProductos, eliminarProducto } from "./api.js";
import { esAdmin, obtenerUsuarioActual } from "./auth.js";
import { abrirModal } from "./formularios.js";
import { agregarAlCarrito } from "./carrito.js";

// Si NO tienes ui.js, usa estas funciones nativas temporalmente:
const mostrarToast = (msg, tipo = "ok") => {
    if (tipo === "error") alert(`Error: ${msg}`);
    else alert(msg);
};
const confirmarAccion = (msg) => confirm(msg);
const abrirConsulta = (producto) => {
    alert(`Consulta sobre: ${producto.nombre}\n\nContacta a la academia para más información.`);
};

const INFO_SECCION = {
    "Academias": {
        tema: "theme-academias",
        etiqueta: "FORMACIÓN Y ENTRENAMIENTO",
        subtitulo: "Entrenamiento técnico y táctico en cancha reglamentaria con instructores certificados."
    },
    "Aerobicos": {
        tema: "theme-aerobicos",
        etiqueta: "ACONDICIONAMIENTO Y SALUD",
        subtitulo: "Sesiones grupales de resistencia, cardio y movilidad física en horarios flexibles."
    },
    "Basquet": {
        tema: "theme-basquet",
        etiqueta: "EQUIPAMIENTO DE CANCHA",
        subtitulo: "Balones oficiales N° 7 y accesorios reglamentarios para interiores y exteriores."
    },
    "Articulos deportivos": {
        tema: "theme-articulos",
        etiqueta: "INDUMENTARIA TÉCNICA",
        subtitulo: "Guantes, vendas y protecciones reforzadas de alta absorción para entrenamiento diario."
    },
    "Armas de Fuego": {
        tema: "theme-tactical",
        etiqueta: "DIVISIÓN REGULADA • NORMATIVA VIGENTE",
        subtitulo: "Equipamiento regulado para defensa autorizada y tiro deportivo bajo licencia SUCAMEC."
    }
};

const productosPrueba = [
    {
        id: "demo-1",
        esDemo: true,
        nombre: "Academia de Básquet Juvenil y Adultos",
        descripcion: "Entrenamiento técnico y táctico en cancha reglamentaria. Horarios flexibles.",
        categoria: "Academias",
        precio: 120.00,
        estado: "activo",
        imagen: "assets/academia-basquet.jpg"
    },
    {
        id: "demo-2",
        esDemo: true,
        nombre: "Clases de Aeróbicos y Acondicionamiento",
        descripcion: "Sesiones grupales de cardio, resistencia y movilidad con instructores certificados.",
        categoria: "Aerobicos",
        precio: 65.00,
        estado: "activo",
        imagen: "assets/seccion-aerobicos.jpg"
    },
    {
        id: "demo-3",
        esDemo: true,
        nombre: "Pistola Semiautomática 9mm (Uso Autorizado)",
        descripcion: "Venta exclusiva con licencia SUCAMEC vigente. Incluye maletín y 2 cacerinas.",
        categoria: "Armas de Fuego",
        precio: 2450.00,
        estado: "activo",
        imagen: "assets/defensa.jpg"
    },
    {
        id: "demo-4",
        esDemo: true,
        nombre: "Kit de Guantes y Vendas de Entrenamiento",
        descripcion: "Material sintético reforzado de alta absorción para sparring y saco.",
        categoria: "Articulos deportivos",
        precio: 89.90,
        estado: "activo",
        imagen: "assets/guantes.png"
    },
    {
        id: "demo-5",
        esDemo: true,
        nombre: "Balón de Básquet Oficial N° 7",
        descripcion: "Cubierta de cuero compuesto de alto agarre para interiores y exteriores.",
        categoria: "Basquet",
        precio: 95.00,
        estado: "activo",
        imagen: "assets/balon.jpg"
    }
];

let catalogoBase = [];
let seccionActiva = "Academias";
let modoDemo = false;
let callbackEditarProducto = null;

export function registrarCallbackEditar(fn) {
    callbackEditarProducto = fn;
}

export function establecerSeccionActiva(categoria) {
    seccionActiva = categoria;
    actualizarAtmosferaSeccion();
    refrescarVistaProductos();
}

function normalizar(texto = "") {
    return texto.toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function perteneceASeccion(categoriaProducto, categoriaPestana) {
    const prod = normalizar(categoriaProducto);
    const tab = normalizar(categoriaPestana);

    if (prod === tab) return true;
    if (tab === "academias" && prod.startsWith("academia")) return true;
    if (tab === "aerobicos" && prod.startsWith("aerobic")) return true;
    if (tab === "basquet" && (prod.includes("basquet") || prod.includes("basket"))) return true;
    if (tab === "articulos deportivos" && prod.startsWith("articulo")) return true;
    if (tab === "armas de fuego" && (prod.startsWith("arma") || prod.includes("defensa"))) return true;

    return false;
}

function actualizarAtmosferaSeccion() {
    const stage = document.getElementById("bloquePrincipal");
    const avisoNormativo = document.getElementById("avisoNormativo");
    const subtitulo = document.getElementById("subtituloSeccion");
    const etiqueta = document.getElementById("etiquetaSeccion");

    const info = INFO_SECCION[seccionActiva] || INFO_SECCION["Academias"];
    const esTactica = normalizar(seccionActiva) === "armas de fuego";

    if (stage) {
        stage.classList.remove(
            "theme-academias",
            "theme-aerobicos",
            "theme-basquet",
            "theme-articulos",
            "theme-tactical"
        );
        stage.classList.add(info.tema);
    }

    if (etiqueta) etiqueta.textContent = info.etiqueta;
    if (subtitulo) subtitulo.textContent = info.subtitulo;

    if (avisoNormativo) {
        avisoNormativo.classList.toggle("hidden", !esTactica);
    }
}

export function refrescarVistaProductos() {
    const textoBusqueda = normalizar(document.getElementById("inputBusqueda")?.value.trim() || "");
    const criterioOrden = document.getElementById("ordenarPor")?.value || "relevancia";

    let lista = catalogoBase.filter((prod) => {
        if (textoBusqueda) {
            const nombre = normalizar(prod.nombre);
            const desc = normalizar(prod.descripcion);
            const cat = normalizar(prod.categoria);
            return nombre.includes(textoBusqueda) || desc.includes(textoBusqueda) || cat.includes(textoBusqueda);
        }
        return perteneceASeccion(prod.categoria, seccionActiva);
    });

    if (criterioOrden === "precio-asc") {
        lista.sort((a, b) => Number(a.precio) - Number(b.precio));
    } else if (criterioOrden === "precio-desc") {
        lista.sort((a, b) => Number(b.precio) - Number(a.precio));
    } else if (criterioOrden === "nombre-asc") {
        lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    }

    actualizarEstadoBusqueda(textoBusqueda, lista.length);
    mostrarProductos(lista);
}

function esRegulado(producto) {
    return perteneceASeccion(producto.categoria, "Armas de Fuego");
}

function actualizarEstadoBusqueda(texto, cantidad) {
    const buscando = Boolean(texto);
    document.querySelectorAll(".tab-btn").forEach((btn) => {
        const activa = !buscando && btn.dataset.cat === seccionActiva;
        btn.classList.toggle("active", activa);
        btn.setAttribute("aria-selected", String(activa));
    });

    if (!buscando) {
        actualizarAtmosferaSeccion();
        return;
    }

    const etiqueta = document.getElementById("etiquetaSeccion");
    const subtitulo = document.getElementById("subtituloSeccion");
    if (etiqueta) etiqueta.textContent = "RESULTADOS DE BÚSQUEDA";
    if (subtitulo) subtitulo.textContent = `${cantidad} resultado(s) en todas las secciones.`;
    document.getElementById("avisoNormativo")?.classList.add("hidden");
}

export function mostrarProductos(lista) {
    const grid = document.getElementById("gridSeccionActiva");
    if (!grid) return;
    
    grid.replaceChildren();

    if (lista.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "grid-empty";
        vacio.textContent = "Aún no hay publicaciones en esta sección.";
        grid.appendChild(vacio);
        return;
    }

    const admin = esAdmin() && !modoDemo;

    lista.forEach((producto) => {
        const disponible = (producto.estado || "activo").toLowerCase() === "activo";
        const esItemBase = Boolean(producto.esDemo);

        const card = document.createElement("article");
        card.className = "editorial-card";

        const media = document.createElement("div");
        media.className = "editorial-media";

        const crearFallback = () => {
            const fb = document.createElement("div");
            fb.className = "media-fallback";
            fb.textContent = producto.nombre;
            return fb;
        };

        if (producto.imagen) {
            const img = document.createElement("img");
            img.src = producto.imagen;
            img.alt = producto.nombre;
            img.addEventListener("error", () => {
                img.remove();
                media.appendChild(crearFallback());
            });
            media.appendChild(img);
        } else {
            media.appendChild(crearFallback());
        }

        const metaBadge = document.createElement("span");
        metaBadge.className = "editorial-meta-badge";
        metaBadge.textContent = disponible
            ? `S/ ${Number(producto.precio).toFixed(2)}`
            : `Agotado • S/ ${Number(producto.precio).toFixed(2)}`;

        const titulo = document.createElement("h2");
        titulo.className = "editorial-title";
        titulo.textContent = producto.nombre;

        const desc = document.createElement("p");
        desc.className = "editorial-desc";
        desc.textContent = producto.descripcion || "";

        const actions = document.createElement("div");
        actions.className = "editorial-actions";

        const btnAgregar = document.createElement("button");
        btnAgregar.type = "button";
        btnAgregar.className = "btn-editorial-action";
        const regulado = esRegulado(producto);
        btnAgregar.textContent = !disponible
            ? "No disponible"
            : regulado ? "Consultar disponibilidad" : "Agregar al carrito";
        btnAgregar.disabled = !disponible;
        btnAgregar.addEventListener("click", () => {
            if (regulado) {
                abrirConsulta(producto);
            } else if (!obtenerUsuarioActual()) {
                mostrarToast("Inicia sesión para agregar productos al carrito.", "error");
                abrirModal("modalLogin");
            } else {
                agregarAlCarrito(producto);
                mostrarToast(`Agregado al carrito: ${producto.nombre}`, "ok");
            }
        });

        actions.appendChild(btnAgregar);

        if (admin && !esItemBase) {
            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.className = "btn-editorial-admin";
            btnEditar.textContent = "Editar";
            btnEditar.addEventListener("click", () => {
                if (callbackEditarProducto) callbackEditarProducto(producto);
            });

            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "btn-editorial-admin danger";
            btnEliminar.textContent = "Eliminar";
            btnEliminar.addEventListener("click", async () => {
                if (!(await confirmarAccion(`¿Eliminar "${producto.nombre}"?`))) return;
                try {
                    await eliminarProducto(producto.id);
                    await cargarProductos();
                } catch (error) {
                    mostrarToast(error.message, "error");
                }
            });

            actions.append(btnEditar, btnEliminar);
        }

        card.append(media, metaBadge, titulo, desc, actions);
        grid.appendChild(card);
    });
}

export async function cargarProductos() {
    try {
        const respuesta = await obtenerProductos();
        const delServidor = Array.isArray(respuesta) ? respuesta : (respuesta.data ?? []);
        modoDemo = false;

        // Mantiene siempre los productos base y añade encima/después todo lo publicado en el servidor
    catalogoBase = delServidor;    
} catch {
        catalogoBase = [...productosPrueba];
        modoDemo = true;
    }
    actualizarAtmosferaSeccion();
    refrescarVistaProductos();
}