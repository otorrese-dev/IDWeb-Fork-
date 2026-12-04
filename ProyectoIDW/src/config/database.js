import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

// SSL activado por defecto (necesario en Supabase, Neon, Render, etc.).
// Para una base local sin SSL pon DB_SSL en false en el .env
const usarSSL = process.env.DB_SSL !== 'false';

// Acepta una URL completa (DATABASE_URL, común en hostings) o las variables sueltas
export const pool = new Pool({
    ...(process.env.DATABASE_URL
        ? { connectionString: process.env.DATABASE_URL }
        : {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        }),
    ssl: usarSSL ? { rejectUnauthorized: false } : false,
    max: Number(process.env.DB_POOL_MAX) || 10
});

// Evita que un error en una conexión inactiva tumbe todo el proceso
pool.on('error', (err) => {
    console.error('Error inesperado en el pool de PostgreSQL:', err.message);
});

export default pool;