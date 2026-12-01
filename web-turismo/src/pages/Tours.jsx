import { useState, useEffect } from "react";
import TarjetaTour from "../components/TarjetaTour.jsx";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO } from "../utilidades.js";

// Lista de tours con buscador. Los datos vienen de la API (fetch).
function Tours() {
  const [tours, setTours] = useState([]); // tours que se muestran
  const [cargando, setCargando] = useState(true); // true mientras llegan los datos
  const [error, setError] = useState(""); // mensaje si algo falla
  const [texto, setTexto] = useState(""); // lo que se escribe en el buscador
  const [buscado, setBuscado] = useState(""); // la última búsqueda enviada

  // Pide los tours a la API. Si "busqueda" tiene texto, agrega ?buscar=texto
  async function cargarTours(busqueda) {
    setCargando(true);
    setError("");
    try {
      let url = API_URL + "/tours";
      if (busqueda) {
        url = url + "?buscar=" + encodeURIComponent(busqueda);
      }
      const respuesta = await fetch(url);
      if (!respuesta.ok) {
        throw new Error("Respuesta con error");
      }
      const datos = await respuesta.json();
      setTours(datos);
      setBuscado(busqueda);
    } catch {
      setError(MENSAJE_SERVIDOR_APAGADO);
      setTours([]);
    }
    setCargando(false);
  }

  // Se ejecuta una sola vez, al abrir la página: carga todos los tours
  useEffect(() => {
    cargarTours("");
  }, []);

  function manejarBusqueda(evento) {
    evento.preventDefault(); // evita que el formulario recargue la página
    cargarTours(texto.trim());
  }

  function verTodos() {
    setTexto("");
    cargarTours("");
  }

  return (
    <>
      <h1 className="mb-3">Tours disponibles</h1>

      <form onSubmit={manejarBusqueda} role="search" className="row g-2 mb-4">
        <div className="col-12 col-md">
          <label htmlFor="buscar" className="form-label">
            Buscar por nombre o cantón
          </label>
          <input
            id="buscar"
            name="buscar"
            type="search"
            className="form-control"
            placeholder="Ejemplo: Cuicocha u Otavalo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <div className="col-12 col-md-auto d-flex gap-2 align-items-end">
          <button type="submit" className="btn btn-primary">
            Buscar tours
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={verTodos}>
            Ver todos
          </button>
        </div>
      </form>

      {cargando && <p role="status">Cargando...</p>}

      {error && <AlertaMensaje tipo="danger" texto={error} />}

      {!cargando && !error && tours.length === 0 && (
        <p role="status">
          {buscado
            ? "No se encontraron tours para «" + buscado + "». Prueba con otro nombre o cantón."
            : "Todavía no hay tours registrados."}
        </p>
      )}

      {!cargando && !error && tours.length > 0 && (
        <section aria-label="Lista de tours">
          <div className="row g-4">
            {tours.map((tour) => (
              <TarjetaTour key={tour.id} tour={tour} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default Tours;
