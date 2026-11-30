import AuthService from "../services/AuthService.js";
import CarritoService, {
  EVENTO_CARRITO_ACTUALIZADO,
} from "../services/CarritoService.js";
import {
  confirmarOrden as confirmarOrdenApi,
  sincronizarCarrito,
} from "../services/CheckoutService.js";
import { formatearPrecio } from "../services/CatalogoService.js";
import { crearCargando } from "../ui/cargando.js";
import {
  listarDirecciones,
  guardarDireccion as guardarDireccionApi,
  eliminarDireccion as eliminarDireccionApi,
} from "../services/DireccionesService.js";

let direccionesGuardadas = [];
let editandoDireccionId = null;

/**
 * ============================================================
 *  checkout.js — Resumen de la orden desde el carrito guardado
 * ============================================================
 *
 * La confirmación envía el carrito local a la API y crea la orden
 * con la dirección y el método de pago seleccionados.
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

  document
    .getElementById("direccionId")
    ?.addEventListener("change", actualizarAccionesDireccion);

  document
    .getElementById("editar-direccion")
    ?.addEventListener("click", comenzarEdicion);

  document
    .getElementById("eliminar-direccion")
    ?.addEventListener("click", eliminarDireccionSeleccionada);

  document
    .getElementById("cancelar-edicion")
    ?.addEventListener("click", cancelarEdicion);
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
    ordenId: respuesta?.ordenId,
    numero: respuesta?.numeroOrden ?? respuesta?.numero ?? respuesta?.ordenId,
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
    ocultarCargandoDirecciones();
    select.replaceChildren(
      crearOpcion("", "Inicia sesión para ver tus direcciones")
    );
    select.disabled = true;
    habilitarConfirmar(false);
    direccionesGuardadas = [];
    actualizarAccionesDireccion();

    if (nota) {
      nota.textContent = "Inicia sesión para ver tus direcciones guardadas.";
      nota.hidden = false;
    }

    return;
  }

  const cargando = document.getElementById("cargando-direcciones");

  if (cargando) {
    cargando.replaceChildren(crearCargando("Cargando direcciones…"));
    cargando.hidden = false;
  }

  select.disabled = true;

  if (nota) {
    nota.hidden = true;
  }

  let fallo = false;

  try {
    const direcciones = await listarDirecciones();

    poblarDirecciones(
      select,
      Array.isArray(direcciones) ? direcciones : []
    );
  } catch (error) {
    fallo = true;
    console.error("No se pudieron cargar las direcciones:", error);
    select.replaceChildren(
      crearOpcion("", "No se pudieron cargar las direcciones")
    );
    habilitarConfirmar(false);
    mostrarMensaje("error", error.message);
  } finally {
    ocultarCargandoDirecciones();

    if (!fallo) {
      select.disabled = false;
    }
  }
}

/** Oculta el spinner compacto del selector de direcciones. */
function ocultarCargandoDirecciones() {
  const cargando = document.getElementById("cargando-direcciones");

  if (cargando) {
    cargando.hidden = true;
    cargando.replaceChildren();
  }
}

