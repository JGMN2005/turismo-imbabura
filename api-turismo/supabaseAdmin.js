// Cliente de Supabase con la clave de servicio (service_role / secret key).
// Solo se usa para la tabla "usuarios", que tiene RLS activado y sin políticas:
// así nadie puede leer los hashes de contraseñas usando la clave pública (anon).
// ¡Nunca pongas esta clave en el frontend ni la subas a Git!
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_KEY;

if (!serviceKey) {
  console.error(
    'Falta SUPABASE_SERVICE_KEY en el archivo .env.\n' +
      'La encuentras en Supabase → Project Settings → API (clave "service_role" o "secret").'
  );
  process.exit(1);
}

module.exports = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});
