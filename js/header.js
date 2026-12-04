import AuthService from "./services/AuthService.js";
import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "./services/CarritoService.js";

/**
 * ============================================================
 *  header.js — Menú y sesión compartidos por todas las vistas
 * ============================================================
 *
 * En pantallas pequeñas el botón abre el menú principal a pantalla
 * completa. En escritorio los estilos lo ocultan y el menú se muestra
 * siempre. También adapta el enlace de acceso según la sesión.
 */
/** Icono de perfil construido con nodos, sin innerHTML. */
function crearIconoPerfil() {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");

  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const cabeza = document.createElementNS(NS, "circle");
  cabeza.setAttribute("cx", "12");
  cabeza.setAttribute("cy", "8");
  cabeza.setAttribute("r", "4");

  const cuerpo = document.createElementNS(NS, "path");
  cuerpo.setAttribute("d", "M4 21a8 8 0 0 1 16 0");

  svg.append(cabeza, cuerpo);
  return svg;
}

/** Texto visible del botón de perfil. */
function crearTextoPerfil() {
  const span = document.createElement("span");
  span.textContent = "Perfil";
  return span;
}

document.addEventListener("DOMContentLoaded", () => {
  const boton = document.querySelector(".menu-hamburguesa");
  const menu = document.getElementById("menu-principal");

  if (!boton || !menu) {
    return;
  }

  const acciones = document.querySelector(".acciones-encabezado");
  const ingresar = acciones?.querySelector(".accion-ingresar");
  const cerrarSesion = acciones?.querySelector(".accion-cerrar");
  const botonCarrito = acciones?.querySelector(".boton-carrito");

  if (ingresar && cerrarSesion) {
    const autenticado = AuthService.isAuthenticated();

    ingresar.hidden = autenticado;
    cerrarSesion.hidden = !autenticado;

    // El acceso al perfil solo existe mientras haya una sesión vigente.
    if (autenticado) {
      const enPages = window.location.pathname.includes("/pages/");
      const perfil = document.createElement("a");

      perfil.className = "boton boton-claro accion-perfil";
      perfil.href = enPages ? "mi-perfil.html" : "pages/mi-perfil.html";
      perfil.setAttribute("aria-label", "Perfil");
      perfil.append(crearIconoPerfil(), crearTextoPerfil());

      if (window.location.pathname.endsWith("/mi-perfil.html")) {
        perfil.setAttribute("aria-current", "page");
      }

      // Orden del encabezado: perfil, carrito y cerrar sesión.
      if (botonCarrito) {
        botonCarrito.before(perfil);
        botonCarrito.after(cerrarSesion);
      } else {
        cerrarSesion.before(perfil);
      }
    }

    cerrarSesion.addEventListener("click", () => {
      AuthService.logout();
      window.location.href =
        document.querySelector(".logo")?.getAttribute("href") || "index.html";
    });
  }

  /**
   * Muestra cuántas unidades hay en el carrito. El número se actualiza
   * cuando CarritoService guarda cambios, sin recargar la página.
   */
  function actualizarContadorCarrito() {
    if (!botonCarrito) {
      return;
    }

    const unidades = CarritoService.contarUnidades();
    let contador = botonCarrito.querySelector(".contador-carrito");

    if (!contador) {
      contador = document.createElement("span");
      contador.className = "contador-carrito";
      contador.setAttribute("aria-hidden", "true");
      botonCarrito.append(contador);
    }

    contador.textContent = String(unidades);
    contador.hidden = unidades === 0;
    botonCarrito.setAttribute(
      "aria-label",
      unidades === 0
        ? "Carrito"
        : `Carrito, ${unidades} ${unidades === 1 ? "artículo" : "artículos"}`
    );
  }

  actualizarContadorCarrito();
  document.addEventListener(
    EVENTO_CARRITO_ACTUALIZADO,
    actualizarContadorCarrito
  );

  /**
   * Abre o cierra el menú y mantiene sincronizados los atributos
   * de accesibilidad del botón.
   */
  function establecerMenu(abierto) {
    document.body.classList.toggle("menu-abierto", abierto);
    boton.setAttribute("aria-expanded", String(abierto));
    boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  }

  boton.addEventListener("click", () => {
    establecerMenu(!document.body.classList.contains("menu-abierto"));
  });

  // Al elegir una opción se cierra antes de navegar.
  menu.addEventListener("click", (evento) => {
    if (evento.target.closest("a")) {
      establecerMenu(false);
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      establecerMenu(false);
    }
  });

  // Evita que el menú quede abierto al volver a tamaño de escritorio.
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) {
      establecerMenu(false);
    }
  });
});
