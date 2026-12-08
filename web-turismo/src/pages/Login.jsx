import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, correoValido, leerErrorApi } from "../utilidades.js";

function Login() {
  const { usuario, iniciarSesion, aviso } = useAuth();
  const ubicacion = useLocation();
  const desde = (ubicacion.state && ubicacion.state.desde) || "/"; // página a la que volver después de entrar
  const avisoRuta = ubicacion.state && ubicacion.state.aviso;

  const [datos, setDatos] = useState({ correo: "", password: "" });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Si ya hay sesión (por ejemplo, justo después de iniciar), se sale de esta pantalla
  if (usuario) {
    return <Navigate to={desde} replace />;
  }

  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }

  function validar() {
    const nuevos = {};
    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }
    if (datos.password === "") nuevos.password = "Escribe tu contraseña.";
    return nuevos;
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje(null);

    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch(API_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo: datos.correo.trim(), password: datos.password }),
      });

      if (respuesta.ok) {
        const { token, usuario: datosUsuario } = await respuesta.json();
        iniciarSesion(token, datosUsuario); // al guardar la sesión, esta pantalla redirige sola
        return;
      }
      const texto = await leerErrorApi(respuesta, "No se pudo iniciar sesión.");
      setMensaje({ tipo: "danger", texto: texto });
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
  }

  return (
    <div className="mx-auto" style={{ maxWidth: "28rem" }}>
      <h1 className="mb-3">Iniciar sesión</h1>

      {!mensaje && (aviso || avisoRuta) && <AlertaMensaje tipo="warning" texto={aviso || avisoRuta} />}
      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}

      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="correo"
          etiqueta="Correo electrónico"
          tipo="email"
          valor={datos.correo}
          onChange={manejarCambio}
          error={errores.correo}
          obligatorio
          autoComplete="email"
        />
        <CampoFormulario
          id="password"
          etiqueta="Contraseña"
          tipo="password"
          valor={datos.password}
          onChange={manejarCambio}
          error={errores.password}
          obligatorio
          autoComplete="current-password"
        />

        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
          {enviando ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>

      <p className="mt-3">
        ¿No tienes cuenta?{" "}
        <Link to="/registro" state={ubicacion.state}>
          Crea una aquí
        </Link>
        .
      </p>
    </div>
  );
}

export default Login;
