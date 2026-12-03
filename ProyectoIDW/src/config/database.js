import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_PROYECTO = path.resolve(__dirname, '..', '..');
const RUTA_SCHEMA = path.join(RAIZ_PROYECTO, 'database', 'schema.sql');
const RUTA_SEED = path.join(RAIZ_PROYECTO, 'database', 'seed.sql');
const RUTA_DB_POR_DEFECTO = path.join(RAIZ_PROYECTO, 'database', 'academia.db');

let db = null;

export function obtenerRutaDB() {
    const ruta = process.env.DB_PATH || RUTA_DB_POR_DEFECTO;
    if (ruta === ':memory:') return ruta;
    return path.isAbsolute(ruta) ? ruta : path.resolve(RAIZ_PROYECTO, ruta);
}

export function initDatabase() {
    if (db) return db;

    try {
        const ruta = obtenerRutaDB();
        if (ruta !== ':memory:') {
            mkdirSync(path.dirname(ruta), { recursive: true });
        }

        db = new DatabaseSync(ruta);
        db.exec('PRAGMA foreign_keys = ON;');

        if (!existsSync(RUTA_SCHEMA)) {
            throw new Error(`No se encontró el archivo ${RUTA_SCHEMA}`);
        }
        db.exec(readFileSync(RUTA_SCHEMA, 'utf8'));

        const { total } = db.prepare('SELECT COUNT(*) AS total FROM categoria').get();
        if (total === 0 && existsSync(RUTA_SEED)) {
            db.exec(readFileSync(RUTA_SEED, 'utf8'));
        }

        return db;
    } catch (error) {
        console.error('Error al inicializar la base de datos:', error);
        db = null;
        throw error;
    }
}

export function getDb() {
    return db ?? initDatabase();
}

export function closeDatabase() {
    if (db) {
        db.close();
        db = null;
    }
}

export default {
    initDatabase,
    getDb,
    closeDatabase,
    obtenerRutaDB
};
