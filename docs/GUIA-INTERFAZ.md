# Guía de interfaz

**Público.** Pacientes de cualquier edad, muchos mayores, y personal de recepción con prisa. Priman la claridad y la rapidez.

## Reglas
- Fondo hueso, superficies blancas, tinta azul petróleo, verde petróleo para la acción principal y salvia para lo positivo. **Una** acción principal por pantalla.
- Jerarquía con tamaño y peso tipográfico, no con cajas. Una tarjeta solo cuando agrupa algo que se toca o se compara; nunca tarjetas dentro de tarjetas.
- Bordes finos; sombra solo en lo que flota. Sin degradados, cristal, brillos, emojis ni ilustraciones de archivo.
- Radios de 4, 6 y 8 px (12 como máximo en móvil). Nada de «píldoras» salvo avatares.
- Números tabulares en horas, precios y tablas.
- Animación solo para explicar un cambio de estado, por debajo de 200 ms, y respetando `prefers-reduced-motion`.
- Evitar lo genérico: rejillas de tarjetas iguales con icono, antetítulos en mayúsculas, héroes con estadísticas inventadas.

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
