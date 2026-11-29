import AuthService from "../services/AuthService.js";
import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "../services/CarritoService.js";
import {
  confirmarOrden as confirmarOrdenApi,
  sincronizarCarrito,
} from "../services/CheckoutService.js";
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
  cargarDirecciones();

  document.addEventListener(EVENTO_CARRITO_ACTUALIZADO, renderizar);

  document
    .getElementById("form-direccion")
    ?.addEventListener("submit", guardarDireccion);

  document
    .getElementById("form-checkout")
    ?.addEventListener("submit", confirmarOrden);
});

/** Crea la orden en la API y abre el comprobante con datos reales. */
async function confirmarOrden(evento) {
  evento.preventDefault();

  const items = CarritoService.obtener();

  if (items.length === 0 || !AuthService.isAuthenticated()) {
    mostrarMensaje("error", "Inicia sesión para confirmar la orden.");
    return;
  }

  const formulario = evento.currentTarget;
  const direccionId = Number(formulario.elements.direccionId?.value);
  const metodoPago = formulario.elements.metodoPago?.value;
  const boton = document.getElementById("boton-confirmar");

  if (boton) {
    boton.disabled = true;
  }

  try {
    await sincronizarCarrito(items);

    const respuesta = await confirmarOrdenApi(
      Number.isInteger(direccionId) && direccionId > 0
        ? direccionId
        : null,
      metodoPago
    );

    guardarComprobante(respuesta, items);
    CarritoService.vaciar();
    window.location.href = "orden-confirmada.html";
  } catch (error) {
    console.error("No se pudo confirmar la orden:", error);
    mostrarMensaje("error", error.message);
    habilitarConfirmar(true);
  }
}

/** Guarda la respuesta real de la API para mostrarla en el comprobante. */
function guardarComprobante(respuesta, items) {
  const { total } = CarritoService.calcularTotales();
  const orden = {
    numero: respuesta?.ordenId,
    fecha: respuesta?.fecha,
    estado: respuesta?.estado ?? "PENDIENTE",
    items,
    total: respuesta?.total ?? total,
  };

  try {
    const historial = JSON.parse(
      localStorage.getItem("ordenesLocales") || "[]"
    );
    historial.unshift(orden);
    localStorage.setItem("ordenesLocales", JSON.stringify(historial));
  } catch (error) {
    console.error("No se pudo guardar el comprobante local:", error);
  }
}

/** Carga las direcciones del cliente autenticado desde la API. */
async function cargarDirecciones() {
  const select = document.getElementById("direccionId");

  if (!select) {
    return;
  }

  const nota = document.getElementById("nota-direcciones");

  if (!AuthService.isAuthenticated()) {
    select.replaceChildren(
      crearOpcion("", "Inicia sesión para ver tus direcciones")
    );
    select.disabled = true;
    habilitarConfirmar(false);

    if (nota) {
      nota.textContent = "Inicia sesión para ver tus direcciones guardadas.";
      nota.hidden = false;
    }

    return;
  }

  select.disabled = false;

  if (nota) {
    nota.hidden = true;
  }

  try {
    const direcciones = await AuthService.peticionAutenticada(
      "/direcciones",
      {},
      "No se pudieron cargar las direcciones."
    );

    poblarDirecciones(
      select,
      Array.isArray(direcciones) ? direcciones : []
    );
  } catch (error) {
    console.error("No se pudieron cargar las direcciones:", error);
    select.replaceChildren(
      crearOpcion("", "No se pudieron cargar las direcciones")
    );
    select.disabled = true;
    habilitarConfirmar(false);
    mostrarMensaje("error", error.message);
  }
}

/** Sustituye las opciones del select por las direcciones reales. */
function poblarDirecciones(select, direcciones) {
  const sinDirecciones = direcciones.length === 0;

  select.replaceChildren(
    crearOpcion(
      "",
      sinDirecciones
        ? "No tienes direcciones guardadas"
        : "Selecciona una dirección"
    ),
    ...direcciones.map((direccion) =>
      crearOpcion(direccion.id, resumirDireccion(direccion))
    )
  );

  select.disabled = sinDirecciones;
  habilitarConfirmar(!sinDirecciones);

  const nota = document.getElementById("nota-direcciones");

  if (nota) {
    nota.textContent =
      "Registra una dirección de envío antes de confirmar la orden.";
    nota.hidden = !sinDirecciones;
  }
}

/** El botón de confirmar solo se habilita si hay una dirección elegible. */
function habilitarConfirmar(habilitado) {
  const confirmar = document.getElementById("boton-confirmar");

  if (confirmar) {
    confirmar.disabled = !habilitado;
  }
}

/** Resume una dirección en una sola línea legible para el select. */
function resumirDireccion(direccion) {
  const numero = [
    direccion.numeroExterior,
    direccion.numeroInterior &&
      `int. ${direccion.numeroInterior}`,
  ]
    .filter(Boolean)
    .join(" ");

  return [
    direccion.nombreDestinatario,
    `${direccion.calle} ${numero}`.trim(),
    direccion.colonia,
    direccion.ciudad,
    direccion.estado,
    `CP ${direccion.codigoPostal}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Registra una dirección nueva y la deja seleccionada. */
async function guardarDireccion(evento) {
  evento.preventDefault();

  const formulario = evento.currentTarget;
  const datos = Object.fromEntries(new FormData(formulario).entries());

  try {
    const creada = await AuthService.peticionAutenticada(
      "/direcciones",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      },
      "No se pudo guardar la dirección."
    );

    formulario.reset();
    formulario.elements.pais.value = "México";

    await cargarDirecciones();

    if (creada?.id != null) {
      const select = document.getElementById("direccionId");

      if (select) {
        select.value = String(creada.id);
      }
    }

    const detalles = document.querySelector(".checkout-nueva-direccion");

    if (detalles) {
      detalles.open = false;
    }

    mostrarMensaje("exito", "Dirección guardada correctamente.");
  } catch (error) {
    console.error("No se pudo guardar la dirección:", error);
    mostrarMensaje("error", error.message);
  }
}

/** Muestra el mensaje indicado y oculta el otro. */
function mostrarMensaje(tipo, texto) {
  const exito = document.querySelector(".mensaje-exito");
  const error = document.querySelector(".mensaje-error");

  if (exito) {
    exito.textContent = tipo === "exito" ? texto : "";
    exito.hidden = tipo !== "exito";
  }

  if (error) {
    error.textContent = tipo === "error" ? texto : "";
    error.hidden = tipo !== "error";
  }
}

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

/** Crea una <option> sin interpolar HTML. */
function crearOpcion(valor, texto) {
  const opcion = document.createElement("option");
  opcion.value = valor == null ? "" : String(valor);
  opcion.textContent = texto;
  return opcion;
}

/** Asigna texto a un elemento por identificador, si existe. */
function asignarTexto(id, valor) {
  const elemento = document.getElementById(id);

  if (elemento) {
    elemento.textContent = valor;
  }
}
