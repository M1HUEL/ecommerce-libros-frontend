import AuthService from "../services/AuthService.js?v=3";
import AlmacenamientoService from "../services/AlmacenamientoService.js?v=2";
import {
  asignarTexto,
  claseEstado,
  crearElemento,
  formatearFecha,
  textoEstado,
} from "../utilidades.js";
import {
  plantillaArticuloComprobante,
  plantillaTotalComprobante,
} from "../ui/templates.js";

/**
 * ============================================================
 *  orden-confirmada.js — Comprobante de la última orden confirmada
 * ============================================================
 *
 * Requiere una sesión vigente, igual que el historial y el detalle
 * de la orden. El checkout guarda aquí la respuesta real de la API
 * (número, fecha, estado y total). Si no existe, deja un mensaje
 * claro en lugar de datos inventados.
 */

document.addEventListener("DOMContentLoaded", () => {
  const contenedor = document.getElementById("detalle-orden");

  if (!contenedor) {
    return;
  }

  if (!AuthService.exigirSesion()) {
    return;
  }

  const orden = leerUltimaOrden();

  if (!orden) {
    contenedor.replaceChildren(
      crearElemento(
        "p",
        "nota",
        "No hay una orden reciente en este navegador."
      )
    );
    asignarTexto("numero-orden", "Orden #—");
    asignarTexto("fecha-orden", "Sin fecha");
    configurarEnlaceDetalle(null);
    return;
  }

  asignarTexto("numero-orden", `Orden #${orden.numero}`);
  asignarFecha(orden.fecha);
  asignarEstado(orden.estado);
  configurarEnlaceDetalle(orden.ordenId ?? orden.id);

  const filas = (Array.isArray(orden.items) ? orden.items : []).map(
    plantillaArticuloComprobante
  );

  filas.push(plantillaTotalComprobante(orden.total));
  contenedor.replaceChildren(...filas);
});

/** Devuelve la orden más reciente guardada por el checkout. */
function leerUltimaOrden() {
  try {
    const historial = AlmacenamientoService.obtenerJSON(
      "ordenesLocales",
      []
    );
    return Array.isArray(historial) ? historial[0] : null;
  } catch (error) {
    console.error("No se pudo leer el historial local:", error);
    return null;
  }
}

/** Enlaza al detalle real de la orden cuando se conoce su id. */
function configurarEnlaceDetalle(ordenId) {
  const enlace = document.getElementById("enlace-detalle-orden");

  if (!enlace) {
    return;
  }

  enlace.hidden = ordenId == null;
  enlace.href = `detalle-orden-cliente.html?ordenId=${encodeURIComponent(
    ordenId
  )}`;
}

/** Muestra la fecha de la orden en formato local legible. */
function asignarFecha(iso) {
  const elemento = document.getElementById("fecha-orden");

  if (!elemento || !iso) {
    return;
  }

  const texto = formatearFecha(iso);

  if (texto === "—") {
    elemento.textContent = "Fecha no disponible";
    return;
  }

  elemento.replaceChildren(crearElemento("time", "", texto));
  elemento.firstElementChild.dateTime = iso;
}

/** Muestra el estado real devuelto por la API. */
function asignarEstado(estado) {
  const elemento = document.getElementById("estado-orden");

  if (!elemento || !estado) {
    return;
  }

  elemento.className = "estado-orden";
  elemento.classList.add(claseEstado(estado));
  elemento.textContent = textoEstado(estado);
}
