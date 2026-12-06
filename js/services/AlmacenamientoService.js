/**
 * ============================================================
 *  AlmacenamientoService.js — localStorage codificado en Base64
 * ============================================================
 *
 * Centraliza la lectura y escritura de localStorage para que los
 * valores no queden legibles a simple vista en las herramientas del
 * navegador.
 *
 * Se usa btoa/atob, que son una codificación Base64, no un cifrado:
 * cualquiera puede decodificar el contenido. No debe usarse para
 * guardar información que requiera protección real.
 *
 * Los valores nuevos se guardan con el prefijo "b64:". Si una clave
 * todavía contiene un valor antiguo sin codificar, se devuelve tal
 * cual para no perder la sesión ni el carrito existentes.
 */

/** Marca que identifica los valores codificados por este servicio. */
const PREFIJO = "b64:";

/** Convierte texto UTF-8 a Base64. */
function codificar(texto) {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";

  bytes.forEach((byte) => {
    binario += String.fromCharCode(byte);
  });

  return btoa(binario);
}

/** Convierte Base64 a texto UTF-8. */
function decodificar(base64) {
  const binario = atob(base64);
  const bytes = Uint8Array.from(binario, (caracter) =>
    caracter.charCodeAt(0)
  );

  return new TextDecoder().decode(bytes);
}

class AlmacenamientoService {
  /**
   * Guarda un valor de texto codificado en Base64.
   *
   * @param {string} clave Clave de localStorage.
   * @param {string} valor Valor que se desea guardar.
   */
  static guardar(clave, valor) {
    localStorage.setItem(clave, PREFIJO + codificar(String(valor)));
  }

  /**
   * Lee una clave y decodifica su valor cuando fue guardado por este
   * servicio. Los valores antiguos sin prefijo se devuelven sin cambios.
   *
   * @param {string} clave Clave de localStorage.
   * @returns {string|null} Valor decodificado o null si no existe.
   */
  static obtener(clave) {
    const guardado = localStorage.getItem(clave);

    if (guardado === null) {
      return null;
    }

    if (!guardado.startsWith(PREFIJO)) {
      return guardado;
    }

    try {
      return decodificar(guardado.slice(PREFIJO.length));
    } catch (error) {
      console.error(`No se pudo decodificar "${clave}":`, error);
      return null;
    }
  }

  /** Elimina una clave de localStorage. */
  static eliminar(clave) {
    localStorage.removeItem(clave);
  }

  /** Guarda un valor como JSON codificado. */
  static guardarJSON(clave, valor) {
    this.guardar(clave, JSON.stringify(valor));
  }

  /**
   * Lee y decodifica un valor JSON.
   *
   * @param {string} clave Clave de localStorage.
   * @param {*} valorPorDefecto Valor devuelto si no existe o está dañado.
   * @returns {*} Contenido JSON o el valor por defecto.
   */
  static obtenerJSON(clave, valorPorDefecto = null) {
    const texto = this.obtener(clave);

    if (texto === null) {
      return valorPorDefecto;
    }

    try {
      return JSON.parse(texto);
    } catch (error) {
      console.error(`No se pudo leer el JSON de "${clave}":`, error);
      return valorPorDefecto;
    }
  }
}

export default AlmacenamientoService;
