import { Link, NavLink } from "react-router-dom";

// Encabezado visible en todas las páginas.
// NavLink agrega solo la clase "active" (y aria-current="page") al enlace de la página actual.
function Encabezado() {
  return (
    <header className="bg-light border-bottom">
      <div className="container py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <Link to="/" className="fs-5 fw-bold text-decoration-none">
          Turismo en Imbabura
        </Link>
        <nav aria-label="Menú principal">
          <ul className="nav nav-pills">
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
            <li className="nav-item">
              <NavLink to="/nuevo" className="nav-link">
                Registrar tour
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Encabezado;
