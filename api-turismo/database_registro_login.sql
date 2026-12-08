-- ==========================================================
-- SCRIPT SQL PARA SUPABASE - HISTORIAL DE INICIOS DE SESIÓN
-- Ejecutar en Supabase → SQL Editor, DESPUÉS de database_auth.sql
-- ==========================================================

CREATE TABLE IF NOT EXISTS registro_login (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, -- vacío si el correo no existe
    correo TEXT NOT NULL,           -- correo que se escribió en el login
    exito BOOLEAN NOT NULL,         -- true = entró, false = intento fallido
    motivo TEXT,                    -- 'Inicio de sesión correcto', 'Contraseña incorrecta', 'Correo no registrado'
    ip TEXT,
    user_agent TEXT,                -- navegador y sistema desde donde se intentó
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS registro_login_creado_en_idx ON registro_login (creado_en DESC);

-- Igual que "usuarios": RLS activado y SIN políticas.
-- Solo el backend (clave de servicio) puede leer o escribir aquí.
ALTER TABLE registro_login ENABLE ROW LEVEL SECURITY;
