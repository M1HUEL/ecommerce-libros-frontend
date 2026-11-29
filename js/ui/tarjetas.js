/**
 * ============================================================
 *  tarjetas.js — Tarjetas de libro reutilizables
 * ============================================================
 *
 * Construye el mismo marcado que ya usan index.html y catalogo.html
 * a partir de la respuesta de /api/catalogo. Se usan nodos del DOM
 * en lugar de innerHTML para no interpretar texto que venga de la API.
 */

import { formatearPrecio, urlImagen } from "../services/CatalogoService.js";

/**
 * @param {object} entrada Elemento de LibroCatalogoDTO.
 * @param {{rutaDetalle: string, portadaFallback?: string}} opciones
 * @returns {HTMLLIElement}
 */
export function crearTarjetaLibro(entrada, opciones) {
  const libro = entrada.libro ?? {};
  const item = document.createElement("li");
  item.className = "libro";

  if (!entrada.disponible) {
    item.classList.add("libro-agotado");
  }

  const portada = document.createElement("div");
  portada.className = "portada";

  const imagen = document.createElement("img");
  imagen.src = urlImagen(libro.portadaUrl, opciones.portadaFallback ?? "");
  imagen.alt = `Portada de ${libro.titulo ?? "libro"}`;
  imagen.loading = "lazy";
  portada.append(imagen);

  const titulo = document.createElement("h3");
  titulo.textContent = libro.titulo ?? "";

  const autor = document.createElement("p");
  autor.className = "autor";
  autor.textContent = (libro.autores ?? []).join(", ");

  const categoria = document.createElement("p");
  categoria.className = "etiqueta-categoria";
  categoria.textContent = libro.categoria ?? "";

  const informacion = document.createElement("div");
  informacion.className = "informacion-comercial";

  const precio = document.createElement("p");
  precio.className = "precio";
  if (entrada.precioDesde != null) {
    precio.append("Desde ");
    const fuerte = document.createElement("strong");
    fuerte.textContent = formatearPrecio(entrada.precioDesde);
    precio.append(fuerte);
  } else {
    precio.textContent = "Sin presentaciones disponibles";
  }
  informacion.append(precio);

  const enlace = document.createElement("a");
  enlace.className = "boton boton-primario";
  enlace.href = `${opciones.rutaDetalle}${libro.id ?? ""}`;
  enlace.textContent = "Ver detalle";

  item.append(portada, titulo, autor, categoria, informacion, enlace);
  return item;
}

/** Sustituye el contenido de una lista por las tarjetas indicadas. */
export function renderizarLibros(destino, libros, opciones) {
  destino.replaceChildren(
    ...libros.map((entrada) => crearTarjetaLibro(entrada, opciones))
  );
}
