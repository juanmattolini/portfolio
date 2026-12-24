# Portfolio de Juan Mattolini

Página estática (sin build) publicada con GitHub Pages: desarrollo de apps y soluciones a medida.

- `index.html`: portada general (proyectos, servicios, cómo trabajo, contacto).
- `app-casa.html`, `alterna.html`, `rutanexo.html`, `turnos.html`, `asistente-ia.html`, `stock.html`, `bot-whatsapp.html`, `pulsoflota.html` y `cochera.html`: detalle de cada proyecto.
- `demos/cochera/`: reserva de vehículos de la empresa con datos ficticios de Grupo Litoral. Es multiarchivo (`index.html`, `styles.css` y `app.js`), sin dependencias ni pedidos de red: todo el estado (reservas, aprobaciones, retiros, devoluciones y tema) vive en `localStorage`.
- `demos/turnos/`, `demos/asistente/`, `demos/stock/`, `demos/whatsapp/`, `demos/rutanexo/`, `demos/pulsoflota/` y `demos/cochera/`: demos que se pueden probar en el navegador, sin servidor.
- `demos/rutanexo/`: simulación de captura móvil y panel administrativo con datos ficticios; no conecta a la app productiva ni almacena documentos.
- `demos/pulsoflota/`: panel de monitoreo de flota con datos ficticios; intercepta las consultas en el navegador y las responde con una flota simulada, sin credenciales ni conexión con la app real. Es multiarchivo (`index.html`, `styles.css`, `app.js`, `demo.js`, `flota-schema.json` y Leaflet en `vendor/`).
- `styles.css`: estilos compartidos.
- `motion.js`: animaciones (entradas al hacer scroll, título por palabras, barra de progreso y profundidad 3D ligera de teléfonos y tarjetas). Si el sistema pide menos movimiento, no anima nada.
- `portfolio.js`: filtros de proyectos, modales, navegación móvil, validación del formulario de correo, cursor fino y partículas ligeras del hero.
- `logos/`: logos oficiales de las herramientas (Simple Icons, CC0) para la sección "Herramientas con las que trabajo" de la portada.
- `videos/` y `posters/`: videos de los proyectos y su portada (frame en el segundo 4 o 9).
- `videos/portafolio.mp4` y `posters/portafolio.jpg`: video de presentación de algunos proyectos (49 s, sin sonido) y su miniatura, en la portada.

Para sumar un proyecto: copiar una página de detalle, agregar su tarjeta en `index.html`
y sacar la portada con `ffmpeg -ss 4 -i videos/X.mp4 -frames:v 1 -vf scale=540:-2 posters/X.jpg`.

## Interacciones de la portada

- `portfolio.js` administra filtros, modales de proyecto, navegación móvil, validación del formulario y efectos finos de puntero.
- `motion.js` conserva las entradas al hacer scroll y la profundidad 3D existente.
- El sitio no necesita paquetes ni proceso de compilación: puede abrirse desde `index.html` o servirse con cualquier servidor estático.
- El formulario prepara un email mediante `mailto:` y no afirma que el mensaje haya sido enviado ni almacenado.
- Las habilidades usan alcance cualitativo y proyectos verificables; no muestra porcentajes personales que no tengan fuente real.

## Desarrollo local

Desde la carpeta del proyecto:

```text
python -m http.server 4173 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:4173/`. Para validar JavaScript:

```text
node --check motion.js
node --check portfolio.js
```
