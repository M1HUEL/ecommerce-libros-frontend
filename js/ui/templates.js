/**
 * ============================================================
 *  templates.js — Marcado reutilizable del storefront
 * ============================================================
 *
 * Concentra en un solo archivo el HTML que se repite en varias
 * vistas: tarjetas de libro, artículos del carrito, filas del
 * historial y resúmenes de orden.
 *
 * Cada plantilla devuelve nodos del DOM y asigna los datos con
 * textContent, así el texto que llega de la API nunca se
 * interpreta como HTML.
 */

import {
  formatearPrecio,
  nombreFormato,
  urlImagen,
} from "../services/CatalogoService.js?v=2";
import {
  claseEstado,
  crearElemento,
  formatearFecha,
  textoEstado,
} from "../utilidades.js";

/**
 * Tarjeta de un libro del catálogo.
 *
 * @param {object} entrada Elemento de LibroCatalogoDTO.
 * @param {{rutaDetalle: string, portadaFallback?: string}} opciones
 * @returns {HTMLLIElement}
 */
export function plantillaLibro(entrada, opciones) {
  const libro = entrada.libro ?? {};
  const item = crearElemento("li", "libro");

  if (!entrada.disponible) {
    item.classList.add("libro-agotado");
  }

  const portada = crearElemento("div", "portada");
  const imagen = crearElemento("img");

  imagen.src = urlImagen(libro.portadaUrl, opciones.portadaFallback ?? "");
  imagen.alt = `Portada de ${libro.titulo ?? "libro"}`;
  imagen.loading = "lazy";
  portada.append(imagen);

  const informacion = crearElemento("div", "informacion-comercial");
  const precio = crearElemento("p", "precio");

  if (entrada.precioDesde != null) {
    precio.append("Desde ");
    precio.append(
      crearElemento("strong", "", formatearPrecio(entrada.precioDesde))
    );
  } else {
    precio.textContent = "Sin presentaciones disponibles";
  }

  informacion.append(precio);

  const enlace = crearElemento("a", "boton boton-primario", "Ver detalle");
  enlace.href = `${opciones.rutaDetalle}${libro.id ?? ""}`;

  item.append(
    portada,
    crearElemento("h3", "", libro.titulo ?? ""),
    crearElemento("p", "autor", (libro.autores ?? []).join(", ")),
    crearElemento("p", "etiqueta-categoria", libro.categoria ?? ""),
    informacion,
    enlace
  );

  return item;
}

/**
 * Artículo del carrito guardado en localStorage.
 *
 * @param {object} item Artículo con título, formato, precio y portada.
 * @returns {HTMLLIElement}
 */
export function plantillaItemCarrito(item) {
  const id = item.formatoLibroId;
  const articulo = crearElemento("li", "item-carrito");
  articulo.dataset.formatoId = String(id);
  articulo.dataset.existencias = Number.isInteger(item.existencias)
    ? String(item.existencias)
    : "";

  const portada = crearElemento("div", "portada");
  const imagen = crearElemento("img");

  imagen.src = urlImagen(item.portadaUrl, "../assets/portadas/raudskinna.png");
  imagen.alt = `Portada de ${item.titulo}`;
  portada.append(imagen);

  const detalle = crearElemento("div", "detalle-item");
  detalle.append(
    crearElemento("h3", "", item.titulo),
    crearElemento("p", "etiqueta-formato", item.formato),
    crearPrecioUnitario(item.precioUnitario),
    crearFormularioCantidad(item),
    crearSubtotal(item)
  );

  const eliminar = crearElemento("form", "accion-eliminar");
  eliminar.setAttribute("action", "#");
  eliminar.setAttribute("method", "post");

  const botonEliminar = crearElemento(
    "button",
    "boton boton-claro boton-eliminar",
    "Eliminar"
  );
  botonEliminar.type = "submit";
  botonEliminar.setAttribute(
    "aria-label",
    `Eliminar ${item.titulo}, ${item.formato}, del carrito`
  );
  eliminar.append(botonEliminar);

  articulo.append(portada, detalle, eliminar);
  return articulo;
}

/** Precio de una unidad del formato. */
function crearPrecioUnitario(precio) {
  const contenedor = crearElemento("p", "precio-unitario");
  const fuerte = crearElemento("strong", "", formatearPrecio(precio));
  contenedor.append(fuerte, document.createTextNode(" por ejemplar"));
  return contenedor;
}

