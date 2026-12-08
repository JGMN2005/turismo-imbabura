import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import AlertaMensaje from "./AlertaMensaje.jsx";

// Envuelve una página que necesita sesión.
//   <RutaProtegida>                  -> cualquier usuario con sesión
//   <RutaProtegida rol="admin">      -> solo el personal de la agencia
// Si no hay sesión, manda a /login y, al entrar, regresa a la página que se quería abrir.
function RutaProtegida({ rol, children }) {
  const { usuario } = useAuth();
  const ubicacion = useLocation();

  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ desde: ubicacion.pathname, aviso: "Inicia sesión para continuar." }}
      />
    );
  }

  if (rol && usuario.rol !== rol) {
    return (
      <>
        <h1 className="h3 mb-3">Acceso restringido</h1>
        <AlertaMensaje tipo="danger" texto="Esta página es solo para el personal de la agencia." />
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </>
    );
  }

  return children;
}

export default RutaProtegida;
