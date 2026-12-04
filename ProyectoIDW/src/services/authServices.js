import userRepository from '../repositories/userRepository.js';
import bcrypt from 'bcryptjs';

// Hash de relleno: se compara igualmente cuando el correo no existe para que la
// respuesta tarde lo mismo y no se pueda averiguar qué correos están registrados
const HASH_RELLENO = '$2b$10$h/aa9DeWta4QkG43yNmDz.RBvTzVfVHY0Fg3WhRSZA6d4SMRvWtte';

// Registra un nuevo usuario validando que el correo no exista y encriptando la contraseña
async function registerService(username, lastname, correo, password) {
    try {
        const existingUser = await userRepository.findUserByEmail(correo);
        if (existingUser) {
            const duplicado = new Error('El correo ya está registrado');
            duplicado.statusCode = 409;
            throw duplicado;
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await userRepository.createUser(username, lastname, correo, hashedPassword);
        const { password: _, ...userSinPassword } = user;
        return userSinPassword;
    } catch (error) {
        console.error('Error en registerService:', error);
        throw error;
    }
}

// Verifica credenciales y devuelve los datos del usuario sin su contraseña
async function loginService(correo, password) {
    try {
        const user = await userRepository.findUserByEmail(correo);
        const isPasswordValid = await bcrypt.compare(password, user ? user.password : HASH_RELLENO);
        if (!user || !isPasswordValid) {
            const credenciales = new Error('Correo o contraseña incorrectos');
            credenciales.statusCode = 401;
            throw credenciales;
        }

        const { password: _, ...userSinPassword } = user;
        return userSinPassword;
    } catch (error) {
        console.error('Error en loginService:', error);
        throw error;
    }
}

// Obtiene el usuario almacenado en la sesión actual
async function getUser(session) {
    try {
        if (!session?.user) {
            throw new Error('No hay usuario en la sesión');
        }
        return session.user;
    } catch (error) {
        console.error('Error en getUser:', error);
        throw error;
    }
}

// Destruye la sesión activa en el servidor
async function logoutService(req) {
    try {
        await new Promise((resolve, reject) => {
            req.session.destroy((err) => (err ? reject(err) : resolve()));
        });
    } catch (error) {
        console.error('Error en logoutService:', error);
        throw error;
    }
}

export default {
    registerService,
    loginService,
    getUser,
    logoutService
};