/**
 * ============================================================
 *  ver-contrasena.js — Mostrar u ocultar contraseñas
 * ============================================================
 *
 * Cada botón indica con data-ver-contrasena el id del campo que
 * controla. El texto del botón y sus atributos se mantienen
 * sincronizados con el estado del campo.
 */
document.addEventListener("DOMContentLoaded", () => {
  const botones = document.querySelectorAll("[data-ver-contrasena]");

  for (const boton of botones) {
    const input = document.getElementById(boton.dataset.verContrasena);

    if (!input) {
      continue;
    }

    boton.addEventListener("click", () => {
      const eraVisible = input.type === "text";

      input.type = eraVisible ? "password" : "text";
      boton.textContent = eraVisible ? "Mostrar" : "Ocultar";
      boton.setAttribute(
        "aria-label",
        eraVisible ? "Mostrar contraseña" : "Ocultar contraseña"
      );
      boton.setAttribute("aria-pressed", String(!eraVisible));
    });
  }
});
