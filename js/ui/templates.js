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
} from "../services/CatalogoService.js";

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

  const boton = crearElemento("button", "boton boton-claro", "Actualizar");
  boton.type = "submit";

  formulario.append(etiqueta, input, boton);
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

  tarjeta.dataset.formatoId = String(formato.id);
  tarjeta.dataset.libroId = String(libro.id);
  tarjeta.dataset.titulo = libro.titulo ?? "Libro";
  tarjeta.dataset.formato = String(formato.formato ?? "");
  tarjeta.dataset.precio = String(formato.precio ?? 0);
  tarjeta.dataset.portada = libro.portadaUrl ?? "";

  tarjeta.append(
    crearElemento("h3", "", nombre),
    crearPrecioFormato(formato.precio),
    crearElemento(
      "p",
      formato.disponible
        ? "formato-disponible etiqueta-disponible"
        : "formato-agotado etiqueta-agotado",
      formato.disponible ? "Disponible" : "Agotado"
    )
  );

  if (formato.disponible) {
    tarjeta.append(crearFormularioFormato(formato.id));
  }

  return tarjeta;
}

/** Importe del formato dentro de su tarjeta. */
function crearPrecioFormato(precio) {
  const contenedor = crearElemento("p", "formato-precio");
  const fuerte = crearElemento("strong", "", formatearPrecio(precio));
  contenedor.append(fuerte);
  return contenedor;
}

/** Formulario para elegir cantidad y agregar el formato al carrito. */
function crearFormularioFormato(formatoId) {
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
