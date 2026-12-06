import AuthService from "./AuthService.js?v=3";

/**
 * ============================================================
 *  CheckoutService.js — Confirmación real de la orden
 * ============================================================
 *
 * El backend confirma su propio carrito (/api/carrito), mientras
 * que la tienda guarda el carrito en localStorage. Antes de crear
 * la orden se sincronizan los artículos: se elimina lo que el
 * servidor tenga y se envían los artículos actuales del cliente.
 */

const RUTA_CARRITO = "/carrito";
const RUTA_ORDENES = "/ordenes";

/** Sincroniza el carrito local con el carrito del servidor. */
export async function sincronizarCarrito(items) {
  const carrito = await AuthService.peticionAutenticada(
    RUTA_CARRITO,
    {},
    "No se pudo consultar el carrito del servidor."
  );

  const actuales = Array.isArray(carrito?.items) ? carrito.items : [];

  // Se eliminan primero para que POST no acumule cantidades.
  for (const item of actuales) {
    await AuthService.peticionAutenticada(
      `${RUTA_CARRITO}/items/${item.formatoLibroId}`,
      { method: "DELETE" },
      "No se pudo limpiar el carrito del servidor."
    );
  }

  for (const item of items) {
    await AuthService.peticionAutenticada(
      `${RUTA_CARRITO}/items`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formatoLibroId: item.formatoLibroId,
          cantidad: item.cantidad,
        }),
      },
      "No se pudo sincronizar el carrito con el servidor."
    );
  }
}

/**
 * Crea la orden en el backend con la dirección y el método de pago.
 *
 * @returns {Promise<Object>} { ordenId, fecha, estado, total }
 */
export async function confirmarOrden(direccionId, metodoPago) {
  return AuthService.peticionAutenticada(
    RUTA_ORDENES,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        direccionId: direccionId || null,
        metodoPago,
      }),
    },
    "No se pudo confirmar la orden."
  );
}
