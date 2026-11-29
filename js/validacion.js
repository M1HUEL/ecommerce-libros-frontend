/**
 * ============================================================
 *  validacion.js — Validación común de los formularios públicos
 * ============================================================
 *
 * Comprueba los datos antes de llamar a la API y muestra el error
 * junto al campo correspondiente, usando los estilos ya existentes.
 */

/** Devuelve el texto recortado de un valor cualquiera del formulario. */
function texto(valor) {
  return String(valor ?? "").trim();
}

/** @returns {string} Mensaje de error, o cadena vacía si es válido. */
export function validarNombre(valor) {
  return texto(valor) ? "" : "Escribe tu nombre completo.";
}

/** @returns {string} Mensaje de error, o cadena vacía si es válido. */
export function validarCorreo(valor) {
  const correo = texto(valor);

  if (!correo) {
    return "Escribe tu correo electrónico.";
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ? ""
    : "Escribe un correo electrónico válido.";
}

/** @returns {string} Mensaje de error, o cadena vacía si es válido. */
export function validarTelefono(valor) {
  const telefono = texto(valor);

  if (!telefono) {
    return "Escribe tu teléfono.";
  }

  return /^\d{10}$/.test(telefono)
    ? ""
    : "Debe tener exactamente 10 dígitos.";
}

/** @returns {string} Mensaje de error, o cadena vacía si es válido. */
export function validarContrasena(valor) {
  if (!valor) {
    return "Escribe tu contraseña.";
  }

  return String(valor).length >= 8
    ? ""
    : "Debe tener al menos 8 caracteres.";
}

/** @returns {string} Mensaje de error, o cadena vacía si es válido. */
export function validarConfirmacion(contrasena, confirmacion) {
  if (!confirmacion) {
    return "Confirma tu contraseña.";
  }

  return contrasena === confirmacion
    ? ""
    : "Las contraseñas no coinciden.";
}

/**
 * Muestra o limpia el error de un campo.
 *
 * @param {HTMLInputElement} input Campo a marcar.
 * @param {string} mensaje Mensaje a mostrar; vacío para limpiar.
 * @returns {boolean} true si el campo quedó válido.
 */
export function mostrarErrorCampo(input, mensaje) {
  const error = document.getElementById(`${input.id}-error`);
  const invalido = Boolean(mensaje);

  input.classList.toggle("campo-invalido", invalido);
  input.setAttribute("aria-invalid", String(invalido));

  if (error) {
    error.textContent = mensaje;
    error.hidden = !invalido;
  }

  return !invalido;
}

/**
 * Ejecuta todas las reglas y enfoca el primer campo inválido.
 *
 * @param {Array<{input: HTMLInputElement, validador: Function}>} reglas
 * @returns {boolean} true si todo el formulario es válido.
 */
export function validarCampos(reglas) {
  let primeroInvalido = null;

  for (const { input, validador } of reglas) {
    const mensaje = validador();
    mostrarErrorCampo(input, mensaje);

    if (mensaje && !primeroInvalido) {
      primeroInvalido = input;
    }
  }

  if (primeroInvalido) {
    primeroInvalido.focus();
  }

  return !primeroInvalido;
}

/** Quita el error de un campo mientras el usuario vuelve a escribir. */
export function limpiarErrorAlEscribir(...inputs) {
  for (const input of inputs) {
    input.addEventListener("input", () => mostrarErrorCampo(input, ""));
  }
}
