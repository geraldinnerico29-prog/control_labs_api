# ControlLabs API REST

API en Express y TypeScript para administrar usuarios, ambientes, equipos, novedades y préstamos de inventario. PostgreSQL conserva los registros y Prisma adapta los modelos de la API a las tablas.

## Preparar la API

1. Usa Node.js 22 o 24 y una base PostgreSQL. Instala las dependencias con `npm ci`.
2. Copia `.env.example` como `.env` y completa los datos de PostgreSQL. Genera el valor de `JWT_SECRET` con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guárdalo en ese archivo.
3. En una base nueva, aplica `bd.sql` con psql o con la herramienta de consultas de pgAdmin. Si ya creaste la base con el SQL de una sesión anterior, aplica solo los parches pendientes de `prisma/patches/`, primero el de contraseña y luego el de novedades por ambiente. Ejecuta cada parche una sola vez.
4. Ejecuta `npm run db:generate` y `npm run build`.
5. En PowerShell 7, asigna una contraseña a cada cuenta de práctica con los siguientes comandos. Utiliza una contraseña distinta en cada caso.

```powershell
(Read-Host 'Contraseña del administrador' -MaskInput) | node scripts/set-password.cjs admin.sena@sena.edu.co
(Read-Host 'Contraseña del guarda' -MaskInput) | node scripts/set-password.cjs guarda.seguridad@sena.edu.co
(Read-Host 'Contraseña del instructor' -MaskInput) | node scripts/set-password.cjs instructor.ti@sena.edu.co
```

Inicia la API con `npm run dev` o `npm start`. La comprobación de salud es `GET http://localhost:5000/api/v1/health`.

## Rutas principales

Todas las rutas de la tabla llevan el prefijo `/api/v1`. Envía JSON para las operaciones con cuerpo y utiliza el token devuelto por el login en `Authorization: Bearer <token>` para las rutas protegidas.

| Recurso | Operaciones | Acceso |
| --- | --- | --- |
| Autenticación | `POST /auth/login` con correo y contraseña | Público |
| Usuarios | `GET/POST /usuarios`, `GET/PATCH/DELETE /usuarios/:id` | ADMIN |
| Ambientes | `GET/POST /ambientes`, `GET/PATCH /ambientes/:id` | Lectura autenticada, escritura ADMIN |
| Equipos | `GET/POST /equipos`, `GET/PATCH /equipos/:id` | Lectura autenticada, escritura ADMIN |
| Novedades | `GET/POST /novedades`, `GET/PATCH /novedades/:id` | Lectura y reporte autenticados, cambio de estado ADMIN |
| Dashboard | `GET /dashboard/metrics` | ADMIN |
| Préstamos | `POST /loans` | GUARDA |
| Préstamos | `GET /loans/history`, `GET /loans/search`, `GET /loans/:id` | ADMIN ve todo. Guarda e instructor ven sus préstamos |
| Préstamos | `PUT /loans/:id/accept` | Instructor asignado al préstamo |

### Datos de entrada

- **Usuarios.** Para crear, envía `nombre`, `email`, `rol` y `password`. `activo` es opcional. Para editar, envía uno o más de `rol`, `activo` y `password`. `DELETE` devuelve 204 y cambia `activo` a falso.
- **Ambientes.** Para crear, envía `nombre`, `bloque` y `capacidadPcs`. `estado` es opcional. `PATCH` admite esos mismos campos por separado.
- **Equipos.** Para crear, envía `placaSena`, `codigoActivo`, `tipo` y `roomId`. `estado` es opcional. Filtra con `?roomId=<uuid>` y cambia `estado` o `roomId` con `PATCH`.
- **Novedades.** Envía `descripcion`, `prioridad` y exactamente uno de `equipmentId` o `roomId`. La API obtiene el reportante del token. Usa `PATCH` con `estado` para actualizarlo.
- **Préstamos.** Envía `roomId`, `instructorId` y `numeroPc`. La API obtiene el guarda del token. El historial acepta `roomId` o `room` por nombre o número y fechas inclusivas en UTC, por ejemplo `?room=302&startDate=2026-12-01&endDate=2026-12-03`.
- **Dashboard.** Cuenta perfiles registrados, ambientes y equipos operativos, y novedades de prioridad `ALTA` pendientes o en proceso.

## Bitácora de las seis sesiones

| Sesión | Trabajo en el proyecto | Cómo comprobarlo |
| --- | --- | --- |
| 1. Base Express y Git | Separación entre inicio HTTP y configuración de Express, variables de entorno e historial Git de la inicialización. | Consultar `/health` y revisar los commits iniciales. |
| 2. Rutas y TypeScript | Routers y controladores por recurso, IDs, filtros, actualizaciones parciales y módulos del taller de práctica avanzada. | `npm run build` y colección de Postman. |
| 3. Middlewares | Auditoría antes del procesamiento del cuerpo, validación del DTO y manejador global de errores. | Enviar un préstamo válido, uno incompleto y uno con `numeroPc` como texto. Solo el primero genera un préstamo. JSON distingue el número de una cadena. La ruta de error de prueba devuelve un 500 genérico en desarrollo. |
| 4. Servicios y repositorio en memoria | El servicio de préstamos se prueba con una implementación en memoria del contrato de persistencia. | `npm test` comprueba creación, filtro, aceptación, 404, 409 y que una nueva instancia está vacía. |
| 5. Prisma y PostgreSQL | El adaptador Prisma utiliza el modelo relacional, preserva los datos tras la reconexión y serializa los IDs BIGINT como cadenas. | `npm run test:integration` y archivos SQL de la carpeta `prisma/patches/`. |
| 6. JWT y RBAC | Login, contraseñas con bcrypt y autorización por rol y dueño del préstamo. | Ejecutar el flujo de Postman y comprobar 401 sin token, 403 con rol o instructor incorrecto, 200 para el instructor asignado y 409 en el segundo intento. |

El proyecto sigue el modelo de las sesiones 5 y 6. Los perfiles son ADMIN, GUARDA e INSTRUCTOR. El login es local con JWT y el préstamo registra la cantidad de computadores, según el modelo relacional final.

En la verificación local pasaron la compilación, la prueba en memoria y la prueba de integración con 54 solicitudes HTTP usando Prisma y una base PostgreSQL temporal mediante PGlite. También se aplicó el parche de novedades sobre el esquema anterior y se comprobó que conservó una novedad existente.

## Postman y pruebas

Importa `postman/ControlLabs.postman_collection.json`. Define `guardPassword`, `instructorPassword` y `roomId` en el entorno activo. Obtén el UUID de una sala con `SELECT id, nombre FROM rooms ORDER BY nombre LIMIT 5;`. Ejecuta la colección en el orden indicado. Los scripts guardan los tokens y el ID del préstamo y comprueban los códigos de respuesta.

`npm test` ejecuta la práctica en memoria. `npm run test:integration` ejecuta las pruebas HTTP con Prisma y escribe datos de prueba. Usa una base de pruebas con el esquema de `bd.sql` y sus propias variables de entorno. La prueba comprueba las operaciones de los módulos, los cambios parciales, los rechazos y la reconexión. Los registros creados se conservan para inspección.
