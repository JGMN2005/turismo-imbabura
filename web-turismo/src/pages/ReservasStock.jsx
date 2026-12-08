import { useEffect, useState } from "react";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, fechaLegible, leerErrorApi } from "../utilidades.js";

// Fecha y hora en que se hizo la reserva, en hora local de Ecuador
function formatearMarca(iso) {
  return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
}

// Lo máximo que se puede sumar de una vez (el servidor aplica el mismo límite)
const MAX_AUMENTO = 1000;

// Página solo para el administrador: stock de cupos por tour y registro de los tours reservados
function ReservasStock() {
  const { fetchAuth } = useAuth();

  const [recarga, setRecarga] = useState(0); // al sumarle 1 se vuelven a pedir los datos
  const [stock, setStock] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [cantidades, setCantidades] = useState({}); // lo escrito en cada campo "Cupos a agregar", por id de tour
  const [guardandoId, setGuardandoId] = useState(null); // id del tour que se está guardando
  const [aviso, setAviso] = useState(null); // { tipo, texto } del último intento de aumentar cupos

  useEffect(() => {
    let vigente = true; // evita mostrar una respuesta vieja si se pulsa "Actualizar" varias veces

    async function cargar() {
      setCargando(true);
      setError("");
      try {
        const [respuestaStock, respuestaReservas] = await Promise.all([
          fetchAuth(API_URL + "/stock"),
          fetchAuth(API_URL + "/reservas"),
        ]);
        if (!vigente) return;
        if (!respuestaStock.ok) {
          setError(await leerErrorApi(respuestaStock, "No se pudo cargar el stock."));
        } else if (!respuestaReservas.ok) {
          setError(await leerErrorApi(respuestaReservas, "No se pudo cargar el registro de reservas."));
        } else {
          setStock(await respuestaStock.json());
          setReservas(await respuestaReservas.json());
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
  }, [recarga, fetchAuth]);

  // Suma cupos a un tour (solo el rol admin puede). Si sale bien, actualiza la fila sin recargar toda la página.
  async function aumentarCupos(fila) {
    const texto = String(cantidades[fila.tour_id] ?? "").trim();
    const cantidad = Number(texto);
    if (texto === "" || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_AUMENTO) {
      setAviso({
        tipo: "danger",
        texto: "Escribe un número entero entre 1 y " + MAX_AUMENTO + " para aumentar los cupos de «" + fila.nombre + "».",
      });
      return; // no se envía nada a la API
    }

    setGuardandoId(fila.tour_id);
    setAviso(null);
    try {
      const respuesta = await fetchAuth(API_URL + "/tours/" + fila.tour_id + "/cupos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad }),
      });
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setStock((filas) =>
          filas.map((f) => (f.tour_id === fila.tour_id ? { ...f, cupos_disponibles: datos.cupos_disponibles } : f))
        );
        setCantidades((anteriores) => ({ ...anteriores, [fila.tour_id]: "" }));
        setAviso({
          tipo: "success",
          texto:
            "Se agregaron " + cantidad + (cantidad === 1 ? " cupo" : " cupos") + " a «" + fila.nombre +
            "». Ahora tiene " + datos.cupos_disponibles + " disponibles.",
        });
      } else {
        setAviso({ tipo: "danger", texto: await leerErrorApi(respuesta, "No se pudieron aumentar los cupos.") });
      }
    } catch {
      setAviso({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setGuardandoId(null);
  }

  return (
    <>
      <h1 className="mb-3">Reservas y stock</h1>
      <p>
        Aquí ves los cupos que quedan en cada tour y el registro de los tours reservados. También puedes aumentar
        los cupos de un tour.
      </p>

      <button
        type="button"
        className="btn btn-outline-primary mb-3"
        onClick={() => setRecarga(recarga + 1)}
        disabled={cargando}
      >
        Actualizar
      </button>

      {error && <AlertaMensaje tipo="danger" texto={error} />}

      {cargando && <p role="status">Cargando...</p>}

      {!cargando && !error && (
        <>
          <section aria-labelledby="titulo-stock" className="mb-5">
            <h2 id="titulo-stock" className="h4">
              Stock de cupos por tour
            </h2>
            {aviso && <AlertaMensaje tipo={aviso.tipo} texto={aviso.texto} />}
            {stock.length === 0 ? (
              <p role="status">Todavía no hay tours registrados.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped table-hover align-middle">
                  <caption>Cupos disponibles y personas ya reservadas en cada tour</caption>
                  <thead>
                    <tr>
                      <th scope="col">Tour</th>
                      <th scope="col">Cantón</th>
                      <th scope="col">Cupos disponibles</th>
                      <th scope="col">Personas reservadas</th>
                      <th scope="col">Reservas</th>
                      <th scope="col">Aumentar cupos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stock.map((fila) => (
                      <tr key={fila.tour_id}>
                        <td>{fila.nombre}</td>
                        <td>{fila.canton}</td>
                        <td>
                          {fila.cupos_disponibles}{" "}
                          {/* El texto dice el estado; el color solo lo refuerza */}
                          {Number(fila.cupos_disponibles) === 0 && <span className="badge text-bg-danger">Agotado</span>}
                        </td>
                        <td>{fila.personas_reservadas}</td>
                        <td>{fila.total_reservas}</td>
                        <td>
                          <form
                            className="d-flex gap-2"
                            noValidate
                            onSubmit={(evento) => {
                              evento.preventDefault();
                              aumentarCupos(fila);
                            }}
                          >
                            <label htmlFor={"cantidad-" + fila.tour_id} className="visually-hidden">
                              Cupos a agregar a {fila.nombre}
                            </label>
                            <input
                              id={"cantidad-" + fila.tour_id}
                              type="number"
                              min="1"
                              max={MAX_AUMENTO}
                              step="1"
                              inputMode="numeric"
                              className="form-control form-control-sm"
                              style={{ width: "5.5rem" }}
                              placeholder="Cant."
                              value={cantidades[fila.tour_id] ?? ""}
                              onChange={(evento) =>
                                setCantidades({ ...cantidades, [fila.tour_id]: evento.target.value })
                              }
                              disabled={guardandoId !== null}
                            />
                            <button
                              type="submit"
                              className="btn btn-sm btn-success"
                              disabled={guardandoId !== null}
                              aria-label={"Agregar cupos a " + fila.nombre}
                            >
                              {guardandoId === fila.tour_id ? "Guardando..." : "Agregar"}
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="titulo-reservas">
            <h2 id="titulo-reservas" className="h4">
              Tours reservados
            </h2>
            {reservas.length === 0 ? (
              <p role="status">Todavía no hay reservas.</p>
            ) : (
              <>
                <p role="status">{reservas.length === 1 ? "1 reserva" : reservas.length + " reservas"}</p>
                <div className="table-responsive">
                  <table className="table table-striped table-hover align-middle">
                    <caption>Reservas registradas, de la más reciente a la más antigua</caption>
                    <thead>
                      <tr>
                        <th scope="col">Fecha del tour</th>
                        <th scope="col">Tour</th>
                        <th scope="col">Reservado por</th>
                        <th scope="col">Personas</th>
                        <th scope="col">Total</th>
                        <th scope="col">Registrada el</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reservas.map((reserva) => (
                        <tr key={reserva.id}>
                          <td>{fechaLegible(reserva.fecha)}</td>
                          <td>{reserva.tours ? reserva.tours.nombre : "—"}</td>
                          <td>
                            {reserva.nombre}
                            <br />
                            <small>{reserva.correo}</small>
                          </td>
                          <td>{reserva.personas}</td>
                          <td>${Number(reserva.total).toFixed(2)}</td>
                          <td>{formatearMarca(reserva.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}

export default ReservasStock;
