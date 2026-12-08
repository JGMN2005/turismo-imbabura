// Configuración de la autenticación (se lee del archivo .env)
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

// Si no hay un secreto largo, el servidor no arranca: un secreto débil permitiría falsificar tokens.
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    'Falta JWT_SECRET en el archivo .env (mínimo 32 caracteres).\n' +
      'Genera uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
  process.exit(1);
}

module.exports = {
  JWT_SECRET,
  // Duración del token temporal. Ejemplos: 15m, 1h, 8h
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h'
};
