import AuthService from "../services/AuthService.js";
import { formatearPrecio, nombreFormato } from "../services/CatalogoService.js";

/**
 * ============================================================
 *  detalle-orden.js — Detalle real de una orden del cliente
 * ============================================================
 *
 * Lee ?ordenId= de la URL y consulta GET /api/ordenes/{id} con
 * JWT. Sin sesión o sin identificador, muestra un mensaje claro.
 */

document.addEventListener("DOMContentLoaded", () => {
  const contenedor = document.getElementById("detalle-orden");

  if (!contenedor) {
    return;
  }

  const ordenId = new URLSearchParams(window.location.search).get("ordenId");

  if (!ordenId) {
    mostrarMensaje("No se indicó una orden para consultar.");
    return;
  }

  if (!AuthService.isAuthenticated()) {
    mostrarMensaje("Inicia sesión para consultar tus órdenes.");
    return;
  }

  AuthService.peticionAutenticada(
    `/ordenes/${encodeURIComponent(ordenId)}`,
    {},
    "No se pudo cargar el detalle de la orden."
  )
    .then((orden) => renderizar(orden, ordenId))
    .catch((error) => {
      console.error("No se pudo cargar la orden:", error);
      mostrarMensaje(error.message);
    });
});

/** Pinta la cabecera y los artículos con los datos de la API. */
function renderizar(orden, ordenId) {
  asignarTexto("numero-orden", `Orden #${orden?.ordenId ?? ordenId}`);
  asignarFecha(orden?.fecha);
  asignarEstado(orden?.estado);

  const ruta = document.querySelector(".ruta-navegacion [aria-current='page']");

  if (ruta) {
    ruta.textContent = `Orden #${orden?.ordenId ?? ordenId}`;
  }

  const destino = document.getElementById("detalle-orden");
  const detalles = Array.isArray(orden?.detalles) ? orden.detalles : [];

  const filas = detalles.map(crearArticulo);

  filas.push(crearElemento("div", "resumen-divisor"));
  filas.push(crearTotal(orden?.total));

  destino.replaceChildren(...filas);
}

/** Artículo comprado con su importe y, si aplica, enlace de descarga. */
function crearArticulo(detalle) {
  const fila = crearElemento("div", "resumen-fila");
  const articulo = crearElemento("article", "checkout-articulo");

  articulo.append(
    crearElemento(
      "h3",
      "nombre-articulo",
      detalle.titulo ?? "Libro"
    ),
    crearDescripcion(detalle),
    crearElemento(
      "small",
      "",
      `Precio unitario: ${formatearPrecio(detalle.precioUnitario)}`
    )
  );

  if (esDigital(detalle.formato)) {
    articulo.append(crearDescarga(detalle.formatoLibroId));
  }

  fila.append(
    articulo,
    crearElemento(
      "span",
      "importe-linea",
      formatearPrecio(detalle.subtotal)
    )
  );

  return fila;
}

/** Cantidad y formato en una sola línea. */
function crearDescripcion(detalle) {
  const parrafo = crearElemento("p");
  const cantidad = crearElemento(
    "span",
    "cantidad-articulo",
    `× ${detalle.cantidad ?? 0}`
  );

  parrafo.append(
    cantidad,
    document.createTextNode(" · "),
    document.createTextNode(nombreFormato(detalle.formato))
  );

  return parrafo;
}

/** Descarga el PDF con el JWT en el header, nunca en la URL. */
function crearDescarga(formatoLibroId) {
  const enlace = crearElemento(
    "a",
    "boton boton-primario",
    "Descargar PDF de demostración"
  );

  enlace.href = "#";
  enlace.hidden = false;
  enlace.addEventListener("click", (evento) => {
    evento.preventDefault();
    descargarPdf(enlace, formatoLibroId);
  });

  return enlace;
}

