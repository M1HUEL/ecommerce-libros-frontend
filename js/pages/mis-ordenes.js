import AuthService from "../services/AuthService.js";
import { crearCargando } from "../ui/cargando.js";
import { plantillaFilaOrden } from "../ui/templates.js";

/**
 * ============================================================
 *  mis-ordenes.js — Historial real de compras del cliente
 * ============================================================
 *
 * Consulta GET /api/ordenes con JWT. La tabla empieza vacía y
 * solo se llena con la respuesta de la API: nunca se muestran
 * órdenes de ejemplo mientras llega la carga.
 */

document.addEventListener("DOMContentLoaded", () => {
  const lista = document.getElementById("lista-ordenes");

  if (!lista) {
    return;
  }

  document
    .getElementById("reintentar-ordenes")
    ?.addEventListener("click", () => window.location.reload());

  if (!AuthService.isAuthenticated()) {
    mostrarVacio("Inicia sesión para consultar tus órdenes.", true);
    return;
  }

  mostrarCargando();

  AuthService.peticionAutenticada(
    "/ordenes",
    {},
    "No se pudo cargar el historial de órdenes."
  )
    .then((ordenes) => renderizar(Array.isArray(ordenes) ? ordenes : []))
    .catch((error) => {
      console.error("No se pudo cargar el historial:", error);
      mostrarError(error.message);
    });
});

/** Pinta las filas reales y actualiza el estado vacío. */
function renderizar(ordenes) {
  const lista = document.getElementById("lista-ordenes");
  const vacio = document.getElementById("historial-vacio");
  const contenido = document.getElementById("historial-contenido");

  quitarCargando();

  lista.replaceChildren(...ordenes.map(plantillaFilaOrden));

  if (vacio) {
    vacio.hidden = ordenes.length > 0;
  }

  if (contenido) {
    contenido.hidden = ordenes.length === 0;
  }

  if (ordenes.length === 0) {
    configurarVacio({
      titulo: "Todavía no tienes órdenes registradas",
      mensaje: "No hay órdenes asociadas a esta cuenta.",
      login: false,
      reintentar: false,
    });
  }
}

/** Estado vacío con un mensaje concreto. */
function mostrarVacio(mensaje, requiereLogin) {
  configurarVacio({
    titulo: requiereLogin
      ? "Inicia sesión para ver tus órdenes"
      : "Todavía no tienes órdenes registradas",
    mensaje,
    login: requiereLogin,
    reintentar: false,
  });
}

/** Error de carga visible en el estado vacío. */
function mostrarError(mensaje) {
  configurarVacio({
    titulo: "No se pudo cargar el historial",
    mensaje,
    login: true,
    reintentar: true,
  });
}

/** Deja el panel de estado listo con los botones que correspondan. */
function configurarVacio({ titulo, mensaje, login, reintentar }) {
  quitarCargando();

  const vacio = document.getElementById("historial-vacio");
  const contenido = document.getElementById("historial-contenido");

  if (vacio) {
    vacio.querySelector("h2").textContent = titulo;
    vacio.querySelector("p").textContent = mensaje;
    vacio.querySelector("#enlace-login").hidden = !login;
    vacio.querySelector("#reintentar-ordenes").hidden = !reintentar;
    vacio.hidden = false;
  }

  if (contenido) {
    contenido.hidden = true;
  }
}

/** Muestra el spinner de carga mientras llega la API. */
function mostrarCargando() {
  const contenedor = document.getElementById("cargando-ordenes");

  if (!contenedor) {
    return;
  }

  contenedor.hidden = false;
  contenedor.replaceChildren(crearCargando("Cargando tus órdenes…"));
}

/** Oculta el spinner antes de pintar la respuesta. */
function quitarCargando() {
  const contenedor = document.getElementById("cargando-ordenes");

  if (!contenedor) {
    return;
  }

  contenedor.hidden = true;
  contenedor.replaceChildren();
}
