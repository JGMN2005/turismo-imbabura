import { useState } from "react";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, TIPOS, leerErrorApi } from "../utilidades.js";

// Formulario vacío: se usa al inicio y para limpiar después de registrar
const formularioVacio = {
  nombre: "",
  canton: "",
  tipo: "",
  precio: "",
  cupos: "",
  descripcion: "",
  imagen_url: "",
  imagen_alt: "",
};

function NuevoTour() {
  const { fetchAuth } = useAuth(); // fetch que envía el token de la sesión
  const [datos, setDatos] = useState(formularioVacio);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }

  function validar() {
    const nuevos = {};

    if (datos.nombre.trim() === "") nuevos.nombre = "Escribe el nombre del tour.";
    if (datos.canton.trim() === "") nuevos.canton = "Escribe el cantón.";
    if (datos.tipo === "") nuevos.tipo = "Elige el tipo de tour.";

    if (datos.precio === "") {
      nuevos.precio = "Escribe el precio por persona.";
    } else if (isNaN(Number(datos.precio)) || Number(datos.precio) <= 0) {
      nuevos.precio = "El precio debe ser un número mayor que 0.";
    }

    if (datos.cupos === "") {
      nuevos.cupos = "Escribe los cupos disponibles.";
    } else if (!Number.isInteger(Number(datos.cupos)) || Number(datos.cupos) < 0) {
      nuevos.cupos = "Los cupos deben ser un número entero de 0 o más.";
    }

    if (datos.descripcion.trim() === "") nuevos.descripcion = "Escribe una descripción.";
    if (datos.imagen_url.trim() === "") nuevos.imagen_url = "Escribe la dirección (URL) de la imagen.";
    if (datos.imagen_alt.trim() === "") {
      nuevos.imagen_alt = "Describe la imagen para personas que no la pueden ver.";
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
      window.scrollTo(0, 0);
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetchAuth(API_URL + "/tours", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: datos.nombre.trim(),
          canton: datos.canton.trim(),
          tipo: datos.tipo,
          precio: Number(datos.precio),
          cupos: Number(datos.cupos),
          descripcion: datos.descripcion.trim(),
          imagen_url: datos.imagen_url.trim(),
          imagen_alt: datos.imagen_alt.trim(),
        }),
      });

      if (respuesta.ok) {
        setMensaje({ tipo: "success", texto: "El tour «" + datos.nombre.trim() + "» se registró correctamente." });
        setDatos(formularioVacio); // limpia el formulario
        setErrores({});
      } else {
        const texto = await leerErrorApi(respuesta, "No se pudo registrar el tour.");
        setMensaje({ tipo: "danger", texto: texto });
      }
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <h1 className="mb-3">Registrar un tour nuevo</h1>
      <p>Completa todos los campos. Los tours nuevos aparecen en la lista de tours.</p>

      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}

      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="nombre"
          etiqueta="Nombre del tour"
          valor={datos.nombre}
          onChange={manejarCambio}
          error={errores.nombre}
          obligatorio
        />
        <CampoFormulario
          id="canton"
          etiqueta="Cantón"
          valor={datos.canton}
          onChange={manejarCambio}
          error={errores.canton}
          obligatorio
        />
        <CampoFormulario
          id="tipo"
          etiqueta="Tipo de tour"
          tipo="select"
          opciones={TIPOS}
          valor={datos.tipo}
          onChange={manejarCambio}
          error={errores.tipo}
          obligatorio
        />
        <CampoFormulario
          id="precio"
          etiqueta="Precio por persona (USD)"
          tipo="number"
          valor={datos.precio}
          onChange={manejarCambio}
          error={errores.precio}
          obligatorio
          min="0"
          step="0.01"
        />
        <CampoFormulario
          id="cupos"
          etiqueta="Cupos disponibles"
          tipo="number"
          valor={datos.cupos}
          onChange={manejarCambio}
          error={errores.cupos}
          obligatorio
          min="0"
          step="1"
        />
        <CampoFormulario
          id="descripcion"
          etiqueta="Descripción"
          tipo="textarea"
          valor={datos.descripcion}
          onChange={manejarCambio}
          error={errores.descripcion}
          obligatorio
        />
        <CampoFormulario
          id="imagen_url"
          etiqueta="Dirección (URL) de la imagen"
          tipo="url"
          valor={datos.imagen_url}
          onChange={manejarCambio}
          error={errores.imagen_url}
          obligatorio
          placeholder="https://..."
        />
        <CampoFormulario
          id="imagen_alt"
          etiqueta="Descripción de la imagen (texto alternativo)"
          valor={datos.imagen_alt}
          onChange={manejarCambio}
          error={errores.imagen_alt}
          obligatorio
          placeholder="Ejemplo: Laguna de Cuicocha con sus islotes al fondo"
        />

        <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
          {enviando ? "Guardando tour..." : "Guardar tour"}
        </button>
      </form>
    </>
  );
}

export default NuevoTour;
