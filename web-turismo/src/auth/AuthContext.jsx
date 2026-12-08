import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Guarda la sesión (token + datos del usuario) para que siga abierta al recargar la página.
// El token es temporal: el backend lo hace expirar (por defecto, 1 hora).
const CLAVE_SESION = "turismo_sesion";
const MENSAJE_EXPIRADA = "Tu sesión expiró. Inicia sesión de nuevo.";

const AuthContext = createContext(null);

// Lee el momento en que vence el token (en milisegundos). El token es: cabecera.contenido.firma
// Aquí solo leemos el contenido para saber cuándo cerrar la sesión; quien valida de verdad es el backend.
function leerExpiracion(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)).exp * 1000;
  } catch {
    return 0;
  }
}

// Devuelve la sesión guardada si todavía no venció; si no, la borra y devuelve null
function leerSesionGuardada() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));
    if (guardada && guardada.token && guardada.usuario && leerExpiracion(guardada.token) > Date.now()) {
      return guardada;
    }
    localStorage.removeItem(CLAVE_SESION);
  } catch {
    // el navegador puede bloquear el almacenamiento: en ese caso no hay sesión guardada
  }
  return null;
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesionGuardada); // { token, usuario } o null
  const [aviso, setAviso] = useState(""); // mensaje para la pantalla de login (por ejemplo "tu sesión expiró")

  const iniciarSesion = useCallback((token, usuario) => {
    const nueva = { token, usuario };
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
    } catch {
      // si no se puede guardar, la sesión dura solo mientras la pestaña esté abierta
    }
    setAviso("");
    setSesion(nueva);
  }, []);

  const cerrarSesion = useCallback((motivo = "") => {
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      // nada que borrar
    }
    setAviso(typeof motivo === "string" ? motivo : "");
    setSesion(null);
  }, []);

  // Cierra la sesión sola cuando el token vence
  useEffect(() => {
    if (!sesion) return undefined;
    const restante = leerExpiracion(sesion.token) - Date.now();
    if (restante <= 0) {
      cerrarSesion(MENSAJE_EXPIRADA);
      return undefined;
    }
    // Los temporizadores se pausan si el equipo se suspende, por eso también revisamos al volver a la pestaña.
    const temporizador = setTimeout(() => cerrarSesion(MENSAJE_EXPIRADA), Math.min(restante, 2147483647));
    function alVolver() {
      if (leerExpiracion(sesion.token) <= Date.now()) cerrarSesion(MENSAJE_EXPIRADA);
    }
    window.addEventListener("focus", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener("focus", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [sesion, cerrarSesion]);

  // Si se inicia o cierra sesión en otra pestaña, esta se entera
  useEffect(() => {
    function alCambiarAlmacenamiento(evento) {
      if (evento.key === CLAVE_SESION) setSesion(leerSesionGuardada());
    }
    window.addEventListener("storage", alCambiarAlmacenamiento);
    return () => window.removeEventListener("storage", alCambiarAlmacenamiento);
  }, []);

  // Igual que fetch, pero agrega el token. Si el backend responde 401, la sesión ya no sirve y se cierra.
  const fetchAuth = useCallback(
    async (url, opciones = {}) => {
      const headers = { ...(opciones.headers || {}) };
      if (sesion) headers.Authorization = "Bearer " + sesion.token;
      const respuesta = await fetch(url, { ...opciones, headers });
      if (respuesta.status === 401 && sesion) cerrarSesion(MENSAJE_EXPIRADA);
      return respuesta;
    },
    [sesion, cerrarSesion]
  );

  const valor = useMemo(
    () => ({
      usuario: sesion ? sesion.usuario : null,
      esAdmin: Boolean(sesion && sesion.usuario.rol === "admin"),
      aviso,
      iniciarSesion,
      cerrarSesion,
      fetchAuth,
    }),
    [sesion, aviso, iniciarSesion, cerrarSesion, fetchAuth]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// Uso:  const { usuario, esAdmin, fetchAuth } = useAuth();
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return contexto;
}
