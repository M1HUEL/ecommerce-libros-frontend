import AuthService from "./AuthService.js?v=2";

/**
 * ============================================================
 *  DireccionesService.js — Direcciones del cliente autenticado
 * ============================================================
 *
 * Todas las operaciones requieren JWT y pasan por
 * AuthService.peticionAutenticada.
 */

/** GET /api/direcciones */
export function listarDirecciones() {
  return AuthService.peticionAutenticada(
    "/direcciones",
    {},
    "No se pudieron cargar las direcciones."
  );
}

/**
 * POST /api/direcciones o PUT /api/direcciones/{id}.
 *
 * @param {Object} datos Campos del formulario de dirección.
 * @param {number|null} id Identificador cuando se está editando.
 */
export function guardarDireccion(datos, id = null) {
  const editando = id != null;

  return AuthService.peticionAutenticada(
    editando ? `/direcciones/${encodeURIComponent(id)}` : "/direcciones",
    {
      method: editando ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    },
    editando
      ? "No se pudo actualizar la dirección."
      : "No se pudo guardar la dirección."
  );
}

/** DELETE /api/direcciones/{id} */
export function eliminarDireccion(id) {
  return AuthService.peticionAutenticada(
    `/direcciones/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "No se pudo eliminar la dirección."
  );
}
