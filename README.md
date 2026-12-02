# Tetris

Juego de Tetris en JavaScript con Kontra.js 10. Usa un tablero de 10 columnas
por 20 filas, las siete piezas clasicas y velocidad progresiva por nivel.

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

- Flechas izquierda/derecha o A/D: mover.
- Flecha arriba o W: rotar.
- Flecha abajo o S: caida suave.
- Espacio o Enter: caida instantanea.
- P: pausar o continuar.
- R: reiniciar la partida.

El tamano de bloque se ajusta con `BLOCK_SIZE` en `game.js`.
