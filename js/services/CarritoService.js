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
 *     precioUnitario, cantidad, existencias, portadaUrl
 *   }
 *
 * "existencias" guarda las unidades disponibles del formato físico
 * para poder validar cantidades sin volver a consultar la API. Es null
 * en los formatos digitales y en los artículos antiguos sin ese dato.
 *
 * Al guardar se emite "carrito:actualizado" para que el header
 * pueda refrescar el contador sin recargar la página.
 */

import AlmacenamientoService from "./AlmacenamientoService.js?v=2";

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

/**
 * Normaliza las existencias guardadas.
 *
 * Devuelve null cuando no hay un límite conocido: formatos digitales,
 * artículos antiguos o valores inválidos. Un cero es un límite válido.
 */
function normalizarExistencias(valor) {
  if (valor == null) {
    return null;
  }

  const numero = Number(valor);

  if (!Number.isInteger(numero) || numero < 0) {
    return null;
  }

  return numero;
}

/**
 * Límite efectivo de unidades para un artículo.
 *
 * Combina las existencias conocidas con el tope práctico del carrito.
 */
function limiteDe(item) {
  const existencias = normalizarExistencias(item?.existencias);

  return existencias === null
    ? CANTIDAD_MAXIMA
    : Math.min(CANTIDAD_MAXIMA, existencias);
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
    existencias: normalizarExistencias(item.existencias),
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
      const datos = AlmacenamientoService.obtenerJSON(CLAVE_CARRITO);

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
      AlmacenamientoService.guardarJSON(CLAVE_CARRITO, items);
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

    if (limiteDe(articulo) === 0) {
      throw new Error("El formato seleccionado ya no tiene existencias.");
    }

    // Nunca guardar más unidades de las disponibles, aunque la vista
    // no haya aplicado el límite.
    articulo.cantidad = Math.min(articulo.cantidad, limiteDe(articulo));

    const items = this.obtener();
    const existente = items.find(
      (guardado) => guardado.formatoLibroId === articulo.formatoLibroId
    );

    if (existente) {
      existente.existencias = articulo.existencias;
      existente.cantidad = Math.min(
        limiteDe(existente),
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
      const limite = Math.max(1, limiteDe(articulo));

      articulo.cantidad = Math.min(
        limite,
        Math.max(1, Math.trunc(Number(cantidad) || 1))
      );
    }

    return this.guardar(items);
  }

  /** @returns {number} Unidades ya guardadas para un formato. */
  static cantidadEnCarrito(formatoLibroId) {
    const articulo = this.obtener().find(
      (guardado) => guardado.formatoLibroId === enteroPositivo(formatoLibroId)
    );

    return articulo ? articulo.cantidad : 0;
  }

  /**
   * Revisa que ninguna línea supere sus existencias conocidas.
   *
   * Se usa antes del checkout para avisar al cliente sin esperar
   * el rechazo del servidor. Las existencias pueden haber cambiado
   * desde que se agregó el artículo, por lo que el servidor sigue
   * siendo la autoridad final.
   *
   * @returns {string|null} Mensaje de error, o null si todo está bien.
   */
  static validarExistencias() {
    const articulo = this.obtener().find(
      (guardado) =>
        Number.isInteger(guardado.existencias) &&
        guardado.cantidad > guardado.existencias
    );

    if (!articulo) {
      return null;
    }

    if (articulo.existencias === 0) {
      return `"${articulo.titulo}" ya no tiene ejemplares disponibles. Elimínalo del carrito para continuar.`;
    }

    const unidad = articulo.existencias === 1 ? "ejemplar" : "ejemplares";

    return `"${articulo.titulo}" solo tiene ${articulo.existencias} ${unidad} disponibles. Ajusta la cantidad antes de continuar.`;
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
      duenoAnterior = AlmacenamientoService.obtener(CLAVE_DUENO);
    } catch (error) {
      console.error("No se pudo leer el dueño del carrito:", error);
    }

    if (duenoAnterior && duenoAnterior !== dueno) {
      this.vaciar();
    }

    try {
      AlmacenamientoService.guardar(CLAVE_DUENO, dueno);
    } catch (error) {
      console.error("No se pudo guardar el dueño del carrito:", error);
    }
  }

  /** Vacía el carrito y olvida a su dueño al cerrar sesión. */
  static limpiarSesion() {
    this.vaciar();

    try {
      AlmacenamientoService.eliminar(CLAVE_DUENO);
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
