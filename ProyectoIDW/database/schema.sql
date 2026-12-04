-- ==========================================
-- 1. CREACIÓN DE TABLAS (PostgreSQL)
-- ==========================================

CREATE TABLE IF NOT EXISTS categoria (
    id_categoria  SERIAL PRIMARY KEY,
    nombre        TEXT NOT NULL UNIQUE,
    descripcion   TEXT
);

CREATE TABLE IF NOT EXISTS profesor (
    id_profesor   SERIAL PRIMARY KEY,
    nombre        TEXT NOT NULL,
    apellido      TEXT NOT NULL,
    especialidad  TEXT NOT NULL,
    email         TEXT UNIQUE,
    telefono      TEXT
);

CREATE TABLE IF NOT EXISTS catalogo (
    id_catalogo     SERIAL PRIMARY KEY,
    nombre          TEXT NOT NULL,
    descripcion     TEXT NOT NULL,
    precio          NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
    stock           INTEGER NOT NULL DEFAULT 10 CHECK (stock >= 0),
    estado          TEXT NOT NULL DEFAULT 'activo'
                    CHECK (estado IN ('activo', 'inactivo')),
    imagen          TEXT,
    id_categoria    INTEGER NOT NULL REFERENCES categoria (id_categoria)
                    ON UPDATE CASCADE ON DELETE RESTRICT,
    id_profesor     INTEGER REFERENCES profesor (id_profesor)
                    ON UPDATE CASCADE ON DELETE SET NULL,
    fecha_creacion  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuario (
    id_usuario      SERIAL PRIMARY KEY,
    nombre          TEXT NOT NULL,
    apellido        TEXT,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    rol             TEXT NOT NULL DEFAULT 'user'
                    CHECK (rol IN ('admin', 'user')),
    fecha_registro  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para evitar duplicados por mayúsculas/minúsculas (reemplazo de COLLATE NOCASE)
CREATE UNIQUE INDEX IF NOT EXISTS idx_categoria_nombre_lower ON categoria (LOWER(nombre));
CREATE UNIQUE INDEX IF NOT EXISTS idx_usuario_email_lower ON usuario (LOWER(email));

-- Tablas para el flujo de Carrito / Compras y Reservas
CREATE TABLE IF NOT EXISTS pedido (
    id_pedido      SERIAL PRIMARY KEY,
    id_usuario     INTEGER NOT NULL REFERENCES usuario (id_usuario)
                   ON UPDATE CASCADE ON DELETE CASCADE,
    total          NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    estado         TEXT NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente', 'confirmado', 'cancelado')),
    fecha_pedido   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
    id_detalle       SERIAL PRIMARY KEY,
    id_pedido        INTEGER NOT NULL REFERENCES pedido (id_pedido)
                     ON UPDATE CASCADE ON DELETE CASCADE,
    id_catalogo      INTEGER NOT NULL REFERENCES catalogo (id_catalogo)
                     ON UPDATE CASCADE ON DELETE RESTRICT,
    cantidad         INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    precio_unitario  NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0)
);

-- Índices de rendimiento
CREATE INDEX IF NOT EXISTS idx_catalogo_categoria    ON catalogo (id_categoria);
CREATE INDEX IF NOT EXISTS idx_catalogo_profesor     ON catalogo (id_profesor);
CREATE INDEX IF NOT EXISTS idx_catalogo_estado       ON catalogo (estado);
CREATE INDEX IF NOT EXISTS idx_pedido_usuario        ON pedido (id_usuario);
CREATE INDEX IF NOT EXISTS idx_detalle_pedido_id     ON detalle_pedido (id_pedido);