// Crea (o actualiza) un usuario administrador del personal de la agencia.
// Uso:   node scripts/crear-admin.js
// Si el correo ya existe, se le cambia la contraseña y se le deja el rol "admin".
const readline = require('readline');
const bcrypt = require('bcryptjs');
const supabaseAdmin = require('../supabaseAdmin');

// Una sola interfaz de lectura para todas las preguntas
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY)
});
const lineas = rl[Symbol.asyncIterator]();

// Mientras rl.oculto sea true, lo que se escribe no se muestra en pantalla (para la contraseña)
rl._writeToOutput = (texto) => {
  if (!rl.oculto) rl.output.write(texto);
};

async function preguntar(texto, { oculto = false } = {}) {
  rl.oculto = false;
  rl.setPrompt(texto);
  rl.prompt();
  rl.oculto = oculto;
  const { value } = await lineas.next();
  rl.oculto = false;
  if (oculto && process.stdin.isTTY) process.stdout.write('\n');
  return value ?? '';
}

async function main() {
  const nombre = (await preguntar('Nombre completo: ')).trim();
  const correo = (await preguntar('Correo: ')).trim().toLowerCase();
  const password = await preguntar('Contraseña (mínimo 8 caracteres): ', { oculto: true });

  if (nombre.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error('Nombre o correo no válidos.');
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('La contraseña debe tener entre 8 y 72 caracteres.');
  }

  const password_hash = await bcrypt.hash(password, 12);

  const { error } = await supabaseAdmin
    .from('usuarios')
    .upsert([{ nombre, correo, password_hash, rol: 'admin' }], { onConflict: 'correo' });

  if (error) throw new Error(error.message);
  console.log(`Listo: ${correo} ahora es administrador.`);
}

main()
  .catch((err) => {
    console.error('No se pudo crear el administrador:', err.message);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
