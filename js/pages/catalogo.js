import { consultarCatalogo } from "../services/CatalogoService.js";
import { renderizarLibros } from "../ui/tarjetas.js";

/**
 * ============================================================
 *  catalogo.js — Controlador de pages/catalogo.html
 * ============================================================
 *
 * Lee los filtros de la URL, pide los resultados a /api/catalogo
 * y pinta las tarjetas. El formulario usa GET, así que al enviarlo
 * recarga la misma vista con los parámetros elegidos.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const formulario = document.querySelector(".filtros");
  const lista = document.getElementById("lista-libros");
  const conteo = document.getElementById("conteo-libros");
  const mensaje = document.getElementById("mensaje-vacio");

  if (!formulario || !lista || !conteo || !mensaje) {
    return;
  }

  const parametros = new URLSearchParams(window.location.search);
  const filtros = {
    q: parametros.get("q") ?? "",
    categoria: parametros.get("categoria") ?? "",
    autor: parametros.get("autor") ?? "",
    orden: parametros.get("orden") ?? "relevancia",
  };

  for (const [nombre, valor] of Object.entries(filtros)) {
    const campo = formulario.elements[nombre];

    if (campo) {
      campo.value = valor;
    }
  }

  try {
    const catalogo = await consultarCatalogo(filtros);
    const libros = catalogo.libros ?? [];

    poblarSelect(
      formulario.elements.categoria,
      catalogo.categorias ?? [],
      filtros.categoria,
      "Todas las categorías"
    );
    poblarSelect(
      formulario.elements.autor,
      catalogo.autores ?? [],
      filtros.autor,
      "Todos los autores"
    );

    renderizarLibros(lista, libros, {
      rutaDetalle: "detalle-libro.html?id=",
      portadaFallback: "../assets/portadas/raudskinna.png",
    });

    conteo.textContent = `${libros.length} ${libros.length === 1 ? "libro" : "libros"}`;
    mensaje.hidden = libros.length > 0;
  } catch (error) {
    console.error("No se pudo cargar el catálogo:", error);
    mensaje.textContent = "No se pudo cargar el catálogo.";
    mensaje.hidden = false;
  }
});

/** Sustituye las opciones de un <select> conservando la selección actual. */
function poblarSelect(select, valores, seleccionado, textoVacio) {
  if (!select) {
    return;
  }

  const opciones = [
    crearOpcion("", textoVacio),
    ...valores.map((valor) => crearOpcion(valor, valor)),
  ];

  select.replaceChildren(...opciones);
  select.value = seleccionado ?? "";
}

/** Crea una <option> sin interpolar HTML. */
function crearOpcion(valor, texto) {
  const opcion = document.createElement("option");
  opcion.value = valor;
  opcion.textContent = texto;
  return opcion;
}
