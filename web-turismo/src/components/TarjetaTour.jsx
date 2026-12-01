import { Link } from "react-router-dom";
import { nombreTipo, textoCupos } from "../utilidades.js";

// Tarjeta de un tour. Recibe el objeto "tour" por props.
// El <div> exterior es la columna de la cuadrícula de Bootstrap.
function TarjetaTour({ tour }) {
  const hayCupos = Number(tour.cupos) > 0;

  return (
    <div className="col-12 col-md-6 col-lg-4">
      <article className="card h-100">
        {tour.imagen_url && (
          <img
            src={tour.imagen_url}
            alt={tour.imagen_alt}
            className="card-img-top tarjeta-imagen"
            loading="lazy"
          />
        )}
        <div className="card-body d-flex flex-column">
          <h2 className="h5 card-title">{tour.nombre}</h2>
          <p className="mb-1">
            <strong>Cantón:</strong> {tour.canton}
          </p>
          <p className="mb-1">
            <strong>Tipo:</strong> {nombreTipo(tour.tipo)}
          </p>
          <p className="mb-2">
            <strong>Precio:</strong> ${tour.precio} por persona
          </p>
          <p className="mb-3">
            <span className={"badge " + (hayCupos ? "text-bg-success" : "text-bg-danger")}>
              {textoCupos(tour.cupos)}
            </span>
          </p>
          <Link to={"/tour/" + tour.id} className="btn btn-primary mt-auto">
            Ver detalle<span className="visually-hidden"> de {tour.nombre}</span>
          </Link>
        </div>
      </article>
    </div>
  );
}

export default TarjetaTour;
