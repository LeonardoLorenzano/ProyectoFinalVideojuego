# Proyecto Final Videojuego

RPG de aventura en JavaScript y Kontra.js 10. El primer prototipo presenta
seis clases seleccionables y deja listo el estado inicial de la torre de
tres jefes.

## Ejecutar

Abre `index.html` en un servidor web local. El proyecto no usa bundlers y carga
Kontra.js 10 como modulo ES desde un CDN, por lo que se requiere conexion a
internet.

Por ejemplo, desde esta carpeta puedes iniciar un servidor con:

```sh
python3 -m http.server 8000
```

Luego visita `http://localhost:8000`.

## Controles

- Flechas o WASD: navegar por las clases.
- Enter o Espacio: confirmar la clase y avanzar.
- Esc: volver al selector de clase.

Las clases se definen en `game.js` en `characterClasses`. Sus sprites SVG
externos estan en `assets/` y cada archivo contiene dos cuadros de animacion
idle de 96x96. Si un archivo no carga, el juego genera un sprite SVG de respaldo
para esa clase.
