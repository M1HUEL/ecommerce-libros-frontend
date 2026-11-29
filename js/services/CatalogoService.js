/**
 * ============================================================
 *  CatalogoService.js — Acceso público al catálogo de la API
 * ============================================================
 *
 * El endpoint es público, por lo que no se envía token.
 * Las portadas pueden venir como ruta relativa (/uploads/...),
 * como URL absoluta o ser nulas; urlImagen las deja listas para
 * usar en un <img> del frontend.
 */

const API_BASE = "http://localhost:8080/api";
const API_ORIGIN = "http://localhost:8080";

/**
 * Consulta el catálogo con filtros opcionales.
 *
 * @param {{q?: string, categoria?: string, autor?: string, orden?: string}} filtros
 * @returns {Promise<{libros: Array, categorias: string[], autores: string[]}>}
 */
export async function consultarCatalogo(filtros = {}) {
  const parametros = new URLSearchParams();

  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor != null && String(valor).trim() !== "") {
      parametros.set(clave, String(valor).trim());
    }
  }

  const consulta = parametros.toString();
  const respuesta = await fetch(
    `${API_BASE}/catalogo${consulta ? `?${consulta}` : ""}`
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar el catálogo. (${respuesta.status})`);
  }

  return respuesta.json();
}

/**
 * Consulta el detalle público de un libro, incluidos sus formatos.
 *
 * @param {number|string} id Identificador del libro.
 * @returns {Promise<Object>} Libro con formatos y precios.
 */
export async function consultarLibro(id) {
  const respuesta = await fetch(
    `${API_BASE}/libros/${encodeURIComponent(id)}`
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar el libro. (${respuesta.status})`);
  }

  return respuesta.json();
}

/** Traduce los valores del enum Formato del backend a texto visible. */
export function nombreFormato(formato) {
  const nombres = {
    PASTA_DURA: "Pasta dura",
    PASTA_BLANDA: "Pasta blanda",
    DIGITAL: "Digital",
  };

  const valor = String(formato ?? "");
  return nombres[valor] ?? valor.replaceAll("_", " ").toLowerCase();
}

/**
 * Convierte la referencia de portada devuelta por la API en una URL usable.
 *
 * @param {string | null} referencia
 * @param {string} fallback Ruta local cuando la API no devuelve portada.
 * @returns {string}
 */
export function urlImagen(referencia, fallback = "") {
  if (!referencia) {
    return fallback;
  }

  if (/^https?:\/\//i.test(referencia)) {
    return referencia;
  }

  return referencia.startsWith("/")
    ? `${API_ORIGIN}${referencia}`
    : referencia;
}

/** Formatea el precio usando el formato mexicano ya usado en las vistas. */
export function formatearPrecio(valor) {
  if (valor == null) {
    return "";
  }

  const numero = Number(valor);

  if (Number.isNaN(numero)) {
    return "";
  }

  const formato = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  });

  return `${formato.format(numero)} MXN`;
}
