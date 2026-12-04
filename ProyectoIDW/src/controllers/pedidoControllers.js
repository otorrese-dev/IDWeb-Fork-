import pedidoServices from '../services/pedidoServices.js';

export async function crearPedido(req, res, next) {
    try {
        const usuario = req.session?.usuario || req.session?.user || req.user;
        const idUsuario = usuario?.id ?? usuario?.id_usuario;

        const pedido = await pedidoServices.procesarCompra(idUsuario, req.body?.items);
        res.status(201).json({
            ok: true,
            message: 'Compra registrada correctamente',
            data: pedido
        });
    } catch (error) {
        next(error);
    }
}

export async function misPedidos(req, res, next) {
    try {
        const usuario = req.session?.usuario || req.session?.user || req.user;
        const idUsuario = usuario?.id ?? usuario?.id_usuario;

        if (!idUsuario) {
            return res.status(401).json({ ok: false, message: 'No autenticado' });
        }

        const pedidos = await pedidoServices.obtenerHistorialUsuario(idUsuario);
        res.json({ ok: true, data: pedidos });
    } catch (error) {
        next(error);
    }
}

export default {
    crearPedido,
    misPedidos
};