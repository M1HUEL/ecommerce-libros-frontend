import CarritoService from "../services/CarritoService.js";
import {
  consultarLibro,
  nombreFormato,
  urlImagen,
} from "../services/CatalogoService.js";
import { asignarTexto, crearElemento } from "../utilidades.js";
import { plantillaFormatoLibro } from "../ui/templates.js";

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
    plantillaFormatoLibro(formato, libro)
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
