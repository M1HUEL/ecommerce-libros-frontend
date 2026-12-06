import AlmacenamientoService from "./AlmacenamientoService.js?v=2";
import CarritoService from "./CarritoService.js?v=2";

/**
 * URL base de la API de Librería Raudskinna (Spring Boot con JWT).
 */
const BASE_URL = "http://localhost:8080/api";

/** Tiempo máximo de espera antes de mostrar un error de conexión. */
const TIEMPO_ESPERA_MS = 10000;

/** Mensaje cuando la API no entrega una causa clara del fallo. */
const MENSAJE_GENERAL = "Ocurrió un error inesperado.";

/** Errores esperados de la API: su mensaje es seguro y útil para el cliente. */
const ESTADOS_CON_MENSAJE = new Set([400, 401, 403, 404, 409]);

/** Página a la que se envía al cliente cuando no hay sesión. */
const RUTA_LOGIN = "iniciar-sesion.html";

/**
 * ============================================================
 *  AuthService — Inicio de sesión, registro, sesión y peticiones
 * ============================================================
 *
 * La API responde al login con:
 *   { accessToken, tokenType, expiresIn }
 *
 * Guardamos en localStorage:
 *   - token → se envía como Authorization: Bearer <token>
 *   - user  → datos mínimos de la sesión para mostrar al cliente
 *
 * Todas las peticiones de este servicio incluyen el Bearer cuando hay
 * una sesión vigente, incluso en los endpoints públicos. Solo se
 * omiten login y registro para no mezclar sesiones anteriores.
 */
class AuthService {
  /** Evita registrar varias veces los escuchas de sesión. */
  static vigilanciaInstalada = false;

