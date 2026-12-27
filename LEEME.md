# Guía técnica del videojuego de Planeación Inteligente

## Publicar

Sube **todo el contenido de `dist/`** al servidor: `index.html`, `paquete.js` y `assets/`.
Cada `npm run build` actualiza también `docs/`, la copia que publica GitHub Pages.

## Cambiar cosas

| Quiero cambiar | Archivo |
|---|---|
| Textos, servicios, consejos, WhatsApp, TikTok y vidas | `paquete/config.json` |
| Mensajes de ánimo, Plan de los Ganadores y agarres por nivel | `animos`, `animoPerder`, `plan` y `agarres` en `paquete/config.json` |
| Lo que vuela en cada nivel y el rótulo de la avioneta | `src/cielo.ts` (constante `ROTULO`) |
| Niveles | `herramientas/niveles.py` (luego `python herramientas/niveles.py`) |
| Robot, enemigos, objetos y oficina | `src/arte.ts` |
| Colores y fondo de cada nivel | `src/temas.ts` |
| Música y efectos | `src/sonido.ts` |
| Logo y código QR | `paquete/imagenes/` |

El QR es una imagen: si cambias el número de WhatsApp en `config.json`, cambia también `paquete/imagenes/qr.png`.

Después de cualquier cambio:

```
npm run build
npm run probar
```

`npm run probar` revisa los carteles, que la dificultad suba poco a poco, el agarre a la pared y que los 10 niveles se puedan completar. Tarda varios minutos.
Para revisar solo un nivel: `node pruebas/recorrido.ts 3`.

## Equipos sin tarjeta gráfica útil

El juego los detecta solo y usa un modo ligero (Canvas en vez de WebGL): se ve casi igual y va varias veces más fluido.
Está en `src/main.ts`, constante `ligero`.

## Agarre a la pared

El robot se agarra solo al caer junto a una pared (no si te alejas de ella ni si hay una plataforma debajo). Se trepa con la flecha arriba, Espacio o el botón de salto. La tecla E es opcional: adelanta el agarre. Los usos por nivel están en `agarres`; las distancias y tiempos, al inicio de `src/fisica.ts` (`ALCANCE`, `HONDO`, `AGUANTE`).

## Ayudas para el jugador

Las teclas (o los botones, en teléfono) salen en la pantalla principal: `#controles` en `index.html`. Trepar y subirse a plataformas se enseñan durante el juego con un letrero que desaparece cuando la persona ya lo hizo 2 veces (`ensenar` en `src/main.ts`).

«Reiniciar nivel» está en Pausa y «Repetir nivel» al superarlo. «Empezar de nuevo», en la pantalla principal, borra el avance y los datos del premio de ese aparato, y pregunta antes.

**Partida guardada.** Al pausar, pulsar M o cambiar de pestaña se guarda la partida (una sola por aparato) y la pantalla principal ofrece «Continuar». «Salir» pregunta si se conserva. Se borra al terminar ese nivel, perder o reiniciarlo, y se descarta si cambia el diseño del nivel (`firmaDe` en `src/main.ts`).

## Premio: auditoría gratis

Al terminar el nivel 10, el pergamino lleva a un formulario (nombre completo y negocio) que abre WhatsApp con el mensaje escrito. Los datos llegan solo si la persona pulsa Enviar. Textos, condiciones y mensaje: `premio` en `paquete/config.json`. Pon en `premio.privacidad` el enlace a tu aviso de privacidad para que se muestre.

## Láser (niveles 6 a 10)

Se recoge al empezar y se dispara con F, X o el botón del rayo. Los disparos por carga son `reglas.balas` en `paquete/config.json`; hay una sola recarga a mitad del nivel. Los colores están en `LASERES` (`src/main.ts`). Las filas de enemigos se escriben con `guardia('svc')` en `herramientas/niveles.py` (s salta, v vuela, c camina).

G (o el botón de la pistola) la guarda y la saca. Al colgarse o agarrarse, el robot la aparta solo.

## Enemigos

- `vida` en cada enemigo del nivel: disparos que aguanta. Con 3 lleva casco. En `guardia` y `terrazas`, la letra mayúscula lo hace blindado.
- `cazador`: te ve a 8 casillas y te persigue sin soltarte dentro de su terreno. Aguanta 5 disparos y no se vence pisándolo. Al recibir uno huye; tras dos seguidos activa un escudo breve (los disparos rebotan sin gastarse) y hay que seguirlo. Se ajusta en `CAZA` (`src/fisica.ts`).
- Cada nivel del 6 al 10 tiene un momento propio: escalinata de tiro, fosos con sierra, tres persecuciones, travesía sobre el vacío y cazador final.

## Plataformas colgantes

Con el salto mantenido, si las manos alcanzan una plataforma, el robot se sube solo. No gasta agarres.

## Pancartas del cielo

`pancartas` en `paquete/config.json`: el nombre de la agencia y una frase por nivel. En el nivel 1 el rótulo es `ROTULO` y en el 4 son los `MENSAJES` del dirigible, los dos en `src/cielo.ts`.

