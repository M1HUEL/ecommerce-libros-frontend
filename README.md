# Librería Raudskinna — Storefront

Interfaz pública de la librería: catálogo, búsqueda, detalle de libros, carrito, autenticación, compra e historial de órdenes. Es un proyecto **estático** que consume la API REST del repositorio `ProyectoAplicacionesWeb`; no contiene Thymeleaf ni lógica de negocio en el servidor.

## Requisitos previos para la instalación

- **Backend en ejecución**: repositorio `ProyectoAplicacionesWeb` con Java 21, MySQL y las variables de entorno indicadas en su propio `README.md`.
- **Servidor estático** para este repositorio. Se recomienda la extensión **Live Server** de VS Code. También sirve `python -m http.server 5500`.
- **Navegador actual** con soporte para módulos ES, `fetch`, `localStorage` y `<dialog>` (Chrome, Edge, Firefox o Safari recientes).
- No se necesita Node.js ni `npm install`.

## Pasos para configurar el entorno de desarrollo

1. Clonar ambos repositorios en carpetas separadas, por ejemplo:

   ```text
   ProyectoAplicacionesWeb/        backend (API REST + panel administrativo)
   ecommerce-libros-frontend/      storefront (este repositorio)
   ```

2. Configurar y arrancar el backend siguiendo su `README.md`. La API debe quedar disponible en `http://localhost:8080/api`.

3. Verificar que CORS permita el origen del frontend. El backend permite por defecto:

   ```text
   http://localhost:5500
   http://127.0.0.1:5500
   ```

4. Si el backend se ejecuta en otra dirección, actualizar la URL base en:

   - `js/services/AuthService.js` → `BASE_URL`
   - `js/services/CatalogoService.js` → `API_ORIGIN`

   Y ajustar `app.cors.allowed-origins` en el backend.

## Instrucciones para ejecutar el backend y el frontend

### Backend

En el repositorio `ProyectoAplicacionesWeb`:

```powershell
.\mvnw.cmd spring-boot:run
```

```bash
bash ./mvnw spring-boot:run
```

### Frontend

Desde la raíz de este repositorio, con Live Server:

1. Abrir la carpeta en VS Code.
2. Clic derecho sobre `index.html` → **Open with Live Server**.
3. Abrir `http://localhost:5500/index.html`.

Alternativa con Python 3:

```powershell
python -m http.server 5500
```

```bash
python3 -m http.server 5500
```

> **No abrir `index.html` con doble clic (`file://`)**: los módulos ES y las peticiones `fetch` necesitan servirse por HTTP.

Si se cambia el código JavaScript y el navegador muestra una versión antigua, recargar con **Ctrl+F5**.

## Credenciales de prueba (cuando sean necesarias)

- **Cliente:** crear una cuenta desde `http://localhost:5500/pages/registro.html` o con `POST /api/auth/registro`.
- **Inicio de sesión:** `http://localhost:5500/pages/iniciar-sesion.html` → `POST /api/auth/login` con `{ correo, contrasena }`. La respuesta entrega un JWT vigente por 1 hora (`app.jwt.expiration-seconds=3600`).
- **Panel administrativo:** no se usa en este storefront. Está en `http://localhost:8080/admin/login` y la contraseña inicial se define con `RAUDSKINNA_ADMIN_PASSWORD` en el backend.
- **Datos de demostración:** se pueden cargar desde el backend activando el perfil `demo`, según su `README.md`.

El navegador guarda en `localStorage` las claves `token`, `user`, `carrito` y `ordenesLocales`. Para probar como otro cliente, cerrar sesión o limpiar esos datos.

## Flujo de demostración sugerido

1. Registrar e iniciar sesión con un cliente.
2. Explorar el catálogo y usar los filtros de búsqueda, categoría, autor y orden.
3. Abrir un libro y agregar un formato al carrito.
4. En `carrito.html`, ir a `checkout.html`.
5. Registrar una dirección si no hay ninguna; queda seleccionada automáticamente.
6. Elegir método de pago y confirmar la orden.
7. Revisar el comprobante y luego `mis-ordenes.html` y el detalle de la orden.
8. Si el libro tiene formato digital, descargar el PDF de demostración desde el detalle.

## Tecnologías utilizadas

- HTML5 y CSS3 con diseño responsivo.
- JavaScript Vanilla con módulos ES (`import` / `export`).
- DOM y BOM: manipulación de elementos, `<dialog>`, `localStorage`, `URLSearchParams`, `AbortController`.
- Fetch API y funciones asíncronas (`async` / `await`) para consumir la API REST.
- Spring Boot 4 y JWT en el backend (repositorio separado).
- MySQL como base de datos del backend.

## Estructura general del proyecto

```text
.
├── README.md
├── index.html                     inicio, destacados y buscador
├── assets/
│   ├── logo.png
│   └── portadas/                  portadas locales de respaldo
├── css/
│   └── styles.css                 estilos globales, componentes y media queries
├── js/
│   ├── header.js                  menú y sesión del encabezado
│   ├── validacion.js              validaciones de formularios
│   ├── ver-contrasena.js          mostrar/ocultar contraseña
│   ├── pages/                     lógica de cada vista HTML
│   │   ├── inicio.js
│   │   ├── catalogo.js
│   │   ├── detalle-libro.js
│   │   ├── iniciar-sesion.js
│   │   ├── registro.js
│   │   ├── carrito.js
│   │   ├── checkout.js
│   │   ├── orden-confirmada.js
│   │   ├── mis-ordenes.js
│   │   └── detalle-orden.js
│   ├── services/                  acceso a la API y estado local
│   │   ├── AuthService.js
│   │   ├── CatalogoService.js
│   │   ├── CarritoService.js
│   │   ├── CheckoutService.js
│   │   └── DireccionesService.js
│   └── ui/                        componentes reutilizables
│       ├── cargando.js
│       └── tarjetas.js
└── pages/
    ├── catalogo.html
    ├── detalle-libro.html
    ├── iniciar-sesion.html
    ├── registro.html
    ├── carrito.html
    ├── checkout.html
    ├── orden-confirmada.html
    ├── mis-ordenes.html
    └── detalle-orden-cliente.html
```

## Solución de problemas

| Síntoma | Causa probable | Acción |
|---|---|---|
| Error de CORS en la consola | El frontend se abrió en otro puerto u origen | Usar `http://localhost:5500` o ajustar `app.cors.allowed-origins`. |
| `Se requiere un token JWT válido` | Sesión vencida o token inválido | Iniciar sesión de nuevo; el frontend cierra la sesión automáticamente en un 401. |
| No cargan los módulos JS | Se abrió el HTML con `file://` | Servirlo por HTTP con Live Server o Python. |
| Cambios que no se reflejan | Caché del navegador | Recargar con **Ctrl+F5**. |
| El checkout no habilita la compra | Falta dirección, pago o hay carrito vacío | Registrar dirección, elegir método de pago y agregar libros. |
