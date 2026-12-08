import { Routes, Route } from "react-router-dom";
import Encabezado from "./components/Encabezado.jsx";
import PiePagina from "./components/PiePagina.jsx";
import Inicio from "./pages/Inicio.jsx";
import Tours from "./pages/Tours.jsx";
import DetalleTour from "./pages/DetalleTour.jsx";
import Reserva from "./pages/Reserva.jsx";
import NuevoTour from "./pages/NuevoTour.jsx";
import NoEncontrada from "./pages/NoEncontrada.jsx";
import Login from "./pages/Login.jsx";
import Registro from "./pages/Registro.jsx";
import HistorialLogin from "./pages/HistorialLogin.jsx";
import ReservasStock from "./pages/ReservasStock.jsx";
import RutaProtegida from "./components/RutaProtegida.jsx";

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
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          {/* Reservar necesita sesión; registrar tours es solo para el personal (admin) */}
          <Route
            path="/reserva/:id"
            element={
              <RutaProtegida>
                <Reserva />
              </RutaProtegida>
            }
          />
          <Route
            path="/nuevo"
            element={
              <RutaProtegida rol="admin">
                <NuevoTour />
              </RutaProtegida>
            }
          />
          <Route
            path="/reservas-stock"
            element={
              <RutaProtegida rol="admin">
                <ReservasStock />
              </RutaProtegida>
            }
          />
          <Route
            path="/historial-login"
            element={
              <RutaProtegida rol="admin">
                <HistorialLogin />
              </RutaProtegida>
            }
          />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
      <PiePagina />
    </div>
  );
}

export default App;
