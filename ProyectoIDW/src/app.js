import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pool from './config/database.js';
import catalogoRoutes from './routes/catalogoRoutes.js';
import authRoutes from './routes/authRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();
const esProduccion = process.env.NODE_ENV === 'production';

// En producción es obligatorio un secreto propio para firmar las sesiones
if (esProduccion && !process.env.SESSION_SECRET) {
  throw new Error('Falta la variable de entorno SESSION_SECRET');
}

// Necesario para proxies reversos como Vercel
app.set('trust proxy', 1);

// Cabeceras de seguridad (CSP permite solo lo que usa el frontend: Google Fonts e imágenes)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: esProduccion ? [] : null
    }
  }
}));

// Configuración de CORS para permitir peticiones con cookies desde el frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5500',
  credentials: true
}));

// Parseo del cuerpo de las peticiones en formato JSON (con tamaño máximo)
app.use(express.json({ limit: '20kb' }));

// Sesiones guardadas en PostgreSQL (la memoria del servidor no sirve en la nube:
// se pierde al reiniciar y no funciona con varias instancias ni en Vercel)
const PgStore = connectPgSimple(session);

app.use(session({
  store: new PgStore({
  pool,
  tableName: 'session',
  createTableIfMissing: true
}),
  secret: process.env.SESSION_SECRET || 'secreto_por_defecto',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: esProduccion,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 // Un día
  }
}));

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, '..', 'public')));

// Límites de peticiones: general para la API y estricto para login/registro (fuerza bruta)
const limitadorApi = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes, intenta más tarde' }
});
const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Demasiados intentos, espera unos minutos' }
});
app.use('/api', limitadorApi);
app.use(['/api/auth/login', '/api/auth/registro'], limitadorAuth);

// Comprobación de salud (útil para el hosting)
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ success: true, message: 'OK' });
  } catch {
    res.status(503).json({ success: false, message: 'Base de datos no disponible' });
  }
});

// Rutas principales de la API
app.use('/api/auth', authRoutes);
app.use('/api/catalogo', catalogoRoutes);
app.use('/api/pedidos', pedidoRoutes);

// Manejo de rutas inexistentes y errores globales
app.use(notFoundHandler);
app.use(errorHandler);

export default app;