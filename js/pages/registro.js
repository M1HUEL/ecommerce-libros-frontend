import AuthService from "../services/AuthService.js?v=3";
import {
  validarNombre,
  validarCorreo,
  validarTelefono,
  validarContrasena,
  validarConfirmacion,
  validarCampos,
  mostrarErrorCampo,
  limpiarErrorAlEscribir,
} from "../validacion.js";

/**
 * ============================================================
 *  registro.js — Controlador de pages/registro.html
 * ============================================================
 */
document.addEventListener("DOMContentLoaded", () => {
  const formulario = document.getElementById("form-registro");
  const mensaje = document.getElementById("mensaje-error");
  const boton = formulario.querySelector('button[type="submit"]');
  const inputNombre = document.getElementById("nombre");
  const inputCorreo = document.getElementById("correo");
  const inputTelefono = document.getElementById("telefono");
  const inputContrasena = document.getElementById("contrasena");
  const inputConfirmacion = document.getElementById("confirmar-contrasena");

  limpiarErrorAlEscribir(
    inputNombre,
    inputCorreo,
    inputTelefono,
    inputContrasena,
    inputConfirmacion
  );

  // Si cambia la contraseña, se comprueba de nuevo la confirmación.
  inputContrasena.addEventListener("input", () => {
    if (inputConfirmacion.value) {
      mostrarErrorCampo(
        inputConfirmacion,
        validarConfirmacion(inputContrasena.value, inputConfirmacion.value)
      );
    }
  });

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

    const formularioValido = validarCampos([
      {
        input: inputNombre,
        validador: () => validarNombre(inputNombre.value),
      },
      {
        input: inputCorreo,
        validador: () => validarCorreo(inputCorreo.value),
      },
      {
        input: inputTelefono,
        validador: () => validarTelefono(inputTelefono.value),
      },
      {
        input: inputContrasena,
        validador: () => validarContrasena(inputContrasena.value),
      },
      {
        input: inputConfirmacion,
        validador: () =>
          validarConfirmacion(
            inputContrasena.value,
            inputConfirmacion.value
          ),
      },
    ]);

    if (!formularioValido) {
      return;
    }

    const registro = {
      nombre: inputNombre.value.trim(),
      correo: inputCorreo.value.trim(),
      telefono: inputTelefono.value.trim(),
      contrasena: inputContrasena.value,
    };

    boton.disabled = true;
    boton.textContent = "Creando cuenta...";

    try {
      await AuthService.registrar(registro);
      window.location.href = "iniciar-sesion.html?registrado=1";
    } catch (error) {
      mostrarMensaje(error.message || "Ocurrió un error inesperado.");
      boton.disabled = false;
      boton.textContent = "Registrarme";
    }
  });
});
