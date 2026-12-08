-- ==========================================================
-- SCRIPT SQL PARA SUPABASE - LOGIN (tabla usuarios)
-- Ejecutar en Supabase → SQL Editor, DESPUÉS de database.sql
-- ==========================================================

-- 1. Tabla de usuarios (turistas y personal de la agencia)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE CHECK (correo = lower(correo)),
    password_hash TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'turista' CHECK (rol IN ('turista', 'admin')),
    created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Seguridad: RLS activado y SIN políticas.
-- Así la clave pública (anon) no puede leer ni modificar esta tabla.
-- Solo el backend puede usarla, con la clave de servicio (SUPABASE_SERVICE_KEY).
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- 3. Cada reserva queda ligada al usuario que la hizo
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id);
