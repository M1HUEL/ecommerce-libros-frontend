import AuthService from "../services/AuthService.js";
import { formatearPrecio, nombreFormato } from "../services/CatalogoService.js";
import { crearCargando } from "../ui/cargando.js";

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

  const correo = AuthService.getUser()?.correo;
  const cuenta = document.getElementById("cuenta-activa");

  if (cuenta && correo) {
    cuenta.textContent = `Consultando órdenes de ${correo}`;
    cuenta.hidden = false;
  }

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
  const conteo = document.getElementById("numero-ordenes");

  quitarCargando();

  lista.replaceChildren(...ordenes.map(crearFila));

  if (vacio) {
    vacio.hidden = ordenes.length > 0;
  }

  if (contenido) {
    contenido.hidden = ordenes.length === 0;
  }

  if (conteo) {
    conteo.hidden = false;
    conteo.textContent =
      ordenes.length === 0
        ? "Sin órdenes registradas"
        : `${ordenes.length} ${
            ordenes.length === 1 ? "orden registrada" : "órdenes registradas"
          }`;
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

/** Construye una fila de la tabla sin interpolar HTML. */
function crearFila(orden) {
  const fila = crearElemento("tr");

  fila.append(
    crearCeldaTexto("orden-id", `#${orden.ordenId ?? ""}`),
    crearCeldaFecha(orden.fecha),
    crearCeldaProductos(orden.detalles),
    crearCeldaEstado(orden.estado),
    crearCeldaTexto("importe-orden", formatearPrecio(orden.total)),
    crearCeldaDetalle(orden.ordenId)
  );

  return fila;
}

/** Celda con el número de orden. */
function crearCeldaTexto(clase, texto) {
  const celda = crearElemento("td", clase);
  celda.textContent = texto;
  return celda;
}

/** Celda con la fecha formateada y su atributo datetime. */
function crearCeldaFecha(fecha) {
  const celda = crearElemento("td");
  const tiempo = crearElemento(
    "time",
    "fecha-orden",
    darFormatoFecha(fecha)
  );

  if (fecha) {
    tiempo.dateTime = fecha;
  }

  celda.append(tiempo);
  return celda;
}

/** Celda con los títulos y cantidades de la orden. */
function crearCeldaProductos(detalles) {
  const celda = crearElemento("td");
  const productos = (Array.isArray(detalles) ? detalles : []).map(
    crearProducto
  );

  celda.append(
    ...(productos.length
      ? productos
      : [crearElemento("small", "", "Sin artículos")])
  );

  return celda;
}

/** Bloque pequeño con un artículo del historial. */
function crearProducto(detalle) {
  const contenedor = crearElemento("div", "historial-producto");
  const parrafo = crearElemento("p");
  const nombre = crearElemento(
    "span",
    "nombre-producto",
    detalle.titulo ?? "Libro"
  );
  const cantidad = crearElemento(
    "span",
    "cantidad-producto",
    `× ${detalle.cantidad ?? 0}`
  );

  parrafo.append(nombre, document.createTextNode(" "), cantidad);
  contenedor.append(
    parrafo,
    crearElemento("small", "", nombreFormato(detalle.formato))
  );

  return contenedor;
}

/** Celda con la etiqueta de estado y el color correspondiente. */
function crearCeldaEstado(estado) {
  const celda = crearElemento("td");
  const etiqueta = crearElemento("span", "estado-orden", textoEstado(estado));
  etiqueta.classList.add(claseEstado(estado));
  celda.append(etiqueta);
  return celda;
}

/** Celda con el enlace al detalle de la orden. */
function crearCeldaDetalle(id) {
  const celda = crearElemento("td");
  const enlace = crearElemento("a", "enlace-detalle");
  enlace.href = `detalle-orden-cliente.html?ordenId=${encodeURIComponent(
    id ?? ""
  )}`;
  enlace.append(
    document.createTextNode("Ver detalle "),
    crearElemento("span", "", "→")
  );
  enlace.lastElementChild.setAttribute("aria-hidden", "true");
  celda.append(enlace);
  return celda;
}

/** Texto legible del estado devuelto por la API. */
function textoEstado(estado) {
  const texto = String(estado ?? "PENDIENTE")
    .toLowerCase()
    .replaceAll("_", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Clase CSS del estado devuelto por la API. */
function claseEstado(estado) {
  const nombre = String(estado ?? "").toLowerCase();

  if (nombre.includes("cancelad")) {
    return "estado-orden-cancelado";
  }
  if (nombre.includes("entregad") || nombre.includes("pagad")) {
    return "estado-orden-entregado";
  }
  if (nombre.includes("enviad")) {
    return "estado-orden-enviado";
  }
  if (nombre.includes("procesand")) {
    return "estado-orden-procesando";
  }
  return "estado-orden-pendiente";
}

/** Formatea LocalDateTime como dd/mm/aaaa hh:mm. */
function darFormatoFecha(fecha) {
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
  const conteo = document.getElementById("numero-ordenes");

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

  if (conteo) {
    conteo.hidden = true;
  }
}

/** Muestra el spinner dentro de la tabla mientras llega la API. */
function mostrarCargando() {
  const lista = document.getElementById("lista-ordenes");

  if (!lista) {
    return;
  }

  const fila = crearElemento("tr", "", null);
  fila.id = "cargando-ordenes";

  const celda = crearElemento("td");
  celda.colSpan = 6;
  celda.append(crearCargando("Cargando tus órdenes…"));

  fila.append(celda);
  lista.replaceChildren(fila);
}

/** Quita la fila provisional de carga antes de pintar la respuesta. */
function quitarCargando() {
  document.getElementById("cargando-ordenes")?.remove();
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
