/**
 * ============================================================
 *  utilidades.js — Helpers comunes del storefront
 * ============================================================
 *
 * Funciones pequeñas y reutilizables para construir nodos,
 * asignar texto y presentar fechas y estados de orden.
 *
 * Se mantienen fuera de templates.js para que ese archivo se
 * concentre únicamente en el marcado de las vistas.
 */

/** Crea un elemento con clase y texto opcionales. */
export function crearElemento(etiqueta, clase = "", texto = null) {
  const elemento = document.createElement(etiqueta);

  if (clase) {
    elemento.className = clase;
  }

  if (texto != null) {
    elemento.textContent = texto;
  }

  return elemento;
}

/** Asigna texto a un elemento por identificador, si existe. */
export function asignarTexto(id, valor) {
  const elemento = document.getElementById(id);

  if (elemento && valor != null) {
    elemento.textContent = valor;
  }
}

/** Crea una <option> sin interpolar HTML. */
export function crearOpcion(valor, texto) {
  const opcion = document.createElement("option");
  opcion.value = valor == null ? "" : String(valor);
  opcion.textContent = texto;
  return opcion;
}

/** Formatea una fecha ISO como dd/mm/aaaa hh:mm. */
export function formatearFecha(fecha) {
  if (!fecha) {
    return "—";
  }

  const date = new Date(fecha);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const dia = String(date.getDate()).padStart(2, "0");
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const horas = String(date.getHours()).padStart(2, "0");
  const minutos = String(date.getMinutes()).padStart(2, "0");

  return `${dia}/${mes}/${date.getFullYear()} ${horas}:${minutos}`;
}

/** Texto legible del estado devuelto por la API. */
export function textoEstado(estado) {
  const texto = String(estado ?? "PENDIENTE")
    .toLowerCase()
    .replaceAll("_", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Clase CSS del estado devuelto por la API. */
export function claseEstado(estado) {
  const nombre = String(estado ?? "").toLowerCase();

  if (nombre.includes("cancelad")) {
    return "estado-orden-cancelado";
  }
  if (nombre.includes("entregad") || nombre.includes("pagad")) {
    return "estado-orden-entregado";
  }
  if (nombre.includes("descarg")) {
    return "estado-orden-descarga";
  }
  if (nombre.includes("enviad")) {
    return "estado-orden-enviado";
  }
  if (nombre.includes("procesand")) {
    return "estado-orden-procesando";
  }
  return "estado-orden-pendiente";
}
