# Escena de la portada

Las imágenes de `public/portada/` son propias: las calcula `scene.glsl` (luz simulada en la tarjeta gráfica). No usan fotos ni recursos de terceros.

- `ancho-1…4` y `alto-1…4`: la misma pantalla con cuatro luces, de la mañana a la tarde, para pantallas anchas y altas.
- `…-3-vacia` y `…-4-vacia`: la pared y la mesa solas, fondo de la demostración y del cierre (`node render.mjs ancho 3 1200 160 vacia`).
- `cuenta-1` y `cuenta-3`: la tableta con una planta, para Crear cuenta e Iniciar sesión (`node render.mjs cuenta 1 1600 420`, `cwebp -q 76`).
- `ancho-frente` y `alto-frente`: máscara de lo que queda delante de la pared, para poner el número gigante detrás de la pantalla.

Para repetirlas (requiere `playwright-core`, Chrome en `CH` y `cwebp`; no son dependencias del proyecto), desde esta carpeta:

    node render.mjs ancho 1 1350 500     # luz 1; igual para 2, 3 y 4
    node render.mjs alto 1 1400 500
    node render.mjs ancho mask 1350 24   # frente; igual para alto
    cwebp -q 74 -m 6 -sharp_yuv out/ancho-1.png -o ../../../public/portada/ancho-1.webp
    cwebp -q 40 -alpha_q 90 -m 6 out/ancho-mask.png -o ../../../public/portada/ancho-frente.webp

La pantalla sale apagada: la agenda la dibuja la página encima. Si cambian la cámara, la pantalla o su inclinación, `node proyeccion.mjs` da las matrices nuevas para `DayScene.module.css`.
