// Funciones y constantes pequeñas que usan varias páginas.

// Dirección del backend (Integrante 2). Si cambia el puerto, se cambia solo aquí.
export const API_URL = "http://localhost:3000";

export const MENSAJE_SERVIDOR_APAGADO =
  "No se pudo conectar con el servidor. Verifica que el backend esté encendido en " +
  API_URL +
  " e inténtalo de nuevo.";

// Opciones del campo "tipo" (valor que se envía a la API y texto que ve el usuario)
export const TIPOS = [
  { valor: "lago", etiqueta: "Lago" },
  { valor: "cascada", etiqueta: "Cascada" },
  { valor: "mercado", etiqueta: "Mercado" },
  { valor: "montana", etiqueta: "Montaña" },
];

// Convierte "montana" en "Montaña" para mostrarlo en pantalla
export function nombreTipo(tipo) {
  const encontrado = TIPOS.find((t) => t.valor === tipo);
  return encontrado ? encontrado.etiqueta : tipo;
}

// Texto claro de cupos (no depende solo del color)
export function textoCupos(cupos) {
  const n = Number(cupos);
  if (n === 0) return "Sin cupos disponibles";
  if (n === 1) return "Queda 1 cupo";
  return "Quedan " + n + " cupos";
}

// Fecha de hoy con formato AAAA-MM-DD (el mismo que usa <input type="date">)
export function fechaHoy() {
  return new Date().toLocaleDateString("en-CA");
}

// Convierte "2026-12-10" en "10/12/2026" para mostrarlo en pantalla
export function fechaLegible(iso) {
  const [anio, mes, dia] = String(iso).split("-");
  return dia + "/" + mes + "/" + anio;
}

// Revisa que el correo tenga la forma algo@dominio.ext
export function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

// Lee el mensaje de error que devuelve la API (por ejemplo { error: "..." })
export async function leerErrorApi(respuesta, textoPorDefecto) {
  try {
    const datos = await respuesta.json();
    return datos.error || datos.mensaje || datos.message || textoPorDefecto;
  } catch {
    return textoPorDefecto;
  }
}
