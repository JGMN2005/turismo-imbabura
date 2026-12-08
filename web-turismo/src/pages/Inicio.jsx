import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

// Página de inicio: presentación de la agencia y accesos rápidos.
function Inicio() {
  const { esAdmin } = useAuth(); // el botón "Registrar tour" es solo para el personal (admin)

  return (
    <>
      <section className="p-4 p-md-5 mb-4 bg-light rounded-3">
        <h1 className="display-5 fw-bold">Descubre Imbabura con turismo comunitario</h1>
        <p className="fs-5">
          Somos una agencia comunitaria de Ibarra. Organizamos tours a lagunas, cascadas,
          mercados y montañas de la provincia, junto a las comunidades que cuidan estos
          lugares. Consulta los tours, revisa los cupos disponibles y reserva en línea.
        </p>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/tours" className="btn btn-primary btn-lg">
            Ver tours
          </Link>
          {esAdmin && (
            <Link to="/nuevo" className="btn btn-outline-primary btn-lg">
              Registrar tour
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="titulo-destinos">
        <h2 id="titulo-destinos" className="h3 mb-3">
          Algunos destinos de Imbabura
        </h2>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <h3 className="h5">Laguna de Yahuarcocha</h3>
            <p>Un lago cercano a Ibarra, ideal para caminar y pasear en familia.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Laguna de Cuicocha</h3>
            <p>Una laguna dentro de un cráter, en el cantón Cotacachi, con islotes en el centro.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Cascada de Peguche</h3>
            <p>Una caída de agua rodeada de bosque, cerca de Otavalo.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Mercado de Otavalo</h3>
            <p>Un mercado de artesanías y tejidos, famoso en todo el país.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Inicio;
