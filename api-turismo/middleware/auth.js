const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

// Exige un token válido en la cabecera:  Authorization: Bearer <token>
// Si todo está bien, deja los datos del usuario en req.usuario.
function requiereAuth(req, res, next) {
  const coincidencia = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');

  if (!coincidencia) {
    return res.status(401).json({ error: 'Debes iniciar sesión.', codigo: 'NO_AUTENTICADO' });
  }

  try {
    // Solo aceptamos HS256: evita tokens firmados con otro algoritmo (por ejemplo "none").
    const payload = jwt.verify(coincidencia[1], JWT_SECRET, { algorithms: ['HS256'] });
    req.usuario = { id: Number(payload.sub), nombre: payload.nombre, rol: payload.rol };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res
        .status(401)
        .json({ error: 'Tu sesión expiró. Inicia sesión de nuevo.', codigo: 'TOKEN_EXPIRADO' });
    }
    return res
      .status(401)
      .json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
  }
}

// Exige que el usuario (ya autenticado) tenga uno de los roles indicados. Va después de requiereAuth.
function requiereRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res
        .status(403)
        .json({ error: 'No tienes permiso para realizar esta acción.', codigo: 'SIN_PERMISO' });
    }
    return next();
  };
}

module.exports = { requiereAuth, requiereRol };
