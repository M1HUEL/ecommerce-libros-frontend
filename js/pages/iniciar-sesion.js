import AuthService from "../services/AuthService.js?v=2";
import {
  validarCorreo,
  validarContrasena,
  validarCampos,
  limpiarErrorAlEscribir,
} from "../validacion.js";

/**
 * ============================================================
 *  iniciar-sesion.js — Controlador de pages/iniciar-sesion.html
 * ============================================================
 */
document.addEventListener("DOMContentLoaded", () => {
  const formulario = document.getElementById("form-login");
  const mensaje = document.getElementById("mensaje-error");
  const boton = formulario.querySelector('button[type="submit"]');
  const inputCorreo = document.getElementById("correo");
  const inputContrasena = document.getElementById("contrasena");

  limpiarErrorAlEscribir(inputCorreo, inputContrasena);

  /**
   * Muestra un mensaje reutilizando el estilo ya presente en la vista.
   */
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

  /**
   * Devuelve una ruta interna segura después del login.
   * Se ignora cualquier redirect que apunte a otro origen.
   */
  function destinoTrasLogin() {
    const parametro = new URLSearchParams(
      window.location.search
    ).get("redirect");

    if (!parametro) {
      return "../index.html";
    }

    try {
      const destino = new URL(parametro, window.location.href);

      if (destino.origin !== window.location.origin) {
        return "../index.html";
      }

      return destino.pathname + destino.search + destino.hash;
    } catch {
      return "../index.html";
    }
  }

  if (new URLSearchParams(window.location.search).get("registrado") === "1") {
    mostrarMensaje("Cuenta creada correctamente. Inicia sesión.", "exito");
  }

  if (AuthService.isAuthenticated()) {
    window.location.href = destinoTrasLogin();
    return;
  }

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarMensaje();

    const formularioValido = validarCampos([
      {
        input: inputCorreo,
        validador: () => validarCorreo(inputCorreo.value),
      },
      {
        input: inputContrasena,
        validador: () => validarContrasena(inputContrasena.value),
      },
    ]);

    if (!formularioValido) {
      return;
    }

    const correo = inputCorreo.value.trim();
    const contrasena = inputContrasena.value;

    boton.disabled = true;
    boton.textContent = "Iniciando sesión...";

    try {
      await AuthService.login(correo, contrasena);
      window.location.href = destinoTrasLogin();
    } catch (error) {
      mostrarMensaje(error.message || "Ocurrió un error inesperado.");
      boton.disabled = false;
      boton.textContent = "Iniciar sesión";
    }
  });
});
