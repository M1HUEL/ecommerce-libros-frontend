import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "../services/CarritoService.js";
import { formatearPrecio, urlImagen } from "../services/CatalogoService.js";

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

      if (!Number.isInteger(cantidad) || cantidad < 1) {
        if (mensajeError) {
          mensajeError.textContent = "Ingresa una cantidad válida.";
          mensajeError.hidden = false;
        }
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

    if (Number.isInteger(cantidad) && cantidad >= 1) {
      CarritoService.actualizarCantidad(
        Number(articulo.dataset.formatoId),
        cantidad
      );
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

  lista.replaceChildren(...items.map(crearItem));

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

/** Construye un artículo del carrito sin interpolar HTML. */
function crearItem(item) {
  const id = item.formatoLibroId;
  const articulo = crearElemento("li", "item-carrito");
  articulo.dataset.formatoId = String(id);

  const portada = crearElemento("div", "portada");
  const imagen = crearElemento("img");
  imagen.src = urlImagen(item.portadaUrl, "../assets/portadas/raudskinna.png");
  imagen.alt = `Portada de ${item.titulo}`;
  portada.append(imagen);

  const detalle = crearElemento("div", "detalle-item");
  detalle.append(
    crearElemento("h3", "", item.titulo),
    crearElemento("p", "etiqueta-formato", item.formato),
    crearPrecioUnitario(item.precioUnitario),
    crearFormularioCantidad(item),
    crearSubtotal(item)
  );

  const eliminar = crearElemento("form", "accion-eliminar");
  eliminar.setAttribute("action", "#");
  eliminar.setAttribute("method", "post");

  const botonEliminar = crearElemento(
    "button",
    "boton boton-claro boton-eliminar",
    "Eliminar"
  );
  botonEliminar.type = "submit";
  botonEliminar.setAttribute(
    "aria-label",
    `Eliminar ${item.titulo}, ${item.formato}, del carrito`
  );
  eliminar.append(botonEliminar);

  articulo.append(portada, detalle, eliminar);
  return articulo;
}

/** Precio de una unidad del formato. */
function crearPrecioUnitario(precio) {
  const contenedor = crearElemento("p", "precio-unitario");
  const fuerte = crearElemento("strong", "", formatearPrecio(precio));
  contenedor.append(fuerte, document.createTextNode(" por ejemplar"));
  return contenedor;
}

/** Control de cantidad con su etiqueta asociada. */
function crearFormularioCantidad(item) {
  const id = item.formatoLibroId;
  const formulario = crearElemento("form", "cantidad");
  formulario.setAttribute("action", "#");
  formulario.setAttribute("method", "post");

  const etiqueta = crearElemento("label", "", "Cantidad");
  etiqueta.htmlFor = `cantidad-${id}`;

  const input = crearElemento("input", "campo cantidad-input");
  input.id = `cantidad-${id}`;
  input.type = "number";
  input.name = "cantidad";
  input.value = String(item.cantidad);
  input.min = "1";
  input.step = "1";
  input.required = true;

  const boton = crearElemento("button", "boton boton-claro", "Actualizar");
  boton.type = "submit";

  formulario.append(etiqueta, input, boton);
  return formulario;
}

/** Importe de la línea, calculado con la cantidad actual. */
function crearSubtotal(item) {
  const contenedor = crearElemento("p", "subtotal-item");
  const fuerte = crearElemento(
    "strong",
    "",
    formatearPrecio(item.precioUnitario * item.cantidad)
  );
  contenedor.append(document.createTextNode("Subtotal: "), fuerte);
  return contenedor;
}

/** Crea un elemento con clase y texto opcionales. */
function crearElemento(etiqueta, clase = "", texto = null) {
  const elemento = document.createElement(etiqueta);

  if (clase) {
    elemento.className = clase;
  }

  if (texto != null) {
    elemento.textContent = texto;
  }

  return elemento;
}
