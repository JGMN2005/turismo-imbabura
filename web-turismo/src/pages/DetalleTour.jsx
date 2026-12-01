import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, nombreTipo, textoCupos } from "../utilidades.js";

// Detalle de un tour. El id viene de la URL: /tour/:id
function DetalleTour() {
  const { id } = useParams();
  const [tour, setTour] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Cada vez que cambia el id, se vuelve a pedir el tour
  useEffect(() => {
    async function cargarTour() {
      setCargando(true);
      setError("");
      try {
        const respuesta = await fetch(API_URL + "/tours/" + id);
        if (respuesta.status === 404) {
          setError("No encontramos ese tour. Puede que ya no exista.");
        } else if (!respuesta.ok) {
          setError("El servidor no pudo entregar el tour. Inténtalo más tarde.");
        } else {
          setTour(await respuesta.json());
        }
      } catch {
        setError(MENSAJE_SERVIDOR_APAGADO);
      }
      setCargando(false);
    }
    cargarTour();
  }, [id]);

  if (cargando) {
    return <p role="status">Cargando...</p>;
  }

  if (error) {
    return (
      <>
        <h1 className="h3 mb-3">No se pudo mostrar el tour</h1>
        <AlertaMensaje tipo="danger" texto={error} />
        <Link to="/tours" className="btn btn-primary">
          Volver a los tours
        </Link>
      </>
    );
  }

  const hayCupos = Number(tour.cupos) > 0;

  return (
    <article>
      <h1 className="mb-3">{tour.nombre}</h1>

      <div className="row g-4">
        {tour.imagen_url && (
          <div className="col-12 col-lg-6">
            <img
              src={tour.imagen_url}
              alt={tour.imagen_alt}
              className="img-fluid rounded detalle-imagen"
            />
          </div>
        )}

        <div className="col-12 col-lg">
          <section aria-labelledby="titulo-info">
            <h2 id="titulo-info" className="h4">
              Información del tour
            </h2>
            <p>{tour.descripcion}</p>
            <ul className="list-unstyled">
              <li>
                <strong>Cantón:</strong> {tour.canton}
              </li>
              <li>
                <strong>Tipo:</strong> {nombreTipo(tour.tipo)}
              </li>
              <li>
                <strong>Precio:</strong> ${tour.precio} por persona
              </li>
              <li>
                <strong>Cupos:</strong>{" "}
                <span className={"badge " + (hayCupos ? "text-bg-success" : "text-bg-danger")}>
                  {textoCupos(tour.cupos)}
                </span>
              </li>
            </ul>
          </section>

          <section aria-labelledby="titulo-reservar">
            <h2 id="titulo-reservar" className="h4">
              ¿Quieres ir?
            </h2>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              {hayCupos ? (
                <Link to={"/reserva/" + tour.id} className="btn btn-primary btn-lg">
                  Reservar tour
                </Link>
              ) : (
                <>
                  <button type="button" className="btn btn-primary btn-lg" disabled>
                    Reservar tour
                  </button>
                  <span>Sin cupos disponibles</span>
                </>
              )}
              <Link to="/tours" className="btn btn-outline-secondary btn-lg">
                Volver a los tours
              </Link>
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}

export default DetalleTour;
