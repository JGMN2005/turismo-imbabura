// Cargar variables de entorno desde el archivo .env
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Leer la URL y la clave de Supabase desde las variables de entorno
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Inicializar el cliente de Supabase
const supabase = createClient(supabaseUrl, supabaseKey);

// Exportar la conexión para usarla en index.js
module.exports = supabase;
