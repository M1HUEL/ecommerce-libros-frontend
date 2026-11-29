import CarritoService from "../services/CarritoService.js";
import {
  consultarLibro,
  formatearPrecio,
  nombreFormato,
  urlImagen,
} from "../services/CatalogoService.js";

/**
 * ============================================================
 *  detalle-libro.js — Detalle público y agregado al carrito
 * ============================================================
 *
 * Si la URL trae ?id=, carga el libro desde /api/libros/{id}.
 * Si la API no responde, se conserva el marcado de ejemplo para
 * que la página siga siendo navegable.
 */

document.addEventListener("DOMContentLoaded", () => {
  const lista = document.getElementById("lista-formatos");

  if (!lista) {
    return;
  }

  // Delegación: funciona tanto con los formatos fijos como con los
  // generados después de consultar la API.
  lista.addEventListener("submit", (evento) => {
    const formulario = evento.target.closest(".formulario-agregar-carrito");

    if (!formulario) {
      return;
    }

    evento.preventDefault();

    const tarjeta = formulario.closest(".formato-libro");
    const mensaje = document.getElementById("mensaje-carrito");

    if (!tarjeta) {
      return;
    }

    const cantidad = Number(formulario.elements.cantidad?.value);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      if (mensaje) {
        mensaje.className = "mensaje-error";
        mensaje.textContent = "Ingresa una cantidad válida.";
        mensaje.hidden = false;
      }
      return;
    }

    CarritoService.agregar(
      {
        formatoLibroId: Number(tarjeta.dataset.formatoId),
        libroId: Number(tarjeta.dataset.libroId),
        titulo: tarjeta.dataset.titulo,
        formato: nombreFormato(tarjeta.dataset.formato),
        precioUnitario: Number(tarjeta.dataset.precio),
        portadaUrl: tarjeta.dataset.portada,
      },
      cantidad
    );

    if (mensaje) {
      mensaje.className = "mensaje-exito";
      mensaje.textContent = "Agregado al carrito.";
      mensaje.hidden = false;
    }
  });

  cargarLibro(lista);
});

/** Consulta el libro indicado en la URL y actualiza la vista. */
async function cargarLibro(lista) {
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    return;
  }

  try {
    const libro = await consultarLibro(id);
    actualizarDatosLibro(libro);
    renderizarFormatos(lista, libro);
  } catch (error) {
    console.error("No se pudo cargar el detalle del libro:", error);
    const mensaje = document.getElementById("mensaje-libro");

    if (mensaje) {
      mensaje.textContent = "No se pudo cargar la información del libro.";
      mensaje.hidden = false;
    }
  }
}

/** Reemplaza los textos de ejemplo por los datos devueltos por la API. */
function actualizarDatosLibro(libro) {
  asignarTexto("titulo-libro", libro.titulo);
  asignarTexto("autor-libro", (libro.autores ?? []).join(", "));
  asignarTexto("categoria-libro", libro.categoria);
  asignarTexto("editorial-libro", libro.editorial);
  asignarTexto("sinopsis-libro", libro.sinopsis);
  asignarTexto("ruta-libro", libro.titulo);

  const portada = document.getElementById("portada-libro");

  if (portada) {
    portada.src = urlImagen(
      libro.portadaUrl,
      "../assets/portadas/raudskinna.png"
    );
    portada.alt = `Portada de ${libro.titulo ?? "libro"}`;
  }

  if (libro.titulo) {
    document.title = `${libro.titulo} · Librería Raudskinna`;
  }
}

/** Pinta las presentaciones comerciales devueltas por la API. */
function renderizarFormatos(lista, libro) {
  const tarjetas = (libro.formatos ?? []).map((formato) =>
    crearTarjetaFormato(formato, libro)
  );

  if (tarjetas.length === 0) {
    tarjetas.push(
      crearElemento(
        "li",
        "formato-libro",
        "Este libro no tiene presentaciones registradas."
      )
    );
  }

  lista.replaceChildren(...tarjetas);
}

/** Construye una tarjeta de formato sin interpolar HTML. */
function crearTarjetaFormato(formato, libro) {
  const nombre = nombreFormato(formato.formato);
  const tarjeta = crearElemento("li", "formato-libro");

  tarjeta.dataset.formatoId = String(formato.id);
  tarjeta.dataset.libroId = String(libro.id);
  tarjeta.dataset.titulo = libro.titulo ?? "Libro";
  tarjeta.dataset.formato = String(formato.formato ?? "");
  tarjeta.dataset.precio = String(formato.precio ?? 0);
  tarjeta.dataset.portada = libro.portadaUrl ?? "";

  tarjeta.append(
    crearElemento("h3", "", nombre),
    crearPrecio(formato.precio),
    crearElemento(
      "p",
      formato.disponible
        ? "formato-disponible etiqueta-disponible"
        : "formato-agotado etiqueta-agotado",
      formato.disponible ? "Disponible" : "Agotado"
    )
  );

  if (formato.disponible) {
    tarjeta.append(crearFormulario(formato.id));
  }

  return tarjeta;
}

/** Forma parte de la tarjeta: importe del formato. */
function crearPrecio(precio) {
  const contenedor = crearElemento("p", "formato-precio");
  const fuerte = crearElemento("strong", "", formatearPrecio(precio));
  contenedor.append(fuerte);
  return contenedor;
}

/** Formulario para elegir cantidad y agregar el formato al carrito. */
function crearFormulario(formatoId) {
  const formulario = crearElemento("form", "formulario-agregar-carrito");
  formulario.setAttribute("action", "#");
  formulario.setAttribute("method", "post");

  const oculto = crearElemento("input");
  oculto.type = "hidden";
  oculto.name = "formatoLibroId";
  oculto.value = String(formatoId);

  const etiqueta = crearElemento("label");
  etiqueta.append(document.createTextNode("Cantidad: "));

  const cantidad = crearElemento("input", "campo cantidad-input");
  cantidad.type = "number";
  cantidad.name = "cantidad";
  cantidad.value = "1";
  cantidad.min = "1";
  cantidad.step = "1";
  cantidad.required = true;
  etiqueta.append(cantidad);

  const boton = crearElemento(
    "button",
    "boton boton-primario",
    "Agregar al carrito"
  );
  boton.type = "submit";

  formulario.append(oculto, etiqueta, boton);
  return formulario;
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

  if (elemento && valor != null) {
    elemento.textContent = valor;
  }
}
