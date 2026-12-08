import { useEffect, useState } from "react";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, leerErrorApi } from "../utilidades.js";

// Opciones del filtro (valor = lo que entiende la API en ?exito=...)
const FILTROS = [
  { valor: "", etiqueta: "Todos los intentos" },
  { valor: "true", etiqueta: "Solo exitosos" },
  { valor: "false", etiqueta: "Solo fallidos" },
];

function formatearFecha(iso) {
  return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "medium" });
}

// Página solo para el administrador: lista de intentos de inicio de sesión (el más reciente primero)
function HistorialLogin() {
  const { fetchAuth } = useAuth();

  const [filtro, setFiltro] = useState(""); // "", "true" o "false"
  const [recarga, setRecarga] = useState(0); // al sumarle 1 se vuelve a pedir la lista
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true; // evita mostrar la respuesta de una consulta vieja si cambiaste el filtro rápido

    async function cargar() {
      setCargando(true);
      setError("");
      try {
        const url = API_URL + "/auth/registros?limite=200" + (filtro ? "&exito=" + filtro : "");
        const respuesta = await fetchAuth(url);
        if (!vigente) return;
        if (respuesta.ok) {
          setRegistros(await respuesta.json());
        } else {
          setError(await leerErrorApi(respuesta, "No se pudo cargar el historial."));
        }
      } catch {
        if (vigente) setError(MENSAJE_SERVIDOR_APAGADO);
      }
      if (vigente) setCargando(false);
    }

    cargar();
    return () => {
      vigente = false;
    };
  }, [filtro, recarga, fetchAuth]);

  return (
    <>
      <h1 className="mb-3">Historial de inicios de sesión</h1>
      <p>Aquí ves quién entró al sistema y los intentos que fallaron. Se muestran los 200 más recientes.</p>

      <div className="d-flex flex-wrap align-items-end gap-3 mb-3">
        <div>
          <label htmlFor="filtro" className="form-label">
            Mostrar
          </label>
          <select
            id="filtro"
            className="form-select"
            value={filtro}
            onChange={(evento) => setFiltro(evento.target.value)}
          >
            {FILTROS.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={() => setRecarga(recarga + 1)}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && <AlertaMensaje tipo="danger" texto={error} />}

      {cargando && <p role="status">Cargando...</p>}

      {!cargando && !error && registros.length === 0 && <p role="status">Todavía no hay registros.</p>}

      {!cargando && !error && registros.length > 0 && (
        <>
          <p role="status">
            {registros.length === 1 ? "1 registro" : registros.length + " registros"}
          </p>
          <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
              <caption>Intentos de inicio de sesión, del más reciente al más antiguo</caption>
              <thead>
                <tr>
                  <th scope="col">Fecha y hora</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((registro) => (
                  <tr key={registro.id}>
                    <td>{formatearFecha(registro.creado_en)}</td>
                    <td>{registro.correo}</td>
                    <td>
                      {/* El texto dice el resultado; el color solo lo refuerza */}
                      <span className={"badge " + (registro.exito ? "text-bg-success" : "text-bg-danger")}>
                        {registro.exito ? "Exitoso" : "Fallido"}
                      </span>
                    </td>
                    <td>{registro.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

export default HistorialLogin;
