import AuthService from "../services/AuthService.js";

/**
 * ============================================================
 *  registro.js — Controlador de pages/registro.html
 * ============================================================
 */
document.addEventListener("DOMContentLoaded", () => {
  const formulario = document.getElementById("form-registro");
  const mensaje = document.getElementById("mensaje-error");
  const boton = formulario.querySelector('button[type="submit"]');

  function mostrarMensaje(texto, tipo = "error") {
    mensaje.textContent = texto;
    mensaje.className = tipo === "exito" ? "mensaje-exito" : "mensaje-error";
    mensaje.hidden = false;
  }

  function ocultarMensaje() {
    mensaje.textContent = "";
    mensaje.className = "formulario-error";
    mensaje.hidden = true;
  }

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarMensaje();

    const datosFormulario = new FormData(formulario);
    const registro = {
      nombre: String(datosFormulario.get("nombre") || "").trim(),
      correo: String(datosFormulario.get("correo") || "").trim(),
      telefono: String(datosFormulario.get("telefono") || "").trim(),
      contrasena: String(datosFormulario.get("contrasena") || ""),
    };

    boton.disabled = true;
    boton.textContent = "Creando cuenta...";

    try {
      await AuthService.registrar(registro);
      window.location.href = "iniciar-sesion.html?registrado=1";
    } catch (error) {
      mostrarMensaje(
        error.message || "Ocurrió un error inesperado. Inténtalo de nuevo."
      );
      boton.disabled = false;
      boton.textContent = "Registrarme";
    }
  });
});
