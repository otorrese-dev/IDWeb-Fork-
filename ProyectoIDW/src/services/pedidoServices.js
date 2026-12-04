import pedidoRepository from '../repositories/pedidoRepository.js';

export async function procesarCompra(idUsuario, items) {
    if (!idUsuario) {
        const err = new Error('Debes iniciar sesión para confirmar una compra');
        err.statusCode = 401;
        throw err;
    }
    if (!Array.isArray(items) || items.length === 0) {
        const err = new Error('El carrito está vacío');
        err.statusCode = 400;
        throw err;
    }
    if (items.length > 50 || items.some((i) => !i || typeof i !== 'object')) {
        const err = new Error('El carrito tiene demasiados ítems o un formato no válido');
        err.statusCode = 400;
        throw err;
    }
    return await pedidoRepository.crearPedidoConDetalle(idUsuario, items);
}

export async function obtenerHistorialUsuario(idUsuario) {
    return await pedidoRepository.listarPedidosPorUsuario(idUsuario);
}

export default {
    procesarCompra,
    obtenerHistorialUsuario
};