import AuthService from "./services/AuthService.js?v=3";
import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "./services/CarritoService.js?v=2";

/**
 * ============================================================
 *  header.js — Menú y sesión compartidos por todas las vistas
 * ============================================================
 *
 * En pantallas pequeñas el botón abre el menú principal a pantalla
 * completa. En escritorio los estilos lo ocultan y el menú se muestra
 * siempre. También adapta el enlace de acceso según la sesión.
 */
document.addEventListener("DOMContentLoaded", () => {
  const boton = document.querySelector(".menu-hamburguesa");
  const menu = document.getElementById("menu-principal");
  const acciones = document.querySelector(".acciones-encabezado");

  if (!boton || !menu || !acciones) {
    return;
  }

  const ingresar = acciones.querySelector(".accion-ingresar");
  const cerrarSesion = acciones.querySelector(".accion-cerrar");
  const botonCarrito = acciones.querySelector(".boton-carrito");
  let perfil = null;

  // Contenedor que recibe las acciones de sesión dentro del menú móvil.
  const menuAcciones = document.createElement("div");
  menuAcciones.className = "menu-acciones";
  menu.append(menuAcciones);

  if (ingresar && cerrarSesion) {
    const autenticado = AuthService.isAuthenticated();

    ingresar.hidden = autenticado;
    cerrarSesion.hidden = !autenticado;

    // El acceso al perfil solo existe mientras haya una sesión vigente.
    if (autenticado) {
      const enPages = window.location.pathname.includes("/pages/");
      perfil = document.createElement("a");

      perfil.className = "boton boton-claro accion-perfil";
      perfil.href = enPages ? "mi-perfil.html" : "pages/mi-perfil.html";
      perfil.textContent = "Perfil";

      if (window.location.pathname.endsWith("/mi-perfil.html")) {
        perfil.setAttribute("aria-current", "page");
      }
    }

    cerrarSesion.addEventListener("click", () => {
      AuthService.logout();
      window.location.href =
        document.querySelector(".logo")?.getAttribute("href") || "index.html";
    });
  }

  /**
   * En móvil las acciones de sesión se mueven dentro del menú para que
   * la barra superior solo conserve el logo y la hamburguesa. En
   * escritorio vuelven a su lugar en el encabezado.
   */
  const accionesNavegacion = [
    ingresar,
    perfil,
    botonCarrito,
    cerrarSesion,
  ].filter(Boolean);
  const mediaMovil = window.matchMedia("(max-width: 760px)");

  function aplicarDisposicion() {
    for (const elemento of accionesNavegacion) {
      if (mediaMovil.matches) {
        menuAcciones.append(elemento);
      } else {
        acciones.insertBefore(elemento, boton);
      }
    }
  }

  aplicarDisposicion();
  mediaMovil.addEventListener("change", aplicarDisposicion);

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