/** Control de cantidad con su etiqueta asociada. */
function crearFormularioCantidad(item) {
  const id = item.formatoLibroId;
  const formulario = crearElemento("form", "cantidad");
  formulario.setAttribute("action", "#");
  formulario.setAttribute("method", "post");

  const etiqueta = crearElemento("label", "", "Cantidad");
  etiqueta.htmlFor = `cantidad-${id}`;

  const input = crearElemento("input", "campo cantidad-input");
  input.id = `cantidad-${id}`;
  input.type = "number";
  input.name = "cantidad";
  input.value = String(item.cantidad);
  input.min = "1";
  input.step = "1";
  input.required = true;

  if (Number.isInteger(item.existencias)) {
    input.max = String(item.existencias);

    const limite = crearElemento(
      "small",
      "limite-cantidad",
      `Máximo ${item.existencias}`
    );
    formulario.append(limite);
  }

  formulario.prepend(etiqueta, input);
  return formulario;
}

/** Importe de la línea, calculado con la cantidad actual. */
function crearSubtotal(item) {
  const contenedor = crearElemento("p", "subtotal-item");
  const fuerte = crearElemento(
    "strong",
    "",
    formatearPrecio(item.precioUnitario * item.cantidad)
  );
  contenedor.append(document.createTextNode("Subtotal: "), fuerte);
  return contenedor;
}

/**
 * Presentación comercial de un libro en su página de detalle.
 *
 * @param {object} formato Presentación devuelta por la API.
 * @param {object} libro Libro al que pertenece la presentación.
 * @returns {HTMLLIElement}
 */
export function plantillaFormatoLibro(formato, libro) {
  const nombre = nombreFormato(formato.formato);
  const tarjeta = crearElemento("li", "formato-libro");
  const existencias = Number.isInteger(formato.existencias)
    ? formato.existencias
    : null;

  tarjeta.dataset.formatoId = String(formato.id);
  tarjeta.dataset.libroId = String(libro.id);
  tarjeta.dataset.titulo = libro.titulo ?? "Libro";
  tarjeta.dataset.formato = String(formato.formato ?? "");
  tarjeta.dataset.precio = String(formato.precio ?? 0);
  tarjeta.dataset.portada = libro.portadaUrl ?? "";
  tarjeta.dataset.existencias =
    existencias === null ? "" : String(existencias);

  tarjeta.append(
    crearElemento("h3", "", nombre),
    crearPrecioFormato(formato.precio),
    crearEtiquetaDisponibilidad(formato, existencias)
  );

  if (formato.disponible) {
    tarjeta.append(crearFormularioFormato(formato.id, existencias));
  }

  return tarjeta;
}

/** Etiqueta de disponibilidad con el número de ejemplares, si se conoce. */
function crearEtiquetaDisponibilidad(formato, existencias) {
  const disponible = Boolean(formato.disponible);
  let texto = "Agotado";

  if (disponible) {
    if (existencias === null) {
      texto = "Disponible";
    } else {
      const unidad = existencias === 1 ? "ejemplar" : "ejemplares";
      texto = `Disponible · ${existencias} ${unidad}`;
    }
  }

  return crearElemento(
    "p",
    disponible
      ? "formato-disponible etiqueta-disponible"
      : "formato-agotado etiqueta-agotado",
    texto
  );
}

/** Importe del formato dentro de su tarjeta. */
function crearPrecioFormato(precio) {
  const contenedor = crearElemento("p", "formato-precio");
  const fuerte = crearElemento("strong", "", formatearPrecio(precio));
  contenedor.append(fuerte);
  return contenedor;
}

/** Formulario para elegir cantidad y agregar el formato al carrito. */
function crearFormularioFormato(formatoId, existencias = null) {
  const formulario = crearElemento("form", "formulario-agregar-carrito");
  formulario.setAttribute("action", "#");
  formulario.setAttribute("method", "post");

  const oculto = crearElemento("input");
  oculto.type = "hidden";
  oculto.name = "formatoLibroId";
  oculto.value = String(formatoId);

  const etiqueta = crearElemento("label");
  etiqueta.append(document.createTextNode("Cantidad: "));

  const cantidad = crearElemento("input", "campo cantidad-input");
  cantidad.type = "number";
  cantidad.name = "cantidad";
  cantidad.value = "1";
  cantidad.min = "1";
  cantidad.step = "1";
  cantidad.required = true;

  // Los formatos físicos no permiten pedir más de lo disponible.
  if (existencias !== null) {
    cantidad.max = String(existencias);
  }

  etiqueta.append(cantidad);

  const boton = crearElemento(
    "button",
    "boton boton-primario",
    "Agregar al carrito"
  );
  boton.type = "submit";

  formulario.append(oculto, etiqueta, boton);
  return formulario;
}

/**
 * Fila del historial de órdenes del cliente.
 *
 * @param {object} orden Orden devuelta por /api/ordenes.
 * @returns {HTMLTableRowElement}
 */
export function plantillaFilaOrden(orden) {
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

/** Celda con texto simple. */
function crearCeldaTexto(clase, texto) {
  const celda = crearElemento("td", clase);
  celda.textContent = texto;
  return celda;
}

/** Celda con la fecha formateada y su atributo datetime. */
function crearCeldaFecha(fecha) {
  const celda = crearElemento("td");
  const tiempo = crearElemento("time", "fecha-orden", formatearFecha(fecha));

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
    crearProductoOrden
  );

  celda.append(
    ...(productos.length
      ? productos
      : [crearElemento("small", "", "Sin artículos")])
  );

  return celda;
}

