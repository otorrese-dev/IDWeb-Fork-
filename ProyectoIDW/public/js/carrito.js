// public/js/carrito.js
import { obtenerUsuarioActual } from "./auth.js";
import { crearPedido } from "./api.js";
import { cargarProductos } from "./productos.js";
import { mostrarToast } from "./ui.js";
import { abrirModal, cerrarModal } from "./formularios.js";

const STORAGE_CART = "sporttactico_carrito";
// Imagen del QR de Yape (guárdala en public/assets con este nombre)
const RUTA_QR_YAPE = "assets/yape-qr.png";

function leerCarrito() {
    try {
        const datos = JSON.parse(localStorage.getItem(STORAGE_CART));
        if (!Array.isArray(datos)) return [];
        // Descarta entradas manipuladas o corruptas en localStorage
        return datos
            .filter((i) => i && typeof i.nombre === "string"
                && Number.isFinite(Number(i.precio))
                && Number.isInteger(i.cantidad) && i.cantidad > 0)
            .map((i) => ({ ...i, precio: Number(i.precio) }));
    } catch {
        return [];
    }
}

function guardarCarrito(items) {
    try {
        localStorage.setItem(STORAGE_CART, JSON.stringify(items));
    } catch {
        mostrarToast("No se pudo guardar el carrito en este navegador.", "error");
    }
}

export function agregarAlCarrito(producto) {
    const carrito = leerCarrito();
    const existente = carrito.find((item) => item.id === producto.id && item.nombre === producto.nombre);
    const stockMax = Number(producto.stock ?? 0);

    if (existente) {
        if (existente.cantidad >= stockMax) {
            mostrarToast(`Stock máximo alcanzado (${stockMax}).`, "error");
            return;
        }
        existente.cantidad += 1;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            stock: stockMax,
            cantidad: 1
        });
    }
    guardarCarrito(carrito);
    renderizarCarrito();
}

function cambiarCantidad(index, delta) {
    const carrito = leerCarrito();
    if (!carrito[index]) return;

    if (delta > 0 && carrito[index].stock !== undefined && carrito[index].cantidad >= carrito[index].stock) {
        mostrarToast(`Stock máximo alcanzado (${carrito[index].stock}).`, "error");
        return;
    }

    carrito[index].cantidad += delta;
    if (carrito[index].cantidad <= 0) {
        carrito.splice(index, 1);
    }
    guardarCarrito(carrito);
    renderizarCarrito();
}

export function renderizarCarrito() {
    const carrito = leerCarrito();
    const contador = document.getElementById("contadorCarrito");
    const lista = document.getElementById("listaCarrito");
    const totalEl = document.getElementById("totalCarrito");
    
    const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    const totalMonto = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    
    if (contador) contador.textContent = totalItems;
    if (totalEl) totalEl.textContent = `S/ ${totalMonto.toFixed(2)}`;
    if (!lista) return;
    
    lista.replaceChildren();
    
    if (carrito.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "cart-empty";
        vacio.textContent = "Tu carrito está vacío.";
        lista.appendChild(vacio);
        return;
    }

    carrito.forEach((item, index) => {
        const fila = document.createElement("div");
        fila.className = "cart-item";
        
        const info = document.createElement("div");
        info.className = "cart-item-info";
        
        const titulo = document.createElement("h4");
        titulo.textContent = item.nombre;
        
        const subtotal = document.createElement("span");
        subtotal.textContent = `S/ ${item.precio.toFixed(2)} c/u`;
        
        info.append(titulo, subtotal);
        
        const controles = document.createElement("div");
        controles.className = "cart-qty-controls";
        
        const btnMenos = document.createElement("button");
        btnMenos.type = "button";
        btnMenos.textContent = "-";
        btnMenos.addEventListener("click", () => cambiarCantidad(index, -1));
        
        const cantidad = document.createElement("span");
        cantidad.textContent = item.cantidad;
        
        const btnMas = document.createElement("button");
        btnMas.type = "button";
        btnMas.textContent = "+";
        btnMas.addEventListener("click", () => cambiarCantidad(index, 1));
        
        controles.append(btnMenos, cantidad, btnMas);
        fila.append(info, controles);
        lista.appendChild(fila);
    });
}

// Muestra el QR de Yape; si la imagen todavía no existe, deja un aviso en su lugar
function mostrarQrYape() {
    const contenedor = document.getElementById("qrYape");
    if (!contenedor) return;

    contenedor.replaceChildren();
    const img = document.createElement("img");
    img.src = RUTA_QR_YAPE;
    img.alt = "Código QR de Yape";
    img.addEventListener("error", () => {
        img.remove();
        const aviso = document.createElement("p");
        aviso.className = "yape-qr-vacio";
        aviso.textContent = `Falta la imagen del QR (${RUTA_QR_YAPE})`;
        contenedor.appendChild(aviso);
    });
    contenedor.appendChild(img);
}

// Abre la ventana de pago con el monto total del carrito
function abrirPagoYape(carrito) {
    const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    const monto = document.getElementById("montoYape");
    if (monto) monto.textContent = `S/ ${total.toFixed(2)}`;
    mostrarQrYape();
    abrirModal("modalYape");
}

export function inicializarCarrito(abrirModalLoginFn) {
    const drawer = document.getElementById("drawerCarrito");
    const btnAbrir = document.getElementById("btnAbrirCarrito");
    const btnCerrar = document.getElementById("btnCerrarCarrito");
    const btnVaciar = document.getElementById("btnVaciarCarrito");
    const btnFinalizar = document.getElementById("btnFinalizarCompra");
    const btnPagoYape = document.getElementById("btnConfirmarPagoYape");
    
    const abrir = () => drawer?.classList.remove("hidden");
    const cerrar = () => drawer?.classList.add("hidden");
    
    btnAbrir?.addEventListener("click", abrir);
    btnCerrar?.addEventListener("click", cerrar);
    drawer?.addEventListener("click", (e) => {
        if (e.target === drawer) cerrar();
    });
    
    btnVaciar?.addEventListener("click", () => {
        guardarCarrito([]);
        renderizarCarrito();
    });
    
    btnFinalizar?.addEventListener("click", () => {
        const carrito = leerCarrito();
        if (carrito.length === 0) {
            mostrarToast("Agrega al menos un ítem al carrito antes de confirmar.", "error");
            return;
        }
        
        const usuario = obtenerUsuarioActual();
        if (!usuario) {
            cerrar();
            if (abrirModalLoginFn) abrirModalLoginFn();
            return;
        }

        abrirPagoYape(carrito);
    });

    // La reserva se registra cuando la persona indica que ya pagó con Yape
    btnPagoYape?.addEventListener("click", async () => {
        const carrito = leerCarrito();
        const usuario = obtenerUsuarioActual();
        if (carrito.length === 0 || !usuario) {
            cerrarModal("modalYape");
            return;
        }

        btnPagoYape.disabled = true;
        try {
            const respuesta = await crearPedido(carrito);
            const pedido = respuesta.data ?? respuesta;

            mostrarToast(`¡Reserva confirmada para ${usuario.nombre}! Total: S/ ${Number(pedido.total).toFixed(2)}`, "ok");
            guardarCarrito([]);
            renderizarCarrito();
            cerrarModal("modalYape");
            cerrar();
            await cargarProductos(); // Recarga el catálogo para actualizar el stock
        } catch (error) {
            cerrarModal("modalYape");
            mostrarToast(error.message || "No se pudo confirmar la reserva.", "error");
        } finally {
            btnPagoYape.disabled = false;
        }
    });
    
    renderizarCarrito();
}