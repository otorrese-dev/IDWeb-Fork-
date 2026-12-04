import pool from '../config/database.js';

// CONSULTAS SQL PREDEFINIDAS
const SQL_SELECT_BASE = `
    SELECT c.id_catalogo AS id,
           c.nombre,
           c.descripcion,
           cat.nombre AS categoria,
           c.precio,
           c.stock,
           c.estado,
           c.imagen,
           c.id_profesor,
           TRIM(p.nombre || ' ' || p.apellido) AS profesor
    FROM catalogo c
    INNER JOIN categoria cat ON cat.id_categoria = c.id_categoria
    LEFT JOIN profesor p ON p.id_profesor = c.id_profesor`;

const SQL_BUSCAR_CATEGORIA = `SELECT id_categoria FROM categoria WHERE LOWER(nombre) = LOWER($1)`;
const SQL_CREAR_CATEGORIA = `INSERT INTO categoria (nombre) VALUES ($1) RETURNING id_categoria`;

const SQL_INSERTAR = `
    INSERT INTO catalogo (nombre, descripcion, precio, stock, estado, imagen, id_categoria, id_profesor)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id_catalogo`;

const SQL_ACTUALIZAR = `
    UPDATE catalogo
    SET nombre = $1, descripcion = $2, precio = $3, stock = $4, estado = $5,
        imagen = $6, id_categoria = $7, id_profesor = $8
    WHERE id_catalogo = $9`;

const SQL_ELIMINAR = `DELETE FROM catalogo WHERE id_catalogo = $1`;

const SQL_LISTAR_CATEGORIAS = `
    SELECT id_categoria AS id, nombre, descripcion
    FROM categoria
    ORDER BY nombre`;

/** Estadísticas agrupadas por categoría: total de ítems, activos y precio promedio */
const SQL_RESUMEN_POR_CATEGORIA = `
    SELECT cat.nombre AS categoria,
           COUNT(c.id_catalogo)::int AS total,
           COALESCE(SUM(CASE WHEN c.estado = 'activo' THEN 1 ELSE 0 END), 0)::int AS activos,
           COALESCE(ROUND(AVG(c.precio), 2), 0)::float AS "precioPromedio"
    FROM categoria cat
    LEFT JOIN catalogo c ON c.id_categoria = cat.id_categoria
    GROUP BY cat.id_categoria, cat.nombre
    ORDER BY cat.nombre`;

// CONFIGURACIÓN Y CONSTANTES
const ORDENES = {
    'precio-asc': 'c.precio ASC',
    'precio-desc': 'c.precio DESC',
    'nombre-asc': 'LOWER(c.nombre) ASC'
};

const ESTADOS_VALIDOS = ['activo', 'inactivo'];

// FUNCIONES AUXILIARES Y VALIDACIÓN

function crearError(mensaje, statusCode) {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
}

// Convierte NUMERIC de pg (string) a número JS para mantener compatibilidad con el frontend
function normalizarFila(fila) {
    if (!fila) return null;
    return {
        ...fila,
        precio: Number(fila.precio)
    };
}

// Ejecuta operaciones dentro de una transacción de PostgreSQL
async function enTransaccion(operacion) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const resultado = await operacion(client);
        await client.query('COMMIT');
        return resultado;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

function normalizarEstado(estado) {
    const valor = String(estado ?? 'activo').trim().toLowerCase();
    if (!ESTADOS_VALIDOS.includes(valor)) {
        throw crearError("El estado debe ser 'activo' o 'inactivo'", 400);
    }
    return valor;
}

function textoOpcional(valor) {
    if (valor === undefined || valor === null) return null;
    const texto = String(valor).trim();
    return texto === '' ? null : texto;
}

async function obtenerOCrearCategoria(client, nombre) {
    const limpio = String(nombre ?? '').trim();
    if (!limpio) throw crearError('La categoría es obligatoria', 400);

    const existente = await client.query(SQL_BUSCAR_CATEGORIA, [limpio]);
    if (existente.rows.length > 0) return existente.rows[0].id_categoria;

    const creada = await client.query(SQL_CREAR_CATEGORIA, [limpio]);
    return creada.rows[0].id_categoria;
}

// Traduce códigos de error estándar de PostgreSQL a respuestas HTTP claras
function traducirErrorSQL(error, contexto) {
    if (error?.code === '23503') {
        return contexto === 'eliminar'
            ? crearError('No se puede eliminar: el elemento tiene pedidos asociados', 409)
            : crearError('El profesor o la categoría indicados no existen', 400);
    }
    if (error?.code === '23514') {
        return crearError('Datos inválidos: el precio y el stock no pueden ser negativos', 400);
    }
    return error;
}

