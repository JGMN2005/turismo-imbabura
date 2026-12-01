import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./estilos.css";
import App from "./App.jsx";

// Punto de entrada: monta <App /> dentro del <div id="root"> de index.html.
// BrowserRouter activa las rutas (URLs) en toda la aplicación.
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
