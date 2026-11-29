import AuthService from "./services/AuthService.js";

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

  if (!boton || !menu) {
    return;
  }

  const acciones = document.querySelector(".acciones-encabezado");
  const ingresar = acciones?.querySelector(".accion-ingresar");
  const cerrarSesion = acciones?.querySelector(".accion-cerrar");

  if (ingresar && cerrarSesion) {
    const autenticado = AuthService.isAuthenticated();

    ingresar.hidden = autenticado;
    cerrarSesion.hidden = !autenticado;

    cerrarSesion.addEventListener("click", () => {
      AuthService.logout();
      window.location.href =
        document.querySelector(".logo")?.getAttribute("href") || "index.html";
    });
  }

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
