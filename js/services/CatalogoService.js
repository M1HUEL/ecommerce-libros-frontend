/**
 * ============================================================
 *  CatalogoService.js — Acceso público al catálogo de la API
 * ============================================================
 *
 * Los endpoints son públicos, pero si hay sesión se envía el Bearer
 * de forma centralizada a través de AuthService.
 * Las portadas pueden venir como ruta relativa (/uploads/...),
 * como URL absoluta o ser nulas; urlImagen las deja listas para
 * usar en un <img> del frontend.
 */

import AuthService from "./AuthService.js?v=2";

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

  return AuthService.peticion(
    `/catalogo${consulta ? `?${consulta}` : ""}`,
    { method: "GET" },
    "No se pudo cargar el catálogo."
  );
}

/**
 * Consulta el detalle público de un libro, incluidos sus formatos.
 *
 * @param {number|string} id Identificador del libro.
 * @returns {Promise<Object>} Libro con formatos y precios.
 */
export function consultarLibro(id) {
  return AuthService.peticion(
    `/libros/${encodeURIComponent(id)}`,
    { method: "GET" },
    "No se pudo cargar el libro."
  );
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
 * Distingue entre las imágenes de demostración almacenadas en el frontend,
 * las URLs externas (como Cloudinary) y los recursos del backend.
 *
 * @param {string | null} referencia Referencia recibida desde la API.
 * @param {string} fallback Imagen alternativa cuando no existe referencia.
 * @returns {string} URL que utilizará el elemento <img>.
 */
export function urlImagen(referencia, fallback = ""){
  // Si el libro no tiene portada, utilizamos la imagen alternativa.
  if (!referencia) {
    return fallback;
  }

  // Las URLs externas, incluyendo Cloudinary, se utilizan sin modificaciones.
  if (/^https?:\/\//i.test(referencia)) {
    return referencia;
  }

  // Las portadas del catálogo de demostración se encuentran en el frontend.
  // La API conserva la ruta histórica /img/portadas/, por lo que la adaptamos.
  if (referencia.startsWith("/img/portadas/")) {
    return referencia.replace(
        "/img/portadas/",
        "/assets/portadas/"
    );
  }

  // Los demás recursos que comienzan con "/" pertenecen al backend.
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
