import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "../services/CarritoService.js?v=2";
import { formatearPrecio } from "../services/CatalogoService.js?v=2";
import { plantillaItemCarrito } from "../ui/templates.js";

/**
 * ============================================================
 *  carrito.js — Vista del carrito guardado en localStorage
 * ============================================================
 *
 * No consulta la API: los artículos ya guardan título, formato,
 * precio y portada cuando se agregan desde el detalle del libro.
 * Así el carrito sigue disponible al navegar entre páginas.
 */

document.addEventListener("DOMContentLoaded", () => {
  const lista = document.getElementById("lista-carrito");

  if (!lista) {
    return;
  }

  const vacio = document.getElementById("carrito-vacio");
  const contenido = document.getElementById("carrito-contenido");
  const conteo = document.getElementById("numero-articulos");
  const subtotal = document.getElementById("subtotal-carrito");
  const total = document.getElementById("total-carrito");
  const checkout = document.getElementById("boton-checkout");
  const vaciar = document.getElementById("boton-vaciar");
  const mensajeError = document.querySelector(".mensaje-error");

  const modal = document.getElementById("modal-vaciar");
  const cancelar = document.getElementById("cancelar-vaciar");
  const confirmar = document.getElementById("confirmar-vaciar");

  vaciar?.addEventListener("click", () => {
    if (typeof modal?.showModal === "function") {
      modal.showModal();
    } else if (window.confirm("¿Vaciar el carrito?")) {
      CarritoService.vaciar();
    }
  });

  cancelar?.addEventListener("click", () => modal?.close());

  confirmar?.addEventListener("click", () => {
    CarritoService.vaciar();
    modal?.close();
  });

  lista.addEventListener("submit", (evento) => {
    const formulario = evento.target;

    if (!(formulario instanceof HTMLFormElement)) {
      return;
    }

    evento.preventDefault();

    const articulo = formulario.closest(".item-carrito");

    if (!articulo) {
      return;
    }

    const id = Number(articulo.dataset.formatoId);

    if (formulario.classList.contains("cantidad")) {
      const cantidad = Number(formulario.elements.cantidad?.value);
      const guardado = CarritoService.obtener().find(
        (item) => item.formatoLibroId === id
      );
      const error = validarCantidad(guardado, cantidad);

      if (error) {
        if (mensajeError) {
          mensajeError.textContent = error;
          mensajeError.hidden = false;
        }
        restablecerCantidad(formulario, guardado);
        return;
      }

      CarritoService.actualizarCantidad(id, cantidad);
    } else if (formulario.classList.contains("accion-eliminar")) {
      CarritoService.eliminar(id);
    }

    if (mensajeError) {
      mensajeError.hidden = true;
    }
  });

  // Cambiar la cantidad y salir del campo también guarda el nuevo valor.
  lista.addEventListener("change", (evento) => {
    if (evento.target.name !== "cantidad") {
      return;
    }

    const articulo = evento.target.closest(".item-carrito");

    if (!articulo) {
      return;
    }

    const cantidad = Number(evento.target.value);
    const guardado = CarritoService.obtener().find(
      (item) => item.formatoLibroId === Number(articulo.dataset.formatoId)
    );
    const error = validarCantidad(guardado, cantidad);

    if (error) {
      const mensajeError = document.querySelector(".mensaje-error");

      if (mensajeError) {
        mensajeError.textContent = error;
        mensajeError.hidden = false;
      }

      restablecerCantidad(evento.target.closest("form"), guardado);
      return;
    }

    if (Number.isInteger(cantidad) && cantidad >= 1) {
      CarritoService.actualizarCantidad(
        Number(articulo.dataset.formatoId),
        cantidad
      );

      if (mensajeError) {
        mensajeError.hidden = true;
      }
    }
  });

  // CarritoService emite este evento cada vez que guarda cambios.
  document.addEventListener(EVENTO_CARRITO_ACTUALIZADO, renderizar);

  renderizar();
});

/** Repinta la lista y los importes con el estado actual de localStorage. */
function renderizar() {
  const lista = document.getElementById("lista-carrito");
  const items = CarritoService.obtener();
  const { subtotal, total } = CarritoService.calcularTotales();
  const unidades = CarritoService.contarUnidades();

  lista.replaceChildren(...items.map(plantillaItemCarrito));

  const asignar = (id, texto) => {
    const elemento = document.getElementById(id);

    if (elemento) {
      elemento.textContent = texto;
    }
  };

  asignar(
    "numero-articulos",
    `${items.length} ${items.length === 1 ? "producto" : "productos"} · ${unidades} ${unidades === 1 ? "ejemplar" : "ejemplares"}`
  );

  // Con el carrito vacío el título de la página ya basta; no repetimos
  // el mismo mensaje en el contador.
  const conteo = document.getElementById("numero-articulos");

  if (conteo) {
    conteo.hidden = items.length === 0;
  }

  asignar("subtotal-carrito", formatearPrecio(subtotal));
  asignar("total-carrito", formatearPrecio(total));

  const vacio = document.getElementById("carrito-vacio");
  const contenido = document.getElementById("carrito-contenido");
  const checkout = document.getElementById("boton-checkout");

  if (vacio) {
    vacio.hidden = items.length > 0;
  }

  if (contenido) {
    contenido.hidden = items.length === 0;
  }

  if (checkout) {
    checkout.hidden = items.length === 0;
  }

  const botonVaciar = document.getElementById("boton-vaciar");

  if (botonVaciar) {
    botonVaciar.hidden = items.length === 0;
  }
}

/**
 * Comprueba que la cantidad solicitada sea válida y no supere las
 * existencias conocidas del artículo.
 *
 * @returns {string|null} Mensaje de error, o null si es válida.
 */
function validarCantidad(articulo, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    return "Ingresa una cantidad válida.";
  }

  if (!articulo || !Number.isInteger(articulo.existencias)) {
    return null;
  }

  if (cantidad > articulo.existencias) {
    if (articulo.existencias === 0) {
      return `"${articulo.titulo}" ya no tiene ejemplares disponibles. Elimínalo del carrito.`;
    }

    const unidad = articulo.existencias === 1 ? "ejemplar" : "ejemplares";
    return `Solo hay ${articulo.existencias} ${unidad} de "${articulo.titulo}".`;
  }

  return null;
}

/** Devuelve el campo de cantidad a la última cantidad guardada. */
function restablecerCantidad(formulario, articulo) {
  const campo = formulario?.querySelector('input[name="cantidad"]');

  if (campo) {
    campo.value = String(articulo?.cantidad ?? 1);
  }
}