  /** Temporizador que revisa la sesión mientras la página sigue abierta. */
  static temporizadorVigilancia = null;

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
      console.error("La API no devolvió un token válido.");
      throw new Error(MENSAJE_GENERAL);
    }

    const usuario = {
      correo,
      tokenType: datos.tokenType || "Bearer",
      expiresAt: Date.now() + Number(datos.expiresIn || 0) * 1000,
    };

    AlmacenamientoService.guardar("token", datos.accessToken);
    AlmacenamientoService.guardarJSON("user", usuario);

    // Si el carrito pertenece a otra cuenta, se vacía al iniciar sesión.
    CarritoService.asociarA(correo);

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
   * Obtiene los datos del perfil del cliente autenticado.
   *
   * @returns {Promise<Object>} Datos públicos de la cuenta.
   */
  static async obtenerPerfil() {
    return this.peticionAutenticada(
      "/perfil",
      { method: "GET" },
      "No se pudo cargar tu perfil."
    );
  }

  /**
   * Actualiza el nombre y el teléfono del cliente autenticado.
   *
   * @param {Object} datos { nombre, telefono }
   * @returns {Promise<Object>} Perfil actualizado.
   */
  static async actualizarPerfil(datos) {
    return this.peticionAutenticada(
      "/perfil",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datos),
      },
      "No se pudo actualizar tu perfil."
    );
  }

  /**
   * Cambia la contraseña del cliente autenticado.
   *
   * @param {Object} datos { contrasenaActual, contrasenaNueva }
   * @returns {Promise<void>}
   */
  static async cambiarContrasena(datos) {
    await this.peticionAutenticada(
      "/perfil/contrasena",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datos),
      },
      "No se pudo cambiar la contraseña."
    );
  }

  /**
   * Ejecuta una petición que requiere sesión. El token se agrega de
   * forma centralizada en peticion().
   *
   * @param {string} ruta Ruta relativa dentro de /api.
   * @param {Object} opciones Opciones del fetch.
   * @param {string} mensajePorDefecto Contexto si la API no envía uno.
   * @returns {Promise<any>} Datos de la respuesta.
   */
  static peticionAutenticada(
    ruta,
    opciones = {},
    mensajePorDefecto = "No se pudo completar la solicitud."
  ) {
    if (!this.isAuthenticated()) {
      throw new Error("Inicia sesión para continuar.");
    }

    return this.peticion(ruta, opciones, mensajePorDefecto);
  }

  /**
   * Comprueba que exista una sesión vigente. Si no, envía al
   * formulario de inicio de sesión y conserva la página actual
   * para volver después de autenticarse.
   *
   * @returns {boolean} true si la sesión es válida.
   */
  static exigirSesion() {
    this.vigilarSesion();

    if (this.isAuthenticated()) {
      return true;
    }

    this.redirigirAlLogin();
    return false;
  }

  /** Envía al inicio de sesión conservando la página actual. */
  static redirigirAlLogin() {
    if (window.location.pathname.endsWith(RUTA_LOGIN)) {
      return;
    }

    const destino =
      window.location.pathname.split("/").pop() + window.location.search;

    window.location.replace(
      `${RUTA_LOGIN}?redirect=${encodeURIComponent(destino)}`
    );
  }

  /**
   * Redirige si la sesión desaparece o expira mientras la página
   * sigue abierta. Se instala una sola vez por página.
   *
   * Además de los eventos del navegador, revisa la sesión cada
   * segundo: quitar el token desde las herramientas del navegador
   * o cerrar sesión en otra pestaña debe sacar al cliente de la
   * página protegida aunque no haya cambiado de pestaña.
   */
  static vigilarSesion() {
    if (this.vigilanciaInstalada) {
      return;
    }

    this.vigilanciaInstalada = true;

    const verificar = () => {
      if (!this.isAuthenticated()) {
        this.redirigirAlLogin();
      }
    };

    window.addEventListener("focus", verificar);
    window.addEventListener("pageshow", verificar);
    window.addEventListener("storage", (evento) => {
      if (evento.key === "token" || evento.key === "user") {
        verificar();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        verificar();
      }
    });

    this.temporizadorVigilancia = setInterval(verificar, 1000);
  }

  /**
   * Agrega el Bearer a las opciones cuando hay una sesión vigente.
   * Login y registro quedan fuera para no enviar un token anterior.
   */
  static conToken(ruta, opciones = {}) {
    const headers = new Headers(opciones.headers || {});

    if (
      !headers.has("Authorization") &&
      !ruta.startsWith("/auth/") &&
      this.isAuthenticated()
    ) {
      headers.set("Authorization", `Bearer ${this.getToken()}`);
    }

    return { ...opciones, headers };
  }

  /**
   * Ejecuta una petición, registra el detalle en consola y muestra
   * un mensaje breve al cliente cuando falla.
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
        ...this.conToken(ruta, opciones),
        signal: controlador.signal,
      });
    } catch (error) {
      console.error("Fallo de conexión con la API:", error);
      throw new Error(MENSAJE_GENERAL);
    } finally {
      clearTimeout(temporizador);
    }

    return this.handleResponse(respuesta, mensajePorDefecto);
  }

  /**
   * Descarga un archivo protegido por JWT. Usa el mismo header Bearer
   * que el resto de la API y devuelve un Blob para crear la descarga
   * en el navegador sin exponer el token en la URL.
   *
   * @param {string} ruta Ruta relativa dentro de /api.
   * @param {string} mensajePorDefecto Mensaje si la API no envía uno.
   * @returns {Promise<Blob>} Contenido del archivo.
   */
  static async peticionArchivo(
    ruta,
    mensajePorDefecto = "No se pudo descargar el archivo."
  ) {
    const controlador = new AbortController();
    const temporizador = setTimeout(
      () => controlador.abort(),
      TIEMPO_ESPERA_MS
    );

    try {
      const respuesta = await fetch(`${BASE_URL}${ruta}`, {
        ...this.conToken(ruta, { method: "GET" }),
        signal: controlador.signal,
      });

      if (!respuesta.ok) {
        await this.handleResponse(respuesta, mensajePorDefecto);
        throw new Error(MENSAJE_GENERAL);
      }

      return await respuesta.blob();
    } catch (error) {
      if (error.name === "AbortError") {
        console.error("Tiempo de espera agotado al descargar:", error);
        throw new Error(MENSAJE_GENERAL);
      }

      throw error;
    } finally {
      clearTimeout(temporizador);
    }
  }

  /**
   * Revisa la respuesta de la API. Muestra el mensaje del backend en los
   * errores esperados (validación, credenciales, conflictos) y deja el
   * detalle en consola para los fallos inesperados.
   *
   * @param {Response} respuesta Respuesta del fetch.
   * @param {string} mensajePorDefecto Contexto para el registro en consola.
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
      const mensajeApi =
        typeof datos?.mensaje === "string" ? datos.mensaje.trim() : "";

      if (respuesta.status === 401) {
        this.logout();
        this.redirigirAlLogin();
      }

      if (ESTADOS_CON_MENSAJE.has(respuesta.status) && mensajeApi) {
        throw new Error(mensajeApi);
      }

      console.error(
        mensajePorDefecto,
        respuesta.status,
        mensajeApi || datos?.error || ""
      );

      throw new Error(MENSAJE_GENERAL);
    }

    return datos;
  }

  /** Borra la sesión, el carrito y el comprobante del cliente. */
  static logout() {
    const teniaSesion = Boolean(AlmacenamientoService.obtener("token"));

    AlmacenamientoService.eliminar("token");
    AlmacenamientoService.eliminar("user");

    // El comprobante local pertenece a la cuenta que acaba de salir.
    AlmacenamientoService.eliminar("ordenesLocales");

    // El carrito local no debe pasar de una cuenta a otra.
    if (teniaSesion) {
      CarritoService.limpiarSesion();
    }

    if (this.temporizadorVigilancia !== null) {
      clearInterval(this.temporizadorVigilancia);
      this.temporizadorVigilancia = null;
    }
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
    return AlmacenamientoService.obtener("token");
  }

  /** @returns {Object|null} Datos mínimos de la sesión. */
  static getUser() {
    return AlmacenamientoService.obtenerJSON("user");
  }
}

export default AuthService;