/** Pide el archivo a la API y lo guarda con el nombre del backend. */
async function descargarPdf(enlace, formatoLibroId) {
  const ordenId = new URLSearchParams(window.location.search).get("ordenId");
  const estado = crearEstadoDescarga(enlace);

  enlace.setAttribute("aria-busy", "true");
  enlace.textContent = "Preparando descarga…";
  estado.textContent = "";

  try {
    const archivo = await AuthService.peticionArchivo(
      `/ordenes/${encodeURIComponent(
        ordenId ?? ""
      )}/descargar/${encodeURIComponent(formatoLibroId ?? "")}`,
      "No se pudo descargar el PDF."
    );

    const url = URL.createObjectURL(archivo);
    const temporal = document.createElement("a");
    temporal.href = url;
    temporal.download = "raudskinna-muestra-digital.pdf";
    document.body.append(temporal);
    temporal.click();
    temporal.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("No se pudo descargar el PDF:", error);
    estado.textContent = error.message;
  } finally {
    enlace.removeAttribute("aria-busy");
    enlace.textContent = "Descargar PDF de demostración";
  }
}

/** Devuelve el espacio para mensajes junto al botón de descarga. */
function crearEstadoDescarga(enlace) {
  let estado = enlace.nextElementSibling;

  if (!estado || !estado.classList.contains("descarga-estado")) {
    estado = crearElemento("span", "nota descarga-estado");
    estado.setAttribute("role", "status");
    enlace.after(estado);
  }

  return estado;
}

/** Fila final con el total de la orden. */
function crearTotal(total) {
  const fila = crearElemento("div", "resumen-fila resumen-total");

  fila.append(
    crearElemento("span", "", "Total de la orden"),
    crearElemento("span", "importe-linea", formatearPrecio(total))
  );

  return fila;
}

/** Los formatos digitales permiten descargar la muestra. */
function esDigital(formato) {
  return String(formato ?? "").toUpperCase() === "DIGITAL";
}

/** Muestra la fecha devuelta por la API. */
function asignarFecha(fecha) {
  const elemento = document.getElementById("fecha-orden");

  if (!elemento) {
    return;
  }

  if (!fecha) {
    elemento.textContent = "Fecha no disponible";
    return;
  }

  const date = new Date(fecha);
  const texto = Number.isNaN(date.getTime())
    ? String(fecha)
    : `${String(date.getDate()).padStart(2, "0")}/${String(
        date.getMonth() + 1
      ).padStart(2, "0")}/${date.getFullYear()} ${String(
        date.getHours()
      ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  elemento.replaceChildren(crearElemento("time", "", texto));
  elemento.firstElementChild.dateTime = fecha;
}

/** Muestra el estado real con el estilo correspondiente. */
function asignarEstado(estado) {
  const elemento = document.getElementById("estado-orden");

  if (!elemento) {
    return;
  }

  const nombre = String(estado ?? "PENDIENTE").toLowerCase();
  elemento.className = "estado-orden";

  if (nombre.includes("cancelad")) {
    elemento.classList.add("estado-orden-cancelado");
  } else if (nombre.includes("entregad") || nombre.includes("pagad")) {
    elemento.classList.add("estado-orden-entregado");
  } else if (nombre.includes("enviad")) {
    elemento.classList.add("estado-orden-enviado");
  } else if (nombre.includes("procesand")) {
    elemento.classList.add("estado-orden-procesando");
  } else {
    elemento.classList.add("estado-orden-pendiente");
  }

  elemento.textContent = textoEstado(estado);
}

/** Texto legible del estado. */
function textoEstado(estado) {
  const texto = String(estado ?? "PENDIENTE")
    .toLowerCase()
    .replaceAll("_", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Estado de error o sin datos. */
function mostrarMensaje(mensaje) {
  const destino = document.getElementById("detalle-orden");

  if (destino) {
    destino.replaceChildren(crearElemento("p", "nota", mensaje));
  }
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
