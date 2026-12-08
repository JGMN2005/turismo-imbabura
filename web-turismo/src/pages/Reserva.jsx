import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  API_URL,
  MENSAJE_SERVIDOR_APAGADO,
  fechaHoy,
  correoValido,
  fechaLegible,
  leerErrorApi,
  textoCupos,
} from "../utilidades.js";

// Formulario inicial: se usa al inicio y para limpiar después de reservar.
// Con la sesión iniciada, el nombre y el correo ya vienen llenos.
function formularioInicial(usuario) {
  return {
    nombre: usuario ? usuario.nombre : "",
    correo: usuario ? usuario.correo : "",
    fecha: "",
    personas: "",
  };
}

function Reserva() {
  const { id } = useParams();
  const { usuario, fetchAuth } = useAuth(); // fetchAuth envía el token de la sesión

  const [tour, setTour] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [fechasOcupadas, setFechasOcupadas] = useState([]); // días en que este tour ya está reservado (AAAA-MM-DD)

  const [datos, setDatos] = useState(() => formularioInicial(usuario)); // valores del formulario
  const [errores, setErrores] = useState({}); // errores por campo
  const [mensaje, setMensaje] = useState(null); // { tipo, texto } o null
  const [enviando, setEnviando] = useState(false);

  // Carga el tour para conocer su precio y sus cupos
  useEffect(() => {
    async function cargarTour() {
      setCargando(true);
      setErrorCarga("");
      try {
        const respuesta = await fetch(API_URL + "/tours/" + id);
        if (respuesta.status === 404) {
          setErrorCarga("No encontramos ese tour. Puede que ya no exista.");
        } else if (!respuesta.ok) {
          setErrorCarga("El servidor no pudo entregar el tour. Inténtalo más tarde.");
        } else {
          setTour(await respuesta.json());
          // Días en que el tour ya está reservado (si falla, igual el backend lo revisa al reservar)
          const respuestaFechas = await fetch(API_URL + "/tours/" + id + "/fechas-ocupadas");
          setFechasOcupadas(respuestaFechas.ok ? await respuestaFechas.json() : []);
        }
      } catch {
        setErrorCarga(MENSAJE_SERVIDOR_APAGADO);
      }
      setCargando(false);
    }
    cargarTour();
  }, [id]);

  // Se ejecuta en cada tecla: actualiza solo el campo que cambió
  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }

  // Revisa los datos y devuelve un objeto con los errores (vacío = todo bien)
  function validar() {
    const nuevos = {};
    const personas = Number(datos.personas);

    if (datos.nombre.trim() === "") {
      nuevos.nombre = "Escribe tu nombre completo.";
    }

    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }

    if (datos.fecha === "") {
      nuevos.fecha = "Elige la fecha del tour.";
    } else if (datos.fecha < fechaHoy()) {
      nuevos.fecha = "La fecha no puede ser anterior a hoy.";
    } else if (fechasOcupadas.includes(datos.fecha)) {
      nuevos.fecha = "Ese día ya está reservado para este tour. Elige otra fecha.";
    }

    if (datos.personas === "") {
      nuevos.personas = "Indica el número de personas.";
    } else if (!Number.isInteger(personas) || personas < 1) {
      nuevos.personas = "El número de personas debe ser un entero de 1 o más.";
    } else if (personas > Number(tour.cupos)) {
      nuevos.personas = "Este tour admite máximo " + tour.cupos + " personas. Reduce el número.";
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
      return; // no se envía nada a la API
    }

    setEnviando(true);
    try {
      const respuesta = await fetchAuth(API_URL + "/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tour_id: tour.id,
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          fecha: datos.fecha,
          personas: Number(datos.personas),
        }),
      });

      if (respuesta.ok) {
        const datosRespuesta = await respuesta.json();
        const personas = Number(datos.personas);
        const total =
          datosRespuesta.total !== undefined
            ? Number(datosRespuesta.total).toFixed(2)
            : (Number(tour.precio) * personas).toFixed(2);
        setMensaje({
          tipo: "success",
          texto:
            "¡Reserva confirmada, " + datos.nombre.trim() + "! Total a pagar: $" + total + ".",
        });
        setTour({ ...tour, cupos: Number(tour.cupos) - personas }); // actualiza los cupos en pantalla
        setFechasOcupadas([...fechasOcupadas, datos.fecha].sort()); // el día reservado queda ocupado
        setDatos(formularioInicial(usuario)); // limpia el formulario
        setErrores({});
      } else {
        const texto = await leerErrorApi(respuesta, "No se pudo registrar la reserva.");
        setMensaje({ tipo: "danger", texto: texto });
        if (respuesta.status === 409 && !fechasOcupadas.includes(datos.fecha)) {
          setFechasOcupadas([...fechasOcupadas, datos.fecha].sort()); // alguien acaba de reservar ese día
        }
      }
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
    window.scrollTo(0, 0); // sube para que se vea el mensaje
  }

  if (cargando) {
    return <p role="status">Cargando...</p>;
  }

  if (errorCarga) {
    return (
      <>
        <h1 className="h3 mb-3">No se pudo cargar la reserva</h1>
        <AlertaMensaje tipo="danger" texto={errorCarga} />
        <Link to="/tours" className="btn btn-primary">
          Volver a los tours
        </Link>
      </>
    );
  }

  const personasNumero = Number(datos.personas);
  const total = personasNumero > 0 ? Number(tour.precio) * personasNumero : 0;
  const sinCupos = Number(tour.cupos) === 0;

  return (
    <>
      <h1 className="mb-3">Reservar: {tour.nombre}</h1>
      <p>
        Precio por persona: <strong>${tour.precio}</strong> · {textoCupos(tour.cupos)}
      </p>

      {fechasOcupadas.length > 0 && (
        <p>
          <strong>Días ocupados:</strong> {fechasOcupadas.map(fechaLegible).join(", ")}. Elige otra fecha.
        </p>
      )}

      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}

      {sinCupos ? (
        <>
          <p>Este tour no tiene cupos disponibles por ahora.</p>
          <Link to={"/tour/" + tour.id} className="btn btn-primary me-2">
            Volver al detalle
          </Link>
          <Link to="/tours" className="btn btn-outline-secondary">
            Ver otros tours
          </Link>
        </>
      ) : (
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
            id="fecha"
            etiqueta="Fecha del tour"
            tipo="date"
            valor={datos.fecha}
            onChange={manejarCambio}
            error={errores.fecha}
            obligatorio
            min={fechaHoy()}
          />
          <CampoFormulario
            id="personas"
            etiqueta="Número de personas"
            tipo="number"
            valor={datos.personas}
            onChange={manejarCambio}
            error={errores.personas}
            obligatorio
            min="1"
            max={tour.cupos}
          />

          <p className="fs-5 fw-bold" aria-live="polite">
            Total a pagar: ${total.toFixed(2)}
          </p>

          <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
            {enviando ? "Enviando reserva..." : "Reservar tour"}
          </button>
        </form>
      )}
    </>
  );
}

export default Reserva;
