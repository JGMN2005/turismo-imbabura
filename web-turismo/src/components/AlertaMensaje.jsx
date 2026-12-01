// Mensaje de éxito o de error.
// tipo: "success" (verde) o "danger" (rojo). texto: lo que se muestra.
// role="alert" hace que los lectores de pantalla lo anuncien al aparecer.
function AlertaMensaje({ tipo, texto }) {
  return (
    <div className={"alert alert-" + tipo} role="alert">
      {texto}
    </div>
  );
}

export default AlertaMensaje;
