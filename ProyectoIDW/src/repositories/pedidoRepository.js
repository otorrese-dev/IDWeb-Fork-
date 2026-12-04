import pool from '../config/database.js';

function crearError(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}

export async function crearPedidoConDetalle(idUsuario, items) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Crear cabecera del pedido
        const { rows: pedidoRows } = await client.query(
            `INSERT INTO pedido (id_usuario, total, estado)
             VALUES ($1, 0, 'confirmado')
             RETURNING id_pedido, id_usuario, estado, fecha_pedido`,
            [Number(idUsuario)]
        );
        const pedido = pedidoRows[0];
        let totalCalculado = 0;

        // Descontar stock atómicamente e insertar cada detalle
        for (const item of items) {
            const idCatalogo = Number(item.id);
            const cantidad = Number(item.cantidad);

            if (!Number.isInteger(idCatalogo) || idCatalogo <= 0) {
                throw crearError(`El producto "${item.nombre || item.id}" no es un ítem válido de la base de datos`, 400);
            }
            if (!Number.isInteger(cantidad) || cantidad <= 0) {
                throw crearError('La cantidad debe ser un número entero mayor a 0', 400);
            }

            // Los productos regulados (Armas de Fuego) no se compran en línea: la interfaz ya lo
            // indica, aquí se hace cumplir también en el servidor
            const { rows: regulados } = await client.query(
                `SELECT 1
                 FROM catalogo c
                 INNER JOIN categoria cat ON cat.id_categoria = c.id_categoria
                 WHERE c.id_catalogo = $1
                   AND (LOWER(cat.nombre) LIKE 'arma%' OR LOWER(cat.nombre) LIKE '%defensa%')`,
                [idCatalogo]
            );
            if (regulados.length > 0) {
                throw crearError('Este producto regulado no se compra en línea. Requiere licencia SUCAMEC y verificación presencial', 403);
            }

            const { rows: prodRows } = await client.query(
                `UPDATE catalogo
                 SET stock = stock - $1,
                     estado = CASE WHEN stock - $1 = 0 THEN 'inactivo' ELSE estado END
                 WHERE id_catalogo = $2 AND estado = 'activo' AND stock >= $1
                 RETURNING nombre, precio, stock`,
                [cantidad, idCatalogo]
            );

            if (prodRows.length === 0) {
                throw crearError(`Stock insuficiente o producto agotado (ID ${idCatalogo})`, 409);
            }

            const precioUnitario = Number(prodRows[0].precio);
            totalCalculado += precioUnitario * cantidad;

            await client.query(
                `INSERT INTO detalle_pedido (id_pedido, id_catalogo, cantidad, precio_unitario)
                 VALUES ($1, $2, $3, $4)`,
                [pedido.id_pedido, idCatalogo, cantidad, precioUnitario]
            );
        }

        // Actualizar el total real calculado en el servidor
        await client.query(
            `UPDATE pedido SET total = $1 WHERE id_pedido = $2`,
            [totalCalculado, pedido.id_pedido]
        );

        await client.query('COMMIT');
        return {
            ...pedido,
            total: totalCalculado
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function listarPedidosPorUsuario(idUsuario) {
    const { rows } = await pool.query(
        `SELECT p.id_pedido,
                p.total,
                p.estado,
                p.fecha_pedido,
                json_agg(
                    json_build_object(
                        'id_catalogo', dp.id_catalogo,
                        'nombre', c.nombre,
                        'cantidad', dp.cantidad,
                        'precio_unitario', dp.precio_unitario
                    )
                ) AS items
         FROM pedido p
         INNER JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido
         INNER JOIN catalogo c ON c.id_catalogo = dp.id_catalogo
         WHERE p.id_usuario = $1
         GROUP BY p.id_pedido
         ORDER BY p.fecha_pedido DESC`,
        [Number(idUsuario)]
    );
    return rows;
}

export default {
    crearPedidoConDetalle,
    listarPedidosPorUsuario
};