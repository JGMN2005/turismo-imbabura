import { Routes, Route } from "react-router-dom";
import Encabezado from "./components/Encabezado.jsx";
import PiePagina from "./components/PiePagina.jsx";
import Inicio from "./pages/Inicio.jsx";
import Tours from "./pages/Tours.jsx";
import DetalleTour from "./pages/DetalleTour.jsx";
import Reserva from "./pages/Reserva.jsx";
import NuevoTour from "./pages/NuevoTour.jsx";
import NoEncontrada from "./pages/NoEncontrada.jsx";

// Estructura fija de todas las páginas: encabezado arriba, contenido en el medio, pie abajo.
// Solo cambia lo que está dentro de <Routes> según la URL.
function App() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#contenido" className="visually-hidden-focusable">
        Saltar al contenido principal
      </a>
      <Encabezado />
      <main id="contenido" tabIndex="-1" className="container py-4 flex-grow-1">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/tours" element={<Tours />} />
          <Route path="/tour/:id" element={<DetalleTour />} />
          <Route path="/reserva/:id" element={<Reserva />} />
          <Route path="/nuevo" element={<NuevoTour />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
      <PiePagina />
    </div>
  );
}

export default App;
