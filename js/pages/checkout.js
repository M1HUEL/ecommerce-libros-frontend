import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "../services/CarritoService.js";
import { formatearPrecio } from "../services/CatalogoService.js";

/**
 * ============================================================
 *  checkout.js — Resumen de la orden desde el carrito guardado
 * ============================================================
 *
 * La confirmación de la orden sigue siendo una simulación:
 * aquí solo se reflejan los artículos y los importes guardados
 * en localStorage para que el resumen coincida con el carrito.
 */

document.addEventListener("DOMContentLoaded", () => {
  renderizar();

  document.addEventListener(EVENTO_CARRITO_ACTUALIZADO, renderizar);
});

/** Repinta los artículos y los importes del resumen. */
function renderizar() {
  const destino = document.getElementById("resumen-articulos");

  if (!destino) {
    return;
  }

  const items = CarritoService.obtener();
  const { subtotal, total } = CarritoService.calcularTotales();

  destino.replaceChildren(...items.map(crearArticulo));

  asignarTexto("subtotal-checkout", formatearPrecio(subtotal));
  asignarTexto("total-checkout", formatearPrecio(total));

  const confirmar = document.getElementById("boton-confirmar");
  const nota = document.getElementById("nota-carrito-vacio");

  if (confirmar) {
    confirmar.hidden = items.length === 0;
  }

  if (nota) {
    nota.hidden = items.length > 0;
  }
}

/** Crea una fila de artículo en el resumen. */
function crearArticulo(item) {
  const fila = crearElemento("div", "resumen-fila");
  const descripcion = crearElemento("div", "checkout-articulo");

  descripcion.append(
    crearElemento(
      "span",
      "",
      `${item.titulo} × ${item.cantidad}`
    ),
    crearElemento("small", "", item.formato),
    crearElemento(
      "small",
      "",
      `Precio unitario: ${formatearPrecio(item.precioUnitario)}`
    )
  );

  fila.append(
    descripcion,
    crearElemento(
      "span",
      "",
      formatearPrecio(item.precioUnitario * item.cantidad)
    )
  );

  return fila;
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

/** Asigna texto a un elemento por identificador, si existe. */
function asignarTexto(id, valor) {
  const elemento = document.getElementById(id);

  if (elemento) {
    elemento.textContent = valor;
  }
}
