-- ==========================================================
-- SCRIPT SQL PARA SUPABASE - DÍAS OCUPADOS POR TOUR
-- Ejecutar en Supabase → SQL Editor, DESPUÉS de database_auth.sql
-- ==========================================================

-- Un tour solo admite UNA reserva (un grupo) por día.
-- El backend ya lo revisa antes de guardar; este índice lo garantiza también en la base de datos,
-- por si dos personas intentan reservar el mismo día exactamente al mismo tiempo.
CREATE UNIQUE INDEX IF NOT EXISTS reservas_tour_fecha_unico ON reservas (tour_id, fecha);

-- Si el comando falla porque ya existen reservas repetidas (mismo tour y misma fecha),
-- por ejemplo de tus pruebas, búscalas con:
--   SELECT tour_id, fecha, COUNT(*) FROM reservas GROUP BY tour_id, fecha HAVING COUNT(*) > 1;
-- Borra o cambia de fecha las repetidas y vuelve a ejecutar este script.
