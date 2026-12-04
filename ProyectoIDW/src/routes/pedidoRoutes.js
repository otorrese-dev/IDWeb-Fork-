import { Router } from 'express';
import pedidoControllers from '../controllers/pedidoControllers.js';

const router = Router();

function requiereSesion(req, res, next) {
    const usuario = req.session?.usuario || req.session?.user || req.user;
    if (!usuario) {
        return res.status(401).json({
            ok: false,
            message: 'Debes iniciar sesión para realizar o consultar pedidos'
        });
    }
    req.usuarioAutenticado = usuario;
    next();
}

router.get('/mios', requiereSesion, pedidoControllers.misPedidos);
router.post('/', requiereSesion, pedidoControllers.crearPedido);

export default router;