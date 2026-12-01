import { Link } from "react-router-dom";

// Se muestra cuando la URL no coincide con ninguna ruta (path="*")
function NoEncontrada() {
  return (
    <section>
      <h1 className="mb-3">Página no encontrada</h1>
      <p>La dirección que buscas no existe o fue movida.</p>
      <Link to="/" className="btn btn-primary">
        Volver al inicio
      </Link>
    </section>
  );
}

export default NoEncontrada;