/** Sustituye las opciones del select por las direcciones reales. */
function poblarDirecciones(select, direcciones) {
  direccionesGuardadas = direcciones;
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

  // Deja la primera dirección elegida para que las acciones de
  // editar/eliminar estén visibles desde el inicio.
  select.value = sinDirecciones ? "" : String(direcciones[0].id);
  select.disabled = sinDirecciones;
  habilitarConfirmar(!sinDirecciones);

  const nota = document.getElementById("nota-direcciones");

  if (nota) {
    nota.textContent =
      "Registra una dirección de envío antes de confirmar la orden.";
    nota.hidden = !sinDirecciones;
  }

  actualizarAccionesDireccion();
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

/** Registra o actualiza una dirección y la deja seleccionada. */
async function guardarDireccion(evento) {
  evento.preventDefault();

  const formulario = evento.currentTarget;
  const datos = Object.fromEntries(new FormData(formulario).entries());
  const idEditado = editandoDireccionId;

  try {
    const guardada = await guardarDireccionApi(datos, idEditado);

    cancelarEdicion();
    await cargarDirecciones();

    const select = document.getElementById("direccionId");

    if (select && guardada?.id != null) {
      select.value = String(guardada.id);
      actualizarAccionesDireccion();
    }

    mostrarMensaje(
      "exito",
      idEditado != null
        ? "Dirección actualizada correctamente."
        : "Dirección guardada correctamente."
    );
  } catch (error) {
    console.error("No se pudo guardar la dirección:", error);
    mostrarMensaje("error", error.message);
  }
}

/** Devuelve la dirección seleccionada en el <select>. */
function direccionSeleccionada() {
  const select = document.getElementById("direccionId");
  const id = Number(select?.value);

  return (
    direccionesGuardadas.find((direccion) => Number(direccion.id) === id) ??
    null
  );
}

/** Muestra editar/eliminar solo cuando hay una dirección elegida. */
function actualizarAccionesDireccion() {
  const acciones = document.getElementById("acciones-direcciones");

  if (acciones) {
    acciones.hidden =
      !direccionSeleccionada() || editandoDireccionId !== null;
  }
}

/** Carga la dirección elegida en el formulario para editarla. */
function comenzarEdicion() {
  const direccion = direccionSeleccionada();
  const formulario = document.getElementById("form-direccion");

  if (!direccion || !formulario) {
    return;
  }

  for (const [campo, valor] of Object.entries(direccion)) {
    if (campo === "id") {
      continue;
    }

    const elemento = formulario.elements[campo];

    if (elemento) {
      elemento.value = valor ?? "";
    }
  }

  editandoDireccionId = Number(direccion.id);
  establecerBotonGuardar("Actualizar dirección");

  const cancelar = document.getElementById("cancelar-edicion");

  if (cancelar) {
    cancelar.hidden = false;
  }

  const detalles = document.querySelector(".checkout-nueva-direccion");

  if (detalles) {
    detalles.open = true;
  }

  actualizarAccionesDireccion();
  formulario.scrollIntoView({ behavior: "smooth", block: "center" });
  formulario.elements.nombreDestinatario?.focus();
}

/** Sale del modo edición y deja el formulario limpio. */
function cancelarEdicion() {
  editandoDireccionId = null;

  const formulario = document.getElementById("form-direccion");

  if (formulario) {
    formulario.reset();

    if (formulario.elements.pais) {
      formulario.elements.pais.value = "México";
    }
  }

  establecerBotonGuardar("Guardar dirección");

  const cancelar = document.getElementById("cancelar-edicion");

  if (cancelar) {
    cancelar.hidden = true;
  }

  const detalles = document.querySelector(".checkout-nueva-direccion");

  if (detalles) {
    detalles.open = false;
  }

  actualizarAccionesDireccion();
}

/** Elimina la dirección seleccionada después de confirmarlo. */
async function eliminarDireccionSeleccionada() {
  const direccion = direccionSeleccionada();

  if (!direccion) {
    return;
  }

  if (!(await confirmarEliminacion(direccion))) {
    return;
  }

  try {
    await eliminarDireccionApi(Number(direccion.id));

    if (editandoDireccionId === Number(direccion.id)) {
      cancelarEdicion();
    }

    await cargarDirecciones();
    mostrarMensaje("exito", "Dirección eliminada correctamente.");
  } catch (error) {
    console.error("No se pudo eliminar la dirección:", error);
    mostrarMensaje("error", error.message);
  }
}

/** Pide confirmación con el modal antes de eliminar una dirección. */
function confirmarEliminacion(direccion) {
  const mensaje = `¿Eliminar la dirección de ${
    direccion.nombreDestinatario || "esta dirección"
  }? Esta acción no se puede deshacer.`;
  const modal = document.getElementById("modal-eliminar-direccion");

  if (typeof modal?.showModal !== "function") {
    return Promise.resolve(window.confirm(mensaje));
  }

  const texto = document.getElementById("texto-eliminar-direccion");
  const cancelar = document.getElementById(
    "cancelar-eliminar-direccion"
  );
  const confirmar = document.getElementById(
    "confirmar-eliminar-direccion"
  );

  if (texto) {
    texto.textContent = mensaje;
  }

  return new Promise((resolver) => {
    const cerrar = (respuesta) => {
      confirmar?.removeEventListener("click", aceptar);
      cancelar?.removeEventListener("click", rechazar);
      modal.removeEventListener("close", rechazar);

      if (modal.open) {
        modal.close();
      }

      resolver(respuesta);
    };

    const aceptar = () => cerrar(true);
    const rechazar = () => cerrar(false);

    confirmar?.addEventListener("click", aceptar);
    cancelar?.addEventListener("click", rechazar);
    modal.addEventListener("close", rechazar);
    modal.showModal();
  });
}

/** Cambia la etiqueta del botón de guardar del formulario. */
function establecerBotonGuardar(texto) {
  const boton = document.getElementById("guardar-direccion");

  if (boton) {
    boton.textContent = texto;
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
