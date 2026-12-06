import AuthService from "../services/AuthService.js?v=3";
import {
  asignarTexto,
  claseEstado,
  crearElemento,
  formatearFecha,
  textoEstado,
} from "../utilidades.js";
import {
  plantillaArticuloOrden,
  plantillaTotalOrden,
} from "../ui/templates.js?v=2";

/**
 * ============================================================
 *  detalle-orden.js — Detalle real de una orden del cliente
 * ============================================================
 *
 * Lee ?ordenId= de la URL y consulta GET /api/ordenes/{id} con
 * JWT. Sin sesión o sin identificador, muestra un mensaje claro.
 */

document.addEventListener("DOMContentLoaded", () => {
  const contenedor = document.getElementById("detalle-orden");

  if (!contenedor) {
    return;
  }

  if (!AuthService.exigirSesion()) {
    return;
  }

  const ordenId = new URLSearchParams(window.location.search).get("ordenId");

  if (!ordenId) {
    mostrarMensaje("No se indicó una orden para consultar.");
    return;
  }

  AuthService.peticionAutenticada(
    `/ordenes/${encodeURIComponent(ordenId)}`,
    {},
    "No se pudo cargar el detalle de la orden."
  )
    .then((orden) => renderizar(orden, ordenId))
    .catch((error) => {
      console.error("No se pudo cargar la orden:", error);
      mostrarMensaje(error.message);
    });
});

/** Pinta la cabecera y los artículos con los datos de la API. */
function renderizar(orden, ordenId) {

  const cabecera = document.querySelector(
      ".detalle-orden-cabecera"
  );

  if (cabecera) {
    cabecera.style.display = "";
  }

  const numero = orden?.ordenId ?? ordenId;

  // El título debe corresponder a una orden autorizada.
  document.title = `Orden #${numero} · Librería Raudskinna`;

  asignarTexto("numero-orden", `Orden #${numero}`);
  asignarFecha(orden?.fecha);
  asignarEstado(orden?.estado);

  const ruta = document.querySelector(".ruta-navegacion [aria-current='page']");

  if (ruta) {
    ruta.textContent = `Orden #${numero}`;
  }

  const destino = document.getElementById("detalle-orden");
  const detalles = Array.isArray(orden?.detalles) ? orden.detalles : [];

  // El servidor autoriza el PDF salvo que la orden esté cancelada.
  const descargaHabilitada = orden?.estado !== "CANCELADO";

  const filas = detalles.map((detalle) =>
    plantillaArticuloOrden(detalle, {
      alDescargar: descargarPdf,
      descargaHabilitada,
      motivoSinDescarga:
        "La orden está cancelada y ya no permite descargas.",
    })
  );

  filas.push(crearElemento("div", "resumen-divisor"));
  filas.push(plantillaTotalOrden(orden?.total));

  destino.replaceChildren(...filas);
}

/** Pide el archivo a la API y lo guarda con el nombre del backend. */
async function descargarPdf(enlace, formatoLibroId) {
  const ordenId = new URLSearchParams(window.location.search).get("ordenId");
  const estado = crearEstadoDescarga(enlace);

  enlace.setAttribute("aria-busy", "true");
  enlace.textContent = "Preparando descarga…";
  estado.textContent = "";

  try {
    const archivo = await AuthService.peticionArchivo(
      `/ordenes/${encodeURIComponent(
        ordenId ?? ""
      )}/descargar/${encodeURIComponent(formatoLibroId ?? "")}`,
      "No se pudo descargar el PDF."
    );

    const url = URL.createObjectURL(archivo);
    const temporal = document.createElement("a");
    temporal.href = url;
    temporal.download = "raudskinna-muestra-digital.pdf";
    document.body.append(temporal);
    temporal.click();
    temporal.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("No se pudo descargar el PDF:", error);
    estado.textContent = error.message;
  } finally {
    enlace.removeAttribute("aria-busy");
    enlace.textContent = "Descargar PDF de demostración";
  }
}

/** Devuelve el espacio para mensajes junto al botón de descarga. */
function crearEstadoDescarga(enlace) {
  let estado = enlace.nextElementSibling;

  if (!estado || !estado.classList.contains("descarga-estado")) {
    estado = crearElemento("span", "nota descarga-estado");
    estado.setAttribute("role", "status");
    enlace.after(estado);
  }

  return estado;
}

/** Muestra la fecha devuelta por la API. */
function asignarFecha(fecha) {
  const elemento = document.getElementById("fecha-orden");

  if (!elemento) {
    return;
  }

  const texto = formatearFecha(fecha);

  if (!fecha || texto === "—") {
    elemento.textContent = "Fecha no disponible";
    return;
  }

  elemento.replaceChildren(crearElemento("time", "", texto));
  elemento.firstElementChild.dateTime = fecha;
}

/** Muestra el estado real con el estilo correspondiente. */
function asignarEstado(estado) {
  const elemento = document.getElementById("estado-orden");

  if (!elemento) {
    return;
  }

  elemento.className = "estado-orden";
  elemento.classList.add(claseEstado(estado));
  elemento.textContent = textoEstado(estado);
}

/** Estado de error o sin datos. */
function mostrarMensaje(mensaje) {

  const cabecera = document.querySelector(
      ".detalle-orden-cabecera"
  );

  if (cabecera) {
    cabecera.style.display = "none";
  }

  // Evitar mostrar el identificador de una orden
  // que no pudo recuperarse o autorizarse.
  document.title = "Detalle de orden · Librería Raudskinna";

  asignarTexto("numero-orden", "—");
  asignarTexto("fecha-orden", "");

  // Eliminar cualquier estado visual anterior.
  const estado = document.getElementById("estado-orden");

  if (estado) {
    estado.className = "estado-orden";
    estado.textContent = "—";
  }

  // Restaurar una ruta de navegación neutral.
  const ruta = document.querySelector(
      ".ruta-navegacion [aria-current='page']"
  );

  if (ruta) {
    ruta.textContent = "Detalle de orden";
  }

  // Presentar solamente el mensaje de error.
  const destino = document.getElementById("detalle-orden");

  if (destino) {
    destino.replaceChildren(
        crearElemento(
            "p",
            "nota",
            mensaje || "No se pudo consultar la orden."
        )
    );
  }
}
