import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, correoValido, leerErrorApi } from "../utilidades.js";

function Registro() {
  const { usuario, iniciarSesion } = useAuth();
  const ubicacion = useLocation();
  const desde = (ubicacion.state && ubicacion.state.desde) || "/";

  const [datos, setDatos] = useState({ nombre: "", correo: "", password: "", confirmar: "" });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) {
    return <Navigate to={desde} replace />;
  }

  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }

  function validar() {
    const nuevos = {};

    if (datos.nombre.trim().length < 2) nuevos.nombre = "Escribe tu nombre completo.";

    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }

    if (datos.password.length < 8) {
      nuevos.password = "La contraseña debe tener al menos 8 caracteres.";
    } else if (datos.password.length > 72) {
      nuevos.password = "La contraseña puede tener máximo 72 caracteres.";
    }

    if (datos.confirmar === "") {
      nuevos.confirmar = "Repite la contraseña.";
    } else if (datos.confirmar !== datos.password) {
      nuevos.confirmar = "Las contraseñas no coinciden.";
    }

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
      const respuesta = await fetch(API_URL + "/auth/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          password: datos.password,
        }),
      });

      if (respuesta.ok) {
        const { token, usuario: datosUsuario } = await respuesta.json();
        iniciarSesion(token, datosUsuario); // la cuenta nueva entra directo, sin pedir login otra vez
        return;
      }
      const texto = await leerErrorApi(respuesta, "No se pudo crear la cuenta.");
      setMensaje({ tipo: "danger", texto: texto });
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
  }

  return (
    <div className="mx-auto" style={{ maxWidth: "28rem" }}>
      <h1 className="mb-3">Crear cuenta</h1>

      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}

      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="nombre"
          etiqueta="Nombre completo"
          valor={datos.nombre}
          onChange={manejarCambio}
          error={errores.nombre}
          obligatorio
          autoComplete="name"
        />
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
          etiqueta="Contraseña (mínimo 8 caracteres)"
          tipo="password"
          valor={datos.password}
          onChange={manejarCambio}
          error={errores.password}
          obligatorio
          autoComplete="new-password"
        />
        <CampoFormulario
          id="confirmar"
          etiqueta="Repite la contraseña"
          tipo="password"
          valor={datos.confirmar}
          onChange={manejarCambio}
          error={errores.confirmar}
          obligatorio
          autoComplete="new-password"
        />

        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
          {enviando ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>

      <p className="mt-3">
        ¿Ya tienes cuenta?{" "}
        <Link to="/login" state={ubicacion.state}>
          Inicia sesión
        </Link>
        .
      </p>
    </div>
  );
}

export default Registro;
