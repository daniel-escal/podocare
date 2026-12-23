# Seguridad y privacidad

Medidas técnicas del proyecto. **No es una declaración de cumplimiento del RGPD ni de la LOPDGDD**: eso exige una revisión legal, un registro de tratamientos y contratos con los proveedores.

## Acceso
- Contraseñas con Argon2id. Mismo mensaje y mismo trabajo de cálculo exista o no la cuenta.
- Token de acceso de 15 minutos, solo en memoria. El de renovación dura 30 días, rota en cada uso y se guarda como hash. Si reaparece uno ya usado se cierra esa familia de sesiones.
- En la web viaja en una cookie `HttpOnly` y `SameSite=Strict`; en el móvil, en el almacén seguro del sistema.
- **Denegar por defecto**: una ruta sin rol declarado no es accesible. Una prueba recorre las rutas con cada rol.
- Rol y estado de la cuenta se leen en cada petición: desactivar a alguien surte efecto al momento.
- Un recurso ajeno responde 404, para no confirmar que existe.
- 10 intentos por minuto e IP en las rutas de acceso y 300 en el resto.

## Datos
- Solo nombre, correo, teléfono y citas. **Sin historia clínica**: un futuro módulo clínico debería ir aparte, con sus propios permisos.
- El nombre del servicio puede revelar algo de salud, así que no aparece en los avisos push, que se ven con el móvil bloqueado.
- Podología ve a los pacientes de su agenda, sin las notas administrativas.
- El paciente puede descargar sus datos y borrar su cuenta. El borrado anonimiza la ficha y conserva las citas sin datos personales.
- Quedan registradas las acciones del personal y la consulta de fichas, sin datos personales en el registro.

## Límites conocidos
- El correo no se verifica al registrarse. Por eso una cuenta nueva **no** se vincula sola a una ficha creada en recepción, aunque coincida el correo.
- El registro indica si un correo ya tiene cuenta. Evitarlo exige confirmación por correo.
- No hay segundo factor para el personal. Sería lo primero que añadir antes de un uso real.
- El contador de intentos vive en memoria: con varias instancias haría falta un almacén común.
- El proveedor de correo simulado escribe los mensajes en el registro. Es solo para desarrollo.
- `npm audit` avisa de `mysql2` y `effect`, que llegan con la línea de comandos de Prisma y no participan en las peticiones, y de `glob`, `minimatch` y `plist`, de las herramientas de compilación de Expo.
- Anotar una devolución no mueve dinero: solo registra lo que ya se ha hecho en la clínica.
