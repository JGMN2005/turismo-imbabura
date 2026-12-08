import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./estilos.css";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";

// Punto de entrada: monta <App /> dentro del <div id="root"> de index.html.
// BrowserRouter activa las rutas (URLs) en toda la aplicación.
// AuthProvider guarda la sesión (token) para que toda la aplicación sepa quién inició sesión.
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
