/**
 * URL base de la API de Librería Raudskinna (Spring Boot con JWT).
 */
const BASE_URL = "http://localhost:8080/api";

/** Tiempo máximo de espera antes de mostrar un error de conexión. */
const TIEMPO_ESPERA_MS = 10000;

/**
 * ============================================================
 *  AuthService — Inicio de sesión, registro y sesión
 * ============================================================
 *
 * La API responde al login con:
 *   { accessToken, tokenType, expiresIn }
 *
 * Guardamos en localStorage:
 *   - token → se envía como Authorization: Bearer <token>
 *   - user  → datos mínimos de la sesión para mostrar al cliente
 */
class AuthService {
  /**
   * Inicia sesión contra la API.
   *
   * @param {string} correo Correo del cliente.
   * @param {string} contrasena Contraseña del cliente.
   * @returns {Promise<Object>} Datos mínimos de la sesión.
   */
  static async login(correo, contrasena) {
    const datos = await this.peticion(
      "/auth/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ correo, contrasena }),
      },
      "No se pudo iniciar sesión."
    );

    if (!datos.accessToken) {
      throw new Error("La API no devolvió un token válido.");
    }

    const usuario = {
      correo,
      tokenType: datos.tokenType || "Bearer",
      expiresAt: Date.now() + Number(datos.expiresIn || 0) * 1000,
    };

    localStorage.setItem("token", datos.accessToken);
    localStorage.setItem("user", JSON.stringify(usuario));

    return usuario;
  }

  /**
   * Registra una nueva cuenta de cliente.
   *
   * La API responde con los datos públicos del usuario, pero no inicia
   * sesión automáticamente: el cliente debe iniciar sesión después.
   *
   * @param {Object} registro { nombre, correo, contrasena, telefono }
   * @returns {Promise<Object>} Usuario creado.
   */
  static async registrar(registro) {
    return this.peticion(
      "/auth/registro",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registro),
      },
      "No se pudo crear la cuenta."
    );
  }

  /**
   * Ejecuta una petición y traduce los fallos de red a mensajes claros.
   *
   * @param {string} ruta Ruta relativa dentro de /api.
   * @param {Object} opciones Opciones del fetch.
   * @param {string} mensajePorDefecto Mensaje si la API no envía uno.
   * @returns {Promise<any>} Datos de la respuesta.
   */
  static async peticion(ruta, opciones, mensajePorDefecto) {
    const controlador = new AbortController();
    const temporizador = setTimeout(
      () => controlador.abort(),
      TIEMPO_ESPERA_MS
    );

    let respuesta;

    try {
      respuesta = await fetch(`${BASE_URL}${ruta}`, {
        ...opciones,
        signal: controlador.signal,
      });
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(
          "La conexión tardó demasiado. Revisa que el backend esté encendido e inténtalo de nuevo."
        );
      }

      throw new Error(
        "No se pudo conectar con el backend en http://localhost:8080. " +
          "Verifica que esté encendido y que el frontend se abra con Live Server."
      );
    } finally {
      clearTimeout(temporizador);
    }

    return this.handleResponse(respuesta, mensajePorDefecto);
  }

  /**
   * Revisa la respuesta de la API y extrae el mensaje de error.
   *
   * @param {Response} respuesta Respuesta del fetch.
   * @param {string} mensajePorDefecto Mensaje si la API no envía uno.
   * @returns {Promise<any>} Datos de la respuesta.
   */
  static async handleResponse(respuesta, mensajePorDefecto) {
    let datos = null;

    try {
      datos = await respuesta.json();
    } catch {
      // La respuesta puede no ser JSON (por ejemplo, un error del servidor).
    }

    if (!respuesta.ok) {
      const mensajeApi = datos?.mensaje || datos?.error;

      if (respuesta.status === 401) {
        this.logout();
        throw new Error(mensajeApi || "Correo o contraseña incorrectos.");
      }

      if (respuesta.status === 409) {
        throw new Error(mensajeApi || "El correo ya está registrado.");
      }

      if (respuesta.status === 500) {
        throw new Error(
          mensajeApi || "El servidor tuvo un problema. Inténtalo más tarde."
        );
      }

      throw new Error(mensajeApi || mensajePorDefecto);
    }

    return datos;
  }

  /** Borra la sesión del localStorage. */
  static logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  /** ¿Hay una sesión vigente? */
  static isAuthenticated() {
    if (!this.getToken()) {
      return false;
    }

    const usuario = this.getUser();

    if (
      usuario?.expiresAt &&
      Date.now() >= Number(usuario.expiresAt)
    ) {
      this.logout();
      return false;
    }

    return true;
  }

  /** @returns {string|null} El token guardado. */
  static getToken() {
    return localStorage.getItem("token");
  }

  /** @returns {Object|null} Datos mínimos de la sesión. */
  static getUser() {
    try {
      const usuario = localStorage.getItem("user");
      return usuario ? JSON.parse(usuario) : null;
    } catch {
      return null;
    }
  }
}

export default AuthService;
