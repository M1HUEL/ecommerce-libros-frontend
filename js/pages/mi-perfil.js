import AuthService from "../services/AuthService.js";
import {
  validarNombre,
  validarTelefono,
  validarContrasena,
  validarConfirmacion,
  validarCampos,
  mostrarErrorCampo,
  limpiarErrorAlEscribir,
} from "../validacion.js";

/**
 * ============================================================
 *  mi-perfil.js — Controlador de pages/mi-perfil.html
 * ============================================================
 *
 * Requiere una sesión vigente: la API identifica al cliente por
 * el JWT y nunca recibe un identificador de usuario desde la página.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const RUTA_LOGIN = "iniciar-sesion.html?redirect=mi-perfil.html";

  if (!AuthService.isAuthenticated()) {
    window.location.href = RUTA_LOGIN;
    return;
  }

  const formularioPerfil = document.getElementById("form-perfil");
  const formularioContrasena = document.getElementById("form-contrasena");
  const mensajeDatos = document.getElementById("mensaje-datos");
  const mensajeContrasena = document.getElementById("mensaje-contrasena");

  const inputNombre = document.getElementById("nombre");
  const inputCorreo = document.getElementById("correo");
  const inputTelefono = document.getElementById("telefono");

  const inputActual = document.getElementById("contrasena-actual");
  const inputNueva = document.getElementById("contrasena-nueva");
  const inputConfirmacion = document.getElementById("confirmar-contrasena");

  const botonPerfil = document.getElementById("boton-perfil");
  const botonContrasena = document.getElementById("boton-contrasena");

  limpiarErrorAlEscribir(
    inputNombre,
    inputTelefono,
    inputActual,
    inputNueva,
    inputConfirmacion
  );

  // Si cambia la nueva contraseña, se comprueba de nuevo la confirmación.
  inputNueva.addEventListener("input", () => {
    if (inputConfirmacion.value) {
      mostrarErrorCampo(
        inputConfirmacion,
        validarConfirmacion(inputNueva.value, inputConfirmacion.value)
      );
    }
  });

  /**
   * Muestra un mensaje reutilizando los estilos de la vista.
   */
  function mostrarMensaje(elemento, texto, tipo = "error") {
    elemento.textContent = texto;
    elemento.className = tipo === "exito" ? "mensaje-exito" : "mensaje-error";
    elemento.hidden = false;
  }

  function ocultarMensaje(elemento) {
    elemento.textContent = "";
    elemento.className = "formulario-error";
    elemento.hidden = true;
  }

  /** Redirige al login si el token dejó de ser válido. */
  function sesionExpirada() {
    if (AuthService.isAuthenticated()) {
      return false;
    }

    window.location.href = RUTA_LOGIN;
    return true;
  }

  /** Carga los datos actuales del perfil desde la API. */
  try {
    const perfil = await AuthService.obtenerPerfil();

    inputNombre.value = perfil.nombre ?? "";
    inputCorreo.value = perfil.correo ?? "";
    inputTelefono.value = perfil.telefono ?? "";
  } catch (error) {
    if (!sesionExpirada()) {
      mostrarMensaje(
        mensajeDatos,
        error.message || "No se pudo cargar tu perfil."
      );
    }
  }

  formularioPerfil.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarMensaje(mensajeDatos);

    const formularioValido = validarCampos([
      {
        input: inputNombre,
        validador: () => validarNombre(inputNombre.value),
      },
      {
        input: inputTelefono,
        validador: () => validarTelefono(inputTelefono.value),
      },
    ]);

    if (!formularioValido) {
      return;
    }

    botonPerfil.disabled = true;
    botonPerfil.textContent = "Guardando...";

    try {
      const perfil = await AuthService.actualizarPerfil({
        nombre: inputNombre.value.trim(),
        telefono: inputTelefono.value.trim(),
      });

      inputNombre.value = perfil.nombre ?? inputNombre.value;
      inputTelefono.value = perfil.telefono ?? inputTelefono.value;

      mostrarMensaje(
        mensajeDatos,
        "Datos actualizados correctamente.",
        "exito"
      );
    } catch (error) {
      if (!sesionExpirada()) {
        mostrarMensaje(
          mensajeDatos,
          error.message || "No se pudo actualizar tu perfil."
        );
      }
    } finally {
      botonPerfil.disabled = false;
      botonPerfil.textContent = "Guardar cambios";
    }
  });

  formularioContrasena.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarMensaje(mensajeContrasena);

    const formularioValido = validarCampos([
      {
        input: inputActual,
        validador: () =>
          inputActual.value ? "" : "Escribe tu contraseña actual.",
      },
      {
        input: inputNueva,
        validador: () => validarContrasena(inputNueva.value),
      },
      {
        input: inputConfirmacion,
        validador: () =>
          validarConfirmacion(inputNueva.value, inputConfirmacion.value),
      },
    ]);

    if (!formularioValido) {
      return;
    }

    if (inputActual.value === inputNueva.value) {
      mostrarErrorCampo(
        inputNueva,
        "La nueva contraseña debe ser diferente a la actual."
      );
      inputNueva.focus();
      return;
    }

    botonContrasena.disabled = true;
    botonContrasena.textContent = "Actualizando...";

    try {
      await AuthService.cambiarContrasena({
        contrasenaActual: inputActual.value,
        contrasenaNueva: inputNueva.value,
      });

      formularioContrasena.reset();
      mostrarMensaje(
        mensajeContrasena,
        "Contraseña actualizada correctamente.",
        "exito"
      );
    } catch (error) {
      if (!sesionExpirada()) {
        mostrarMensaje(
          mensajeContrasena,
          error.message || "No se pudo cambiar la contraseña."
        );
      }
    } finally {
      botonContrasena.disabled = false;
      botonContrasena.textContent = "Cambiar contraseña";
    }
  });
});
