/**
 * ============================================================
 *  cargando.js — Indicador de carga reutilizable
 * ============================================================
 *
 * Devuelve un spinner centrado. El texto de carga queda oculto
 * visualmente pero disponible para lectores de pantalla.
 */

/**
 * Crea el elemento de carga.
 *
 * @param {string} mensaje Texto accesible mientras se carga.
 * @returns {HTMLDivElement}
 */
export function crearCargando(mensaje = "Cargando…") {
  const contenedor = document.createElement("div");
  contenedor.className = "cargando";
  contenedor.setAttribute("role", "status");
  contenedor.setAttribute("aria-live", "polite");

  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");

  const texto = document.createElement("span");
  texto.className = "sr-only";
  texto.textContent = mensaje;

  contenedor.append(spinner, texto);
  return contenedor;
}

/** Reemplaza el contenido de un contenedor por el spinner. */
export function mostrarCargando(contenedor, mensaje = "Cargando…") {
  if (!contenedor) {
    return;
  }

  contenedor.replaceChildren(crearCargando(mensaje));
}
