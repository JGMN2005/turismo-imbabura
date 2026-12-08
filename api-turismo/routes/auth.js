const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const supabaseAdmin = require('../supabaseAdmin');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { requiereAuth, requiereRol } = require('../middleware/auth');

const router = express.Router();

const COSTO_BCRYPT = 12;
const correoRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash de mentira para comparar cuando el correo no existe: así la respuesta tarda lo mismo
// y nadie puede averiguar qué correos están registrados.
const HASH_FALSO = bcrypt.hashSync('contrasena-falsa-para-igualar-tiempos', COSTO_BCRYPT);

// Máximo 20 intentos cada 15 minutos por IP (frena ataques de fuerza bruta)
const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' }
});

// Crea el token temporal. Dentro viaja el id (sub), el nombre y el rol; expira según JWT_EXPIRES_IN.
function crearToken(usuario) {
  return jwt.sign({ nombre: usuario.nombre, rol: usuario.rol }, JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(usuario.id),
    expiresIn: JWT_EXPIRES_IN
  });
}

// Datos del usuario que sí se pueden enviar al frontend (nunca el password_hash)
function usuarioPublico(u) {
  return { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol };
}

// Guarda un intento de login (correcto o fallido) en la tabla registro_login.
// Nunca se guarda la contraseña. Si falla el guardado solo se anota en consola:
// el login del usuario no debe romperse por culpa del historial.
async function registrarAcceso(req, { usuario_id = null, correo, exito, motivo }) {
  try {
    const { error } = await supabaseAdmin.from('registro_login').insert([
      {
        usuario_id,
        correo: String(correo).slice(0, 254),
        exito,
        motivo,
        ip: req.ip || null,
        user_agent: String(req.headers['user-agent'] || '').slice(0, 255) || null
      }
    ]);
    if (error) console.error('No se pudo guardar el registro de login:', error.message);
  } catch (err) {
    console.error('No se pudo guardar el registro de login:', err.message);
  }
}

// ==========================================
// POST /auth/registro - Crear cuenta de turista
// ==========================================
router.post('/registro', limitador, async (req, res) => {
  try {
    const { nombre, correo, password } = req.body || {};
    const nombreLimpio = String(nombre ?? '').trim();
    const correoLimpio = String(correo ?? '').trim().toLowerCase();
    const clave = typeof password === 'string' ? password : '';

    if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
      return res.status(400).json({ error: 'El nombre debe tener entre 2 y 100 caracteres.' });
    }
    if (!correoRegex.test(correoLimpio) || correoLimpio.length > 254) {
      return res.status(400).json({ error: 'El correo no es válido.' });
    }
    // bcrypt solo usa los primeros 72 bytes de la contraseña
    if (clave.length < 8 || Buffer.byteLength(clave, 'utf8') > 72) {
      return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
    }

    const password_hash = await bcrypt.hash(clave, COSTO_BCRYPT);

    // El rol NUNCA se lee del body: toda cuenta creada desde la web es "turista".
    const { data, error } = await supabaseAdmin
      .from('usuarios')
      .insert([{ nombre: nombreLimpio, correo: correoLimpio, password_hash, rol: 'turista' }])
      .select('id, nombre, correo, rol')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Ese correo ya está registrado.' });
      }
      console.error('Error al registrar usuario:', error.message);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    return res.status(201).json({ token: crearToken(data), usuario: usuarioPublico(data) });
  } catch (err) {
    console.error('Error en /auth/registro:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// POST /auth/login - Iniciar sesión y recibir el token temporal
// ==========================================
router.post('/login', limitador, async (req, res) => {
  try {
    const { correo, password } = req.body || {};
    const correoLimpio = String(correo ?? '').trim().toLowerCase();
    const clave = typeof password === 'string' ? password : '';

    if (!correoLimpio || !clave) {
      return res.status(400).json({ error: 'Escribe tu correo y tu contraseña.' });
    }

    const { data: usuario, error } = await supabaseAdmin
      .from('usuarios')
      .select('id, nombre, correo, rol, password_hash')
      .eq('correo', correoLimpio)
      .maybeSingle();

    if (error) {
      console.error('Error al buscar usuario:', error.message);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    const coincide = await bcrypt.compare(clave, usuario ? usuario.password_hash : HASH_FALSO);

    // Mismo mensaje si el correo no existe o la contraseña está mal
    // (el motivo exacto solo queda en el historial, que ve únicamente el admin)
    if (!usuario || !coincide) {
      registrarAcceso(req, {
        usuario_id: usuario ? usuario.id : null,
        correo: correoLimpio,
        exito: false,
        motivo: usuario ? 'Contraseña incorrecta' : 'Correo no registrado'
      });
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }

    registrarAcceso(req, {
      usuario_id: usuario.id,
      correo: correoLimpio,
      exito: true,
      motivo: 'Inicio de sesión correcto'
    });
    return res.status(200).json({ token: crearToken(usuario), usuario: usuarioPublico(usuario) });
  } catch (err) {
    console.error('Error en /auth/login:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// GET /auth/me - Devuelve el usuario dueño del token (sirve para comprobar que la sesión sigue activa)
// ==========================================
router.get('/me', requiereAuth, async (req, res) => {
  try {
    const { data: usuario, error } = await supabaseAdmin
      .from('usuarios')
      .select('id, nombre, correo, rol')
      .eq('id', req.usuario.id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
    if (!usuario) {
      return res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
    }
    return res.status(200).json({ usuario: usuarioPublico(usuario) });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// GET /auth/registros - Historial de inicios de sesión (solo administradores)
//   ?exito=true | ?exito=false   filtra por resultado
//   ?limite=100                  cuántos devolver (1 a 500, los más recientes primero)
// ==========================================
router.get('/registros', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 100, 1), 500);

    let consulta = supabaseAdmin
      .from('registro_login')
      .select('id, usuario_id, correo, exito, motivo, ip, user_agent, creado_en')
      .order('creado_en', { ascending: false })
      .limit(limite);

    if (req.query.exito === 'true') consulta = consulta.eq('exito', true);
    if (req.query.exito === 'false') consulta = consulta.eq('exito', false);

    const { data, error } = await consulta;
    if (error) {
      console.error('Error al leer registro_login:', error.message);
      return res.status(500).json({ error: 'No se pudo leer el historial. ¿Ejecutaste database_registro_login.sql en Supabase?' });
    }
    return res.status(200).json(data);
  } catch (err) {
    console.error('Error en /auth/registros:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
