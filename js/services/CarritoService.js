/**
 * ============================================================
 *  CarritoService.js — Carrito persistente en localStorage
 * ============================================================
 *
 * El carrito se guarda bajo la clave "carrito" como un arreglo de
 * artículos. Cada artículo conserva los datos necesarios para
 * mostrarlo sin depender de la API:
 *
 *   {
 *     formatoLibroId, libroId, titulo, formato,
 *     precioUnitario, cantidad, portadaUrl
 *   }
 *
 * Al guardar se emite "carrito:actualizado" para que el header
 * pueda refrescar el contador sin recargar la página.
 */

/** Clave única usada en localStorage. */
const CLAVE_CARRITO = "carrito";

/**
 * Correo de la cuenta dueña del carrito actual. Permite detectar
 * cuando otra persona inicia sesión en el mismo navegador.
 */
const CLAVE_DUENO = "carritoDueno";

/** Nombre del evento que avisa a otras vistas del cambio. */
export const EVENTO_CARRITO_ACTUALIZADO = "carrito:actualizado";

/** Límite práctico por artículo para evitar cantidades absurdas. */
const CANTIDAD_MAXIMA = 99;

/** Convierte un valor a entero positivo, o devuelve null si no lo es. */
function enteroPositivo(valor) {
  const numero = Number(valor);

  if (!Number.isInteger(numero) || numero <= 0) {
    return null;
  }

  return numero;
}

/** Normaliza un artículo recuperado de localStorage o de la vista. */
function normalizarItem(item) {
  return {
    formatoLibroId: enteroPositivo(item.formatoLibroId),
    libroId: enteroPositivo(item.libroId),
    titulo: String(item.titulo ?? "Libro"),
    formato: String(item.formato ?? ""),
    precioUnitario: Number(item.precioUnitario) || 0,
    cantidad: Math.min(
      CANTIDAD_MAXIMA,
      Math.max(1, Math.trunc(Number(item.cantidad) || 1))
    ),
    portadaUrl: typeof item.portadaUrl === "string" ? item.portadaUrl : "",
  };
}

/** Descarta artículos incompletos o corruptos. */
function esItemValido(item) {
  return (
    item &&
    typeof item === "object" &&
    enteroPositivo(item.formatoLibroId) !== null &&
    Number.isFinite(Number(item.precioUnitario)) &&
    Number(item.precioUnitario) >= 0
  );
}

class CarritoService {
  /** @returns {Array<Object>} Copia de los artículos guardados. */
  static obtener() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE_CARRITO));

      if (!Array.isArray(datos)) {
        return [];
      }

      return datos.filter(esItemValido).map(normalizarItem);
    } catch (error) {
      console.error("No se pudo leer el carrito guardado:", error);
      return [];
    }
  }

  /**
   * Guarda los artículos y avisa al resto de la página.
   *
   * @param {Array<Object>} items Artículos a persistir.
   * @returns {Array<Object>} Los artículos guardados.
   */
  static guardar(items) {
    try {
      localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
    } catch (error) {
      console.error("No se pudo guardar el carrito:", error);
    }

    if (typeof document !== "undefined") {
      document.dispatchEvent(
        new CustomEvent(EVENTO_CARRITO_ACTUALIZADO, {
          detail: { items },
        })
      );
    }

    return items;
  }

  /**
   * Agrega un artículo. Si el formato ya está en el carrito,
   * suma la cantidad en lugar de duplicarlo.
   *
   * @param {Object} item Datos del formato elegido.
   * @param {number} cantidad Unidades a agregar.
   * @returns {Array<Object>} Carrito actualizado.
   */
  static agregar(item, cantidad = 1) {
    const articulo = normalizarItem({ ...item, cantidad });

    if (articulo.formatoLibroId === null) {
      throw new Error("El formato seleccionado no es válido.");
    }

    const items = this.obtener();
    const existente = items.find(
      (guardado) => guardado.formatoLibroId === articulo.formatoLibroId
    );

    if (existente) {
      existente.cantidad = Math.min(
        CANTIDAD_MAXIMA,
        existente.cantidad + articulo.cantidad
      );
    } else {
      items.push(articulo);
    }

    return this.guardar(items);
  }

  /**
   * Cambia la cantidad de un formato ya guardado.
   *
   * @param {number} formatoLibroId Identificador del formato.
   * @param {number} cantidad Nueva cantidad (mínimo 1).
   * @returns {Array<Object>} Carrito actualizado.
   */
  static actualizarCantidad(formatoLibroId, cantidad) {
    const id = enteroPositivo(formatoLibroId);
    const items = this.obtener();
    const articulo = items.find(
      (guardado) => guardado.formatoLibroId === id
    );

    if (articulo) {
      articulo.cantidad = Math.min(
        CANTIDAD_MAXIMA,
        Math.max(1, Math.trunc(Number(cantidad) || 1))
      );
    }

    return this.guardar(items);
  }

  /** Elimina un formato del carrito. */
  static eliminar(formatoLibroId) {
    const id = enteroPositivo(formatoLibroId);
    return this.guardar(
      this.obtener().filter(
        (guardado) => guardado.formatoLibroId !== id
      )
    );
  }

  /** Vacía por completo el carrito. */
  static vaciar() {
    return this.guardar([]);
  }

  /**
   * Vincula el carrito con la cuenta que inicia sesión.
   *
   * Un visitante anónimo conserva lo que agregó antes de entrar. Si el
   * carrito pertenece a otra cuenta, se vacía para que un cliente no
   * herede los artículos de otro en el mismo navegador.
   *
   * @param {string} correo Correo del cliente autenticado.
   */
  static asociarA(correo) {
    const dueno = String(correo ?? "").trim().toLowerCase();

    if (!dueno) {
      return;
    }

    let duenoAnterior = null;

    try {
      duenoAnterior = localStorage.getItem(CLAVE_DUENO);
    } catch (error) {
      console.error("No se pudo leer el dueño del carrito:", error);
    }

    if (duenoAnterior && duenoAnterior !== dueno) {
      this.vaciar();
    }

    try {
      localStorage.setItem(CLAVE_DUENO, dueno);
    } catch (error) {
      console.error("No se pudo guardar el dueño del carrito:", error);
    }
  }

  /** Vacía el carrito y olvida a su dueño al cerrar sesión. */
  static limpiarSesion() {
    this.vaciar();

    try {
      localStorage.removeItem(CLAVE_DUENO);
    } catch (error) {
      console.error("No se pudo olvidar el dueño del carrito:", error);
    }
  }

  /** @returns {number} Suma de unidades de todos los artículos. */
  static contarUnidades() {
    return this.obtener().reduce(
      (total, item) => total + item.cantidad,
      0
    );
  }

  /**
   * Calcula los importes del carrito.
   * No hay envío ni descuentos: subtotal y total coinciden.
   *
   * @returns {{subtotal: number, total: number}}
   */
  static calcularTotales() {
    const subtotal = this.obtener().reduce(
      (total, item) => total + item.precioUnitario * item.cantidad,
      0
    );

    return { subtotal, total: subtotal };
  }
}

export default CarritoService;
