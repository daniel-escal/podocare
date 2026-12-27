# PodoCare

[![CI](https://github.com/daniel-escal/podocare/actions/workflows/ci.yml/badge.svg)](https://github.com/daniel-escal/podocare/actions/workflows/ci.yml)

Reserva de citas y gestión para una clínica de podología: **web para pacientes**, **panel para la clínica** y **app móvil nativa**, sobre una misma API.

El problema de fondo es sencillo de contar y difícil de hacer bien: que dos personas no puedan quedarse con la misma hora. PodoCare lo resuelve en la base de datos, no solo en la pantalla.

**[Pruébala en línea](https://podocare-production.up.railway.app)**: reserva una cita con datos inventados. Si nadie la ha usado hace un rato, tarda unos segundos en abrirse. El panel no está abierto en la demo; está en las capturas.

![Panel: agenda semanal](docs/capturas/panel-agenda.png)

> Proyecto de portafolio. La clínica, las personas y los datos son ficticios.

## Qué hace

| Paciente (web y móvil) | Profesional (móvil y web) | Recepción y administración (web) |
|---|---|---|
| Reserva en tres pasos, con tres citas propuestas, y crea la cuenta en el último | Agenda del día y de la semana | Agenda del equipo, altas y cambios de cita |
| Cambia o cancela dentro del plazo de la clínica | Marca citas como completadas o no asistidas | Pacientes, cobros en clínica y devoluciones |
| Recibe avisos y recordatorios | Bloquea horas, si tiene permiso | Servicios, equipo, horarios, cierres y normas de reserva |
| Descarga sus datos y borra su cuenta | Ve solo a sus pacientes | Indicadores y registro de actividad |

## Capturas

**App móvil: paciente**

![App del paciente](docs/capturas/movil-paciente.png)

**App móvil: podología**

![App del profesional](docs/capturas/movil-profesional.png)

Las capturas del móvil son de la app Expo ejecutada en su versión web.

| Web | Panel |
|---|---|
| ![Inicio](docs/capturas/web-inicio.png) | ![Resumen](docs/capturas/panel-inicio.png) |
| ![Reserva](docs/capturas/web-reservar.png) | ![Pacientes](docs/capturas/panel-pacientes.png) |
| ![Mis citas](docs/capturas/web-mis-citas.png) | ![Horario de un profesional](docs/capturas/panel-profesional.png) |

## Decisiones técnicas

- **Sin citas solapadas, aunque lleguen a la vez.** La reserva se hace en una transacción con bloqueos en un orden fijo. Por debajo, PostgreSQL rechaza cualquier solape con restricciones `EXCLUDE`. Una prueba lanza 20 reservas simultáneas sobre el mismo hueco y comprueba que solo entra una. [Cómo funciona](docs/MOTOR-DE-CITAS.md)
- **Un solo contrato.** Los esquemas Zod de `packages/contracts` validan en la API, tipan los clientes y alimentan los formularios de la web y del móvil.
- **Avisos que no se pierden.** Se guardan en la misma transacción que la cita y un proceso aparte los envía, con reintentos. Si el correo falla, la reserva sigue en pie. En un fallo a medio envío, un aviso podría llegar dos veces.
- **Los permisos los decide el servidor.** Cada cita llega con lo que ese usuario puede hacer con ella. Web y móvil solo lo muestran.
- **Móvil nativo, no una web dentro de una app.** Comparte contrato, cliente y colores con la web, pero tiene sus propias pantallas.
- **Pocos datos personales.** No hay historia clínica, y los avisos push no dicen el servicio. [Seguridad y límites](docs/SEGURIDAD.md)

Diagramas y modelo de datos en [ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Tecnologías

TypeScript · NestJS · Prisma · PostgreSQL 18 · React 19 · Vite · Tailwind · TanStack Query · Expo / React Native · Zod · Vitest · Playwright · Docker

```
apps/api         API REST, motor de citas y avisos
apps/web         portal del paciente y panel
apps/mobile      app de paciente y de podología
packages/        contrato, cliente de la API y configuración compartida
e2e/             pruebas de navegador que cruzan web, móvil y panel
infrastructure/  imágenes de Docker y nginx
```

## Ponerlo en marcha

Necesitas Node 22.22 o posterior. PostgreSQL viene incluido como dependencia de desarrollo, así que no hace falta instalarlo ni usar Docker.

```bash
npm install
cp .env.example .env     # y rellena JWT_SECRET con el comando que indica el archivo
npm run build:packages
npm run db:local         # déjalo abierto y sigue en otra terminal
```

```bash
npm run db:migrate
npm run db:seed
npm run dev:api          # http://localhost:4000 · Swagger en /api/docs
```

Y, cada uno en su terminal:

```bash
npm run dev:web          # http://localhost:5180
npm run dev:mobile       # Expo: pulsa w para abrirla en el navegador
```

En un móvil físico, define `EXPO_PUBLIC_API_URL=http://<IP-de-tu-ordenador>:4000/api/v1` si la app no encuentra la API. `npm run db:seed -- --reset` **borra** los datos locales y los vuelve a crear.

### Con Docker

Con `JWT_SECRET` definido en `.env`:

```bash
docker compose up --build
```

Web en http://localhost:8080 y correos de prueba en http://localhost:8025.

### Cuentas de demostración

Contraseña de todas: `PodoCare-demo-2026`. Solo existen en los datos de ejemplo de tu ordenador; en la demo en línea no funcionan.

| Cuenta | Rol |
|---|---|
| `paciente@podocare.test` | Paciente |
| `marta@podocare.test` | Podología |
| `lucia@podocare.test` | Podología, sin permiso para bloquear horas |
| `recepcion@podocare.test` | Recepción |
| `admin@podocare.test` | Administración |

## Pruebas

```bash
npm test             # necesita db:local en marcha
npm run test:e2e     # necesita API, web (5180), móvil web (8081) y Chrome
```

| Dónde | Pruebas |
|---|---|
| API: cálculo de huecos y reglas | 18 |
| API contra PostgreSQL real: reservas, concurrencia y permisos | 50 |
| Cliente de la API | 3 |
| Web | 76 |
| Móvil | 12 |
| Navegador, de extremo a extremo | 2 |

## Despliegue

1. Usa PostgreSQL con la extensión `btree_gist` y ejecuta `prisma migrate deploy` antes de cada versión. No cargues los datos de ejemplo.
2. Construye las imágenes de `infrastructure/`. nginx sirve la web y reenvía `/api` a la API, así la cookie de sesión queda en el mismo dominio.
3. Pon HTTPS delante y define `JWT_SECRET`, `DATABASE_URL`, `WEB_ORIGINS`, `WEB_URL`, `TRUST_PROXY` y el SMTP. No copies `COOKIE_SECURE=false`, que es solo para la demostración local.
4. Para el móvil, compila con EAS indicando `EXPO_PUBLIC_API_URL` (termina en `/api/v1`). Los avisos push necesitan un `projectId` de Expo y `PUSH_PROVIDER=expo`.

### Demo pública

El `Dockerfile` de la raíz junta la web y la API en un contenedor, con `DEMO_MODE` activado: las cuentas del personal quedan cerradas, no se envía ningún correo y los datos se borran y se crean de nuevo a diario (o al despertar, si el servicio dormía). **No lo uses con datos reales.**

En Railway, crea un servicio desde este repositorio junto a un PostgreSQL y define:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `postgresql://${{Postgres.PGUSER}}:${{Postgres.PGPASSWORD}}@${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/podocare` |
| `WEB_ORIGINS` y `WEB_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `TRUST_PROXY` | `1` |
| `CLIENT_IP_HEADER` | `x-real-ip` |

`JWT_SECRET` se genera solo en cada arranque. El puerto es el 4000 y la comprobación de estado, `/api/v1/health`. La base `podocare` se crea sola en el primer arranque, así puede compartir servidor con otro proyecto.

## Estado y límites

- Los paquetes de la app para Android e iOS se generan sin errores, pero **la app no se ha probado aún en un teléfono ni en un emulador**. Falta comprobar ahí el almacén seguro, los avisos push y el teclado.
- La integración continua levanta los contenedores de Docker y comprueba que la web llega a la API. Las pruebas de navegador se ejecutan solo en local.
- El pago es en la clínica: se anotan cobros y devoluciones, sin mover dinero. Stripe no está integrado.
- Los avisos por correo y push están en modo simulado por defecto.
- No hay segundo factor ni verificación de correo. El resto está en [SEGURIDAD.md](docs/SEGURIDAD.md).
