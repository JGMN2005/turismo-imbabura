// Un campo de formulario completo: <label> + control + mensaje de error.
//
// Props:
//   id, etiqueta, valor, onChange  -> básicos (id se usa también como "name")
//   tipo        -> "text" (por defecto), "email", "date", "number", "textarea" o "select"
//   opciones    -> solo para "select": [{ valor, etiqueta }]
//   error       -> texto del error (si está vacío no se muestra nada)
//   obligatorio -> true agrega "(obligatorio)" a la etiqueta
//   ...extra    -> cualquier otro atributo (min, max, step, autoComplete, placeholder...)
function CampoFormulario({
  id,
  etiqueta,
  valor,
  onChange,
  tipo = "text",
  opciones = [],
  error = "",
  obligatorio = false,
  ...extra
}) {
  const idError = id + "-error";

  const atributos = {
    id: id,
    name: id,
    value: valor,
    onChange: onChange,
    required: obligatorio,
    "aria-invalid": error ? "true" : "false",
    "aria-describedby": error ? idError : undefined,
    ...extra,
  };
  const clase = error ? " is-invalid" : "";

  let control;
  if (tipo === "textarea") {
    control = <textarea rows="4" className={"form-control" + clase} {...atributos} />;
  } else if (tipo === "select") {
    control = (
      <select className={"form-select" + clase} {...atributos}>
        <option value="">Selecciona una opción</option>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    );
  } else {
    control = <input type={tipo} className={"form-control" + clase} {...atributos} />;
  }

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {etiqueta}
        {obligatorio && <span> (obligatorio)</span>}
      </label>
      {control}
      {error && (
        <div id={idError} className="invalid-feedback">
          {error}
        </div>
      )}
    </div>
  );
}

export default CampoFormulario;
