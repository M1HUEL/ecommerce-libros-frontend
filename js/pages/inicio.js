import { consultarCatalogo } from "../services/CatalogoService.js?v=2";
import { renderizarLibros } from "../ui/tarjetas.js";
import { crearCargando } from "../ui/cargando.js";

/**
 * ============================================================
 *  inicio.js — Controlador de index.html
 * ============================================================
 *
 * Carga los primeros libros del catálogo público para la sección
 * de destacados. El buscador del hero redirige a catalogo.html
 * con el parámetro q, que ya será interpretado por esa vista.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const lista = document.getElementById("lista-destacados");
  const estado = document.getElementById("estado-destacados");

  if (!lista || !estado) {
    return;
  }

  estado.hidden = false;
  estado.replaceChildren(crearCargando("Cargando destacados…"));

  const opciones = {
    rutaDetalle: "pages/detalle-libro.html?id=",
    portadaFallback: "assets/portadas/raudskinna.png",
  };

  try {
    const catalogo = await consultarCatalogo({ orden: "relevancia" });
    const libros = (catalogo.libros ?? []).slice(0, 3);

    estado.hidden = true;

    if (libros.length === 0) {
      mostrarMensaje(estado, "Todavía no hay libros disponibles en el catálogo.");
      return;
    }

    renderizarLibros(lista, libros, opciones);
  } catch (error) {
    console.error("No se pudieron cargar los destacados:", error);
    mostrarMensaje(estado, "No se pudieron cargar los destacados.");
  }
});

/** Sustituye el spinner por un mensaje visible. */
function mostrarMensaje(estado, mensaje) {
  estado.hidden = false;
  estado.replaceChildren(document.createTextNode(mensaje));
}
