# LavaFrame 🌋

Un editor fotográfico gratuito que funciona directamente en el navegador. **Sin registro, sin marcas de agua añadidas, sin servidores de procesamiento.**

## Versión 0.1.0

- Abre o arrastra imágenes JPEG, PNG, WebP, GIF (imagen estática) o BMP.
- Recorta por porcentajes, gira y voltea.
- Ajusta brillo, contraste, saturación, blanco y negro y sepia.
- Redimensiona con proporción opcional y descarga JPEG, PNG o WebP.
- Compara el original con la edición y restablece los ajustes.
- Diseño adaptable a móviles y escritorio; máximo 40 MB por archivo, 36 megapíxeles de entrada y 16 megapíxeles de exportación, para evitar saturar dispositivos.

## Ejecutar

Abre `index.html` en un navegador moderno o sirve esta carpeta con un servidor web estático. No requiere dependencias ni credenciales. En GitHub Pages, elige la rama `main` y carpeta `/(root)`.

## Pruebas

`node --test test/editor.test.cjs`

El procesamiento de imágenes se realiza en el navegador mediante Canvas. No hay analítica, rastreadores, peticiones API ni envío de imágenes. La descarga es una copia nueva; no se modifica el archivo original. La aplicación no conserva exif ni animaciones del GIF.

Licencia MIT (véase LICENSE).