/** Bloque pequeño con un artículo del historial. */
function crearProductoOrden(detalle) {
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
  celda.append(plantillaEstadoOrden(estado));
  return celda;
}

/** Celda con el enlace al detalle de la orden. */
function crearCeldaDetalle(id) {
  const celda = crearElemento("td");
  // El contenedor flex va dentro de la celda: aplicar display:flex a un <td>
  // rompe la alineación de la tabla.
  const acciones = crearElemento("div", "acciones-tabla");
  const enlace = crearElemento("a", "boton boton-claro", "Ver detalle");

  enlace.href = `detalle-orden-cliente.html?ordenId=${encodeURIComponent(
    id ?? ""
  )}`;
  acciones.append(enlace);
  celda.append(acciones);
  return celda;
}

/** Etiqueta visual del estado de una orden. */
export function plantillaEstadoOrden(estado) {
  const etiqueta = crearElemento("span", "estado-orden", textoEstado(estado));
  etiqueta.classList.add(claseEstado(estado));
  return etiqueta;
}

/**
 * Artículo comprado dentro del detalle de una orden.
 *
 * @param {object} detalle Artículo devuelto por la API.
 * @param {{
 *   alDescargar?: Function,
 *   descargaHabilitada?: boolean,
 *   motivoSinDescarga?: string
 * }} opciones Acción del enlace de descarga.
 * @returns {HTMLDivElement}
 */
export function plantillaArticuloOrden(detalle, opciones = {}) {
  const fila = crearElemento("div", "resumen-fila");
  const articulo = crearElemento("article", "checkout-articulo");

  articulo.append(
    crearElemento("h3", "nombre-articulo", detalle.titulo ?? "Libro"),
    plantillaDescripcionArticulo(
      detalle.cantidad,
      nombreFormato(detalle.formato)
    ),
    crearElemento(
      "small",
      "",
      `Precio unitario: ${formatearPrecio(detalle.precioUnitario)}`
    )
  );

  if (String(detalle.formato ?? "").toUpperCase() === "DIGITAL") {
    if (opciones.descargaHabilitada === false) {
      articulo.append(
        crearElemento(
          "span",
          "nota descarga-no-disponible",
          opciones.motivoSinDescarga ??
            "La descarga no está disponible para esta orden."
        )
      );
    } else {
      const enlace = crearElemento(
        "a",
        "boton boton-primario",
        "Descargar PDF de demostración"
      );

      enlace.href = "#";
      enlace.addEventListener("click", (evento) => {
        evento.preventDefault();
        opciones.alDescargar?.(enlace, detalle.formatoLibroId);
      });

      articulo.append(enlace);
    }
  }

  fila.append(
    articulo,
    crearElemento("span", "importe-linea", formatearPrecio(detalle.subtotal))
  );

  return fila;
}

/** Cantidad y formato en una sola línea. */
function plantillaDescripcionArticulo(cantidad, formato) {
  const parrafo = crearElemento("p");
  const etiqueta = crearElemento(
    "span",
    "cantidad-articulo",
    `× ${cantidad ?? 0}`
  );

  parrafo.append(
    etiqueta,
    document.createTextNode(" · "),
    document.createTextNode(formato ?? "")
  );

  return parrafo;
}

/** Fila final con el total de la orden. */
export function plantillaTotalOrden(total) {
  const fila = crearElemento("div", "resumen-fila resumen-total");

  fila.append(
    crearElemento("span", "", "Total de la orden"),
    crearElemento("span", "importe-linea", formatearPrecio(total))
  );

  return fila;
}

/** Artículo del resumen del checkout. */
export function plantillaArticuloCheckout(item) {
  const fila = crearElemento("div", "resumen-fila");
  const descripcion = crearElemento("div", "checkout-articulo");

  descripcion.append(
    crearElemento("span", "", `${item.titulo} × ${item.cantidad}`),
    crearElemento("small", "", item.formato),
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
      "",
      formatearPrecio(item.precioUnitario * item.cantidad)
    )
  );

  return fila;
}

/** Artículo del comprobante de la orden confirmada. */
export function plantillaArticuloComprobante(item) {
  const fila = crearElemento("div", "resumen-fila");
  const descripcion = crearElemento("article", "checkout-articulo");

  descripcion.append(
    crearElemento("h3", "nombre-articulo", item.titulo ?? "Libro"),
    plantillaDescripcionArticulo(item.cantidad, item.formato),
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

/** Fila final con el total pagado en el comprobante. */
export function plantillaTotalComprobante(total) {
  return crearElemento(
    "div",
    "resumen-fila resumen-total",
    `Total: ${formatearPrecio(total ?? 0)}`
  );
}
