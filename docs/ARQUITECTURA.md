# Arquitectura

```mermaid
flowchart LR
  subgraph Clientes
    W["Web · React + Vite<br/>portal y panel"]
    M["Móvil · Expo<br/>paciente y podología"]
  end
  subgraph Paquetes compartidos
    C["contracts<br/>esquemas Zod, tipos, formatos, colores"]
    K["api-client<br/>cliente tipado y renovación de sesión"]
  end
  W --> K
  M --> K
  K --> C
  K -->|REST /api/v1| A["API · NestJS"]
  A --> C
  A -->|Prisma| P[("PostgreSQL 18")]
  A --> D["Proceso de envío<br/>cada 10 s"]
  D -->|lee la bandeja de salida| P
  D --> E["Correo<br/>simulado o SMTP"]
  D --> X["Push<br/>simulado o Expo"]
```

## Modelo de datos

```mermaid
erDiagram
  Clinic ||--o{ User : ""
  Clinic ||--o{ Patient : ""
  Clinic ||--o{ Professional : ""
  Clinic ||--o{ Service : ""
  Clinic ||--o{ ClinicOpeningHours : ""
  Clinic ||--o{ ClinicClosure : ""
  Clinic ||--o{ AuditLog : ""
  User |o--o| Patient : "cuenta"
  User |o--o| Professional : "cuenta"
  User ||--o{ RefreshToken : ""
  User ||--o{ PushToken : ""
  Professional ||--o{ WorkingHours : ""
  Professional ||--o{ AvailabilityException : ""
  Professional ||--o{ ProfessionalService : ""
  Service ||--o{ ProfessionalService : ""
  Patient ||--o{ Appointment : ""
  Professional ||--o{ Appointment : ""
  Service ||--o{ Appointment : ""
  Appointment ||--o| Payment : ""
  Appointment ||--o{ Notification : ""
```

## Decisiones

| Decisión | Motivo | Lo que cuesta |
|---|---|---|
| **Dos barreras contra dobles reservas**: bloqueo de fila y restricción `EXCLUDE` | El bloqueo valida horarios y bloqueos; la restricción protege aunque falle el código. [Detalle](MOTOR-DE-CITAS.md) | Una extensión de PostgreSQL y SQL a mano en la migración |
| **Bandeja de salida** para los avisos | Se escriben en la misma transacción que la cita: no hay avisos de citas que no existen ni citas sin aviso | Entrega «al menos una vez» y hasta 10 s de espera |
| **Un paquete `contracts`** en lugar de `types` y `validation` | Los tipos se deducen de los esquemas Zod: separarlos crearía dos fuentes de verdad | — |
| **Sin tabla `StaffMember` ni `AppointmentStatus`** | El rol vive en `User`, la ficha profesional en `Professional`, y el estado es un `enum` | Una persona con varias clínicas necesitaría una tabla de pertenencia |
| **Permisos calculados en el servidor** y enviados con cada cita | Web y móvil muestran los botones sin copiar las reglas | Unos bytes más por respuesta |
| **`StyleSheet` con colores compartidos** en el móvil, no NativeWind | NativeWind 4 exige Tailwind 3 y la web usa el 4 | Los estilos no se copian entre plataformas |
| **NestJS 11**, no 12 | `nestjs-zod` todavía no admite el 12 | Habrá que actualizar |
| **PostgreSQL portátil** para desarrollo | Se puede arrancar sin Docker y con el mismo motor en las pruebas | Una dependencia de desarrollo |

## Preparado para varias clínicas

Cada tabla de negocio lleva `clinicId`, toda consulta filtra por la clínica de la sesión y la zona horaria es un dato de la clínica. Falta, a propósito: elegir la clínica en las rutas públicas (hoy `CLINIC_SLUG`, resuelto en `ClinicService.defaultId`) y permitir que una cuenta pertenezca a varias.

## Pagos

`Payment` guarda importe, estado, método y quién lo registró. Para añadir Stripe: crear el `PaymentIntent` en un proveedor nuevo, guardar su identificador en `providerRef` (único, para que un webhook repetido no cuente dos veces) y marcar `PAID` desde el webhook. Los datos de tarjeta nunca pasan por la API.
