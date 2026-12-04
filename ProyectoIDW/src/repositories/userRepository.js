import pool from '../config/database.js';

const SQL_BUSCAR_POR_EMAIL = `
    SELECT id_usuario AS id,
           nombre,
           apellido,
           email,
           password_hash AS password,
           rol
    FROM usuario
    WHERE LOWER(email) = LOWER($1)`;

const SQL_CREAR_USUARIO = `
    INSERT INTO usuario (nombre, apellido, email, password_hash, rol)
    VALUES ($1, $2, $3, $4, 'user')
    RETURNING id_usuario AS id,
              nombre,
              apellido,
              email,
              password_hash AS password,
              rol`;

// Busca un usuario registrado por su correo electrónico (insensible a mayúsculas)
async function findUserByEmail(email) {
    try {
        const limpio = String(email ?? '').trim();
        const { rows } = await pool.query(SQL_BUSCAR_POR_EMAIL, [limpio]);
        return rows[0] || null;
    } catch (error) {
        console.error('Error al buscar el usuario por correo:', error);
        throw error;
    }
}

// Crea y guarda un nuevo usuario en Supabase con rol 'user' por defecto
async function createUser(username, lastname, correo, hashedPassword) {
    try {
        const nombre = String(username ?? '').trim();
        const apellido = lastname ? String(lastname).trim() : null;
        const email = String(correo ?? '').trim().toLowerCase();

        const { rows } = await pool.query(SQL_CREAR_USUARIO, [
            nombre,
            apellido,
            email,
            hashedPassword
        ]);
        return rows[0];
    } catch (error) {
        if (error?.code === '23505') {
            const duplicado = new Error('El correo electrónico ya está registrado');
            duplicado.statusCode = 409;
            throw duplicado;
        }
        console.error('Error al crear el usuario:', error);
        throw error;
    }
}

export default {
    findUserByEmail,
    createUser
};