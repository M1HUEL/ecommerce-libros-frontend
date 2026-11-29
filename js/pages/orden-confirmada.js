import { formatearPrecio } from "../services/CatalogoService.js";

/**
 * ============================================================
 *  orden-confirmada.js — Comprobante de la última orden confirmada
 * ============================================================
 *
 * El checkout guarda aquí la respuesta real de la API (número,
 * fecha, estado y total). Si no existe, deja un mensaje claro
 * en lugar de datos inventados.
 */

document.addEventListener("DOMContentLoaded", () => {
  const contenedor = document.getElementById("detalle-orden");

  if (!contenedor) {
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
    crearArticulo
  );

  filas.push(crearTotal(orden.total));
  contenedor.replaceChildren(...filas);
});

/** Devuelve la orden más reciente guardada por el checkout. */
function leerUltimaOrden() {
  try {
    const historial = JSON.parse(
      localStorage.getItem("ordenesLocales") || "[]"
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

  const fecha = new Date(iso);

  if (Number.isNaN(fecha.getTime())) {
    elemento.textContent = "Fecha no disponible";
    return;
  }

  elemento.replaceChildren(
    crearElemento(
      "time",
      "",
      nuevaFecha(fecha)
    )
  );
  elemento.firstElementChild.dateTime = iso;
}

/** Muestra el estado real devuelto por la API. */
function asignarEstado(estado) {
  const elemento = document.getElementById("estado-orden");

  if (!elemento || !estado) {
    return;
  }

  const nombre = String(estado).toLowerCase();
  elemento.className = "estado-orden";

  if (nombre.includes("cancelad")) {
    elemento.classList.add("estado-orden-cancelado");
  } else if (
    nombre.includes("entregad") ||
    nombre.includes("pagad")
  ) {
    elemento.classList.add("estado-orden-entregado");
  } else if (nombre.includes("enviad")) {
    elemento.classList.add("estado-orden-enviado");
  } else if (nombre.includes("procesand")) {
    elemento.classList.add("estado-orden-procesando");
  } else {
    elemento.classList.add("estado-orden-pendiente");
  }

  elemento.textContent = estado
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^\w/, (letra) => letra.toUpperCase());
}

/** Formatea la fecha como dd/mm/aaaa hh:mm. */
function nuevaFecha(fecha) {
  const dia = String(fecha.getDate()).padStart(2, "0");
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const anio = fecha.getFullYear();
  const horas = String(fecha.getHours()).padStart(2, "0");
  const minutos = String(fecha.getMinutes()).padStart(2, "0");

  return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
}

/** Crea una fila con el artículo comprado y su importe. */
function crearArticulo(item) {
  const fila = crearElemento("div", "resumen-fila");
  const descripcion = crearElemento("article", "checkout-articulo");

  descripcion.append(
    crearElemento("h3", "nombre-articulo", item.titulo ?? "Libro"),
    crearDescripcion(item),
    crearElemento(
      "small",
      "",
      `Precio unitario: ${formatearPrecio(item.precioUnitario)}`
    )
  );

  fila.append(
    descripcion,
    crearElemento(
      "span",
      "importe-linea",
      formatearPrecio(item.precioUnitario * item.cantidad)
    )
  );

  return fila;
}

/** Cantidad y formato en una sola línea. */
function crearDescripcion(item) {
  const parrafo = crearElemento("p");
  const cantidad = crearElemento(
    "span",
    "cantidad-articulo",
    `× ${item.cantidad}`
  );

  parrafo.append(
    cantidad,
    document.createTextNode(" · "),
    document.createTextNode(item.formato ?? "")
  );

  return parrafo;
}

/** Fila final con el total pagado. */
function crearTotal(total) {
  return crearElemento(
    "div",
    "resumen-fila resumen-total",
    `Total: ${formatearPrecio(total ?? 0)}`
  );
}

/** Crea un elemento con clase y texto opcionales. */
function crearElemento(etiqueta, clase = "", texto = null) {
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
function asignarTexto(id, valor) {
  const elemento = document.getElementById(id);

  if (elemento) {
    elemento.textContent = valor;
  }
}
