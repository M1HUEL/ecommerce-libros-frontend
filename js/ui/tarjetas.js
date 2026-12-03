/**
 * ============================================================
 *  tarjetas.js — Tarjetas de libro reutilizables
 * ============================================================
 *
 * Pinta las tarjetas que usan index.html y catalogo.html a partir
 * de la respuesta de /api/catalogo. El marcado vive en templates.js.
 */

import { plantillaLibro } from "./templates.js";

/** Sustituye el contenido de una lista por las tarjetas indicadas. */
export function renderizarLibros(destino, libros, opciones) {
  destino.replaceChildren(
    ...libros.map((entrada) => plantillaLibro(entrada, opciones))
  );
}
