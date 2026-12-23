Cómo publicar una edición nueva

1) Copia el PDF dentro de la carpeta: revistas/
   Usa un nombre sin espacios ni tildes. Ejemplo: vol-7-2026.pdf
2) Abre revistas/contenido.js con un editor de texto.
3) Copia uno de los bloques que están entre llaves { } y cambia sus datos:
   - current: true solo en la edición actual, false en las demás
   - title: título que se verá en la página
   - description: descripción breve
   - pdf: nombre exacto del archivo PDF
   - article (opcional): página del artículo, si tiene una. Ejemplo: articulos/arcu-sur.html
4) Separa los bloques con una coma. Después del último no va coma.
5) Guarda y recarga index.html.

Leer una publicación dentro del visor (opcional)

1) Exporta cada página del PDF como imagen JPG y guárdalas en
   revistas/img/publicaciones/ con el nombre: vol-7-2026-1.jpg, vol-7-2026-2.jpg...
2) En index.html, dentro de la sección "comics", copia una tarjeta
   "comic-library-card" y cambia sus textos y estos datos del botón:
   - data-comic-pdf: ruta del PDF
   - data-comic-title: título
   - data-comic-link: nombre corto para su enlace, sin espacios ni tildes.
     Con "vol-7", el enlace para compartir termina en #leer-vol-7
   - data-comic-pages: ruta de las imágenes, sin el "-1.jpg" final
   - data-page-count: cantidad de páginas
El botón "Leer aquí" aparecerá solo en la sección Ediciones.

MUY IMPORTANTE: cada vez que cambies algo de la página

En index.html y en las páginas de la carpeta articulos/, busca "?v="
y sube el número en todos (por ejemplo, de ?v=5 a ?v=6).
Así todos los visitantes ven los archivos nuevos y no los que guardó su navegador.
