# Motor de citas

Cómo decide PodoCare qué huecos se ofrecen y cómo garantiza que dos personas no reserven el mismo.

## Modelo de tiempo

| Dato | Se guarda como | Motivo |
|---|---|---|
| Citas y bloqueos | `timestamptz` (instante UTC) | Son momentos concretos |
| Horario de apertura y de trabajo | Minutos locales desde medianoche + día ISO | «Abrimos a las 9» sigue siendo verdad al cambiar la hora |
| Cierres y festivos | `date` | Es un día del calendario de la clínica, no un instante |

La conversión entre hora local e instante se hace en un único sitio, `schedule.ts`, con la zona horaria de la clínica. Los descansos no son una entidad: son el hueco entre dos tramos del mismo día.

## Cálculo de huecos

`computeSlots` es una función pura (sin base de datos ni reloj propio), así que se prueba de forma exhaustiva.

Para cada profesional que presta el servicio y cada fecha local del rango:

1. Si la fecha cae en un cierre de la clínica, no hay huecos.
2. **Ventanas** = tramos de trabajo ∩ tramos de apertura de ese día, convertidos a instantes.
3. **Ocupado** = citas activas `[inicio, fin + margen)` + bloqueos `[inicio, fin)`.
4. Se recorre cada ventana desde su inicio, a pasos de `slotIntervalMinutes`. Un inicio `t` es válido si:
   - `t + duración` no pasa del fin de la ventana;
   - `[t, t + duración + margen)` no toca nada ocupado (el margen sí puede pasar de la hora de cierre);
   - `t` está entre `ahora + antelación mínima` y `ahora + días máximos`.
5. Se agrupan los huecos por hora, con la lista de profesionales libres en cada uno.

El personal de la clínica puede saltarse la antelación mínima y la ventana máxima, pero nunca los solapes, los cierres ni el horario.

## Reserva segura ante peticiones simultáneas

Lo que ve el cliente es orientativo. Al reservar, el servidor repite la validación dentro de una transacción:

1. **Bloqueo de la fila del profesional** (`SELECT … FOR UPDATE`). Serializa todo lo que cambia su agenda: reservas, cambios de cita, bloqueos y cambios de horario.
2. **Bloqueo de la fila del paciente**, siempre después del profesional, para aplicar el límite de citas activas sin carreras.
3. **Nueva comprobación** de que el hueco pedido está en `computeSlots` con los datos ya bloqueados.
4. **Inserción** de la cita, el pago pendiente y las notificaciones en la misma transacción.

Como última barrera, PostgreSQL impide los solapes aunque el código tuviera un fallo o alguien escribiera directamente en la base de datos:

```sql
EXCLUDE USING gist ("professionalId" WITH =, tstzrange("startsAt","blockedUntil") WITH &&)
  WHERE (status <> 'CANCELLED')
EXCLUDE USING gist ("patientId" WITH =, tstzrange("startsAt","endsAt") WITH &&)
  WHERE (status <> 'CANCELLED')
```

La segunda evita que un paciente tenga dos citas a la vez y, de paso, neutraliza un doble envío desde el móvil. Una violación se traduce en `409 SLOT_TAKEN`.

**¿Por qué los dos mecanismos?** La restricción sola no cubre horarios ni bloqueos, que viven en otras tablas. El bloqueo solo depende de que todo el código lo respete.

### «Primer profesional disponible»

Se calculan los profesionales libres a esa hora y se ordenan por menos citas ese día. Se intenta reservar con cada uno en su propia transacción; si otro paciente se adelanta, se prueba el siguiente. Solo se devuelve `409` cuando no queda ninguno.

## Cambios y cancelaciones

- **Cambiar** una cita actualiza la misma fila con las mismas garantías. Su propio hueco no cuenta como ocupado. Si cambia de profesional se bloquean los dos, en orden de identificador, para evitar interbloqueos.
- **Cancelar** libera el hueco al instante, porque las restricciones ignoran las canceladas.
- Los pacientes respetan `cancellationNoticeHours` y `rescheduleNoticeHours`. El personal no.
- Al cambiar o cancelar se anulan los recordatorios pendientes en la misma transacción.

## Cambio de hora

El día que se adelanta el reloj, las 02:30 no existen; el que se atrasa, existen dos veces. Las ventanas se convierten a instantes por sus extremos y se recorren en tiempo real transcurrido, así que un tramo que cruce el cambio dura lo que de verdad dura.