// OPERACIONES CRUD Y CONSULTAS DEL CATÁLOGO

async function listar(filtros = {}) {
    const condiciones = [];
    const parametros = [];

    if (filtros.categoria) {
        parametros.push(String(filtros.categoria).trim());
        condiciones.push(`LOWER(cat.nombre) = LOWER($${parametros.length})`);
    }
    if (filtros.estado) {
        parametros.push(String(filtros.estado).trim().toLowerCase());
        condiciones.push(`c.estado = $${parametros.length}`);
    }
    if (filtros.busqueda) {
        parametros.push(`%${String(filtros.busqueda).trim()}%`);
        const idx = parametros.length;
        condiciones.push(`(c.nombre ILIKE $${idx} OR c.descripcion ILIKE $${idx})`);
    }
    if (filtros.precioMin !== undefined && filtros.precioMin !== '' && !Number.isNaN(Number(filtros.precioMin))) {
        parametros.push(Number(filtros.precioMin));
        condiciones.push(`c.precio >= $${parametros.length}`);
    }
    if (filtros.precioMax !== undefined && filtros.precioMax !== '' && !Number.isNaN(Number(filtros.precioMax))) {
        parametros.push(Number(filtros.precioMax));
        condiciones.push(`c.precio <= $${parametros.length}`);
    }

    const where = condiciones.length ? ` WHERE ${condiciones.join(' AND ')}` : '';
    const orden = ORDENES[filtros.orden] || 'c.id_catalogo ASC';

    const { rows } = await pool.query(`${SQL_SELECT_BASE}${where} ORDER BY ${orden}`, parametros);
    return rows.map(normalizarFila);
}

async function obtenerPorId(id) {
    const { rows } = await pool.query(`${SQL_SELECT_BASE} WHERE c.id_catalogo = $1`, [Number(id)]);
    return normalizarFila(rows[0]);
}

async function crear(datos) {
    try {
        const nuevoId = await enTransaccion(async (client) => {
            const idCategoria = await obtenerOCrearCategoria(client, datos.categoria);
            const stock = datos.stock !== undefined ? Number(datos.stock) : 10;

            const { rows } = await client.query(SQL_INSERTAR, [
                String(datos.nombre ?? '').trim(),
                String(datos.descripcion ?? '').trim(),
                Number(datos.precio),
                stock,
                normalizarEstado(datos.estado),
                textoOpcional(datos.imagen),
                idCategoria,
                datos.id_profesor ? Number(datos.id_profesor) : null
            ]);
            return rows[0].id_catalogo;
        });
        return await obtenerPorId(nuevoId);
    } catch (error) {
        throw traducirErrorSQL(error, 'crear');
    }
}

async function actualizar(id, datos) {
    const actual = await obtenerPorId(id);
    if (!actual) return null;

    try {
        await enTransaccion(async (client) => {
            const idCategoria = await obtenerOCrearCategoria(client, datos.categoria ?? actual.categoria);
            const idProfesor = datos.id_profesor !== undefined ? datos.id_profesor : actual.id_profesor;
            const stock = datos.stock !== undefined ? Number(datos.stock) : actual.stock;

            await client.query(SQL_ACTUALIZAR, [
                String(datos.nombre ?? actual.nombre).trim(),
                String(datos.descripcion ?? actual.descripcion).trim(),
                Number(datos.precio ?? actual.precio),
                stock,
                normalizarEstado(datos.estado ?? actual.estado),
                datos.imagen !== undefined ? textoOpcional(datos.imagen) : actual.imagen,
                idCategoria,
                idProfesor ? Number(idProfesor) : null,
                Number(id)
            ]);
        });
        return await obtenerPorId(id);
    } catch (error) {
        throw traducirErrorSQL(error, 'actualizar');
    }
}

async function eliminar(id) {
    try {
        const resultado = await pool.query(SQL_ELIMINAR, [Number(id)]);
        return resultado.rowCount > 0;
    } catch (error) {
        throw traducirErrorSQL(error, 'eliminar');
    }
}

async function listarCategorias() {
    const { rows } = await pool.query(SQL_LISTAR_CATEGORIAS);
    return rows;
}

async function resumenPorCategoria() {
    const { rows } = await pool.query(SQL_RESUMEN_POR_CATEGORIA);
    return rows;
}

export default {
    listar,
    obtenerPorId,
    crear,
    actualizar,
    eliminar,
    listarCategorias,
    resumenPorCategoria
};