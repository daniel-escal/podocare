# Guía de interfaz

**Público.** Pacientes de cualquier edad, muchos mayores, y personal de recepción con prisa. Priman la claridad y la rapidez.

## La idea: un paseo por la orilla
Arena, mar y huellas, siempre con aspecto de foto real: nada de dibujos planos. Las imágenes son una escena propia generada con `docs/marca/playa.mjs`, sin fotos de terceros. Los encuadres están en `docs/marca/encuadres.json`.

## Reglas
- **Colores.** Arena para lo que se elige y para la portada; azul mar para enlaces, selección, la cita confirmada y todo el panel; rojo para el botón principal del paciente, **uno por pantalla**. Los errores y lo que borra van en granate, nunca en ese rojo. Los valores viven en `packages/contracts/src/tokens.ts`.
- **La hora de la cita es siempre lo más grande.**
- **Letra:** Lexend, diseñada para leer con facilidad. Títulos en negrita y texto normal; sin más familias.
- **Formas:** esquinas de 24 px en tarjetas y 16 px en botones del paciente. El panel usa 6 y 8 px.
- Las tarjetas de arena no llevan borde ni sombra. Nunca una tarjeta dentro de otra.
- La foto de la orilla aparece en la portada y la bienvenida, en una franja en lo alto de las páginas y en la cita confirmada. El panel y las pantallas del profesional no llevan fotos: ahí se trabaja con muchos datos.
- El texto solo va sobre arena seca, nunca sobre huellas, espuma o agua. Contraste mínimo de 4,5:1 medido sobre la foto.
- El paso de la reserva se dice con texto («Paso 2 de 3») y una barra de tres tramos.
- Las fotos son decorativas y se ocultan a los lectores de pantalla.
- Animación solo para explicar un cambio de estado, por debajo de 200 ms, y respetando `prefers-reduced-motion`.

## Textos
- Español de España, tuteo, frases cortas. Los botones dicen lo que hacen: «Confirmar cita», no «Aceptar». El aviso posterior usa el mismo verbo: «Cita confirmada».
- Los errores explican qué ha pasado y qué hacer. Nada de testimonios, cifras ni afirmaciones médicas inventadas.

## Accesibilidad (WCAG 2.2 AA)
- Todo con teclado y foco visible; etiqueta en cada campo y error asociado con `aria-describedby`; el estado nunca solo con color.
- Las pantallas de pacientes, en web y en la app, están pensadas para personas mayores: una pregunta por pantalla, texto base de 18 px y botones de 48 px o más. Las del personal son más densas: 16 px en la app y 14 px en el panel.

## Estados
Cada consulta tiene carga (esqueleto con la forma final), vacío (qué es y qué hacer) y error (mensaje y «Reintentar»). Cada acción deshabilita su botón mientras se envía. Ante `SLOT_TAKEN` se explica y se recargan los huecos sin perder lo elegido.

## Horas
Siempre en `clinic.timezone`, con las funciones de `@podocare/contracts`. Nunca en la zona del dispositivo.
