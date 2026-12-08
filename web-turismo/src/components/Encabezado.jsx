import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

// Encabezado visible en todas las páginas.
// NavLink agrega solo la clase "active" (y aria-current="page") al enlace de la página actual.
function Encabezado() {
  const { usuario, esAdmin, cerrarSesion } = useAuth();
  const navegar = useNavigate();

  function salir() {
    cerrarSesion();
    navegar("/");
  }

  return (
    <header className="bg-light border-bottom">
      <div className="container py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <Link to="/" className="fs-5 fw-bold text-decoration-none">
          Turismo en Imbabura
        </Link>
        <nav aria-label="Menú principal">
          <ul className="nav nav-pills align-items-center">
            <li className="nav-item">
              <NavLink to="/" end className="nav-link">
                Inicio
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/tours" className="nav-link">
                Tours
              </NavLink>
            </li>
            {esAdmin && (
              <>
                <li className="nav-item">
                  <NavLink to="/nuevo" className="nav-link">
                    Registrar tour
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/reservas-stock" className="nav-link">
                    Reservas y stock
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/historial-login" className="nav-link">
                    Historial de accesos
                  </NavLink>
                </li>
              </>
            )}
            {usuario ? (
              <>
                <li className="nav-item px-2">Hola, {usuario.nombre.split(" ")[0]}</li>
                <li className="nav-item">
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={salir}>
                    Cerrar sesión
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <NavLink to="/login" className="nav-link">
                    Iniciar sesión
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/registro" className="nav-link">
                    Crear cuenta
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Encabezado;
