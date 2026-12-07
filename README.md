# Portfolio de Juan Mattolini

Página estática (sin build) publicada con GitHub Pages: desarrollo de apps y soluciones a medida.

- `index.html`: portada general (proyectos, servicios, cómo trabajo, contacto).
- `app-casa.html`, `alterna.html`, `rutanexo.html`, `turnos.html`, `asistente-ia.html`, `stock.html` y `bot-whatsapp.html`: detalle de cada proyecto.
- `demos/turnos/`, `demos/asistente/`, `demos/stock/`, `demos/whatsapp/` y `demos/rutanexo/`: demos que se pueden probar en el navegador, sin servidor.
- `demos/rutanexo/`: simulación de captura móvil y panel administrativo con datos ficticios; no conecta a la app productiva ni almacena documentos.
- `styles.css`: estilos compartidos.
- `motion.js`: animaciones (entradas al hacer scroll, título por palabras, barra de progreso y profundidad 3D ligera de teléfonos y tarjetas). Si el sistema pide menos movimiento, no anima nada.
- `logos/`: logos oficiales de las herramientas (Simple Icons, CC0) para la sección "Herramientas con las que trabajo" de la portada.
- `videos/` y `posters/`: videos de los proyectos y su portada (frame en el segundo 4 o 9).
- `videos/portafolio.mp4` y `posters/portafolio.jpg`: video de presentación de algunos proyectos (49 s, sin sonido) y su miniatura, en la portada.

Para sumar un proyecto: copiar una página de detalle, agregar su tarjeta en `index.html`
y sacar la portada con `ffmpeg -ss 4 -i videos/X.mp4 -frames:v 1 -vf scale=540:-2 posters/X.jpg`.
