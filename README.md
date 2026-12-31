# Slotly

SaaS de reservas online para peluquerías y barberías. Multi-tenant: cada local tiene su web en un subdominio con su marca, servicios, profesionales y reglas. El cliente final reserva desde el celular sin crear cuenta; el profesional ve su agenda y recibe el aviso en el panel; el dueño administra todo.

Proyecto de portfolio. El detalle del producto y las decisiones están en [`docs/`](docs/).

## Stack

- **Back:** Java 21, Spring Boot 4.1, Maven, Spring Web MVC, Spring Data JPA, Spring Security, Bean Validation, Flyway, springdoc-openapi.
- **Base:** PostgreSQL 17 con `btree_gist`, en Docker.
- **Front:** React + Vite + TypeScript, React Router, Tailwind.
- **Tests:** JUnit 5, AssertJ, MockMvc, Postgres real con Testcontainers, JaCoCo; Vitest + Testing Library; Playwright.
- **Repo:** uno solo, con `backend/` y `frontend/`.

Algunas piezas se incorporan por etapas (ver [`docs/05-historias-de-usuario.md`](docs/05-historias-de-usuario.md)).

## Requisitos

- **JDK 21** (por ejemplo Eclipse Temurin), con `JAVA_HOME` apuntando a él
- **Node 24**
- **Docker Desktop** con Docker Compose

## Cómo levantarlo

1. Copiar la plantilla de variables y poner una contraseña propia en `POSTGRES_PASSWORD` (en la raíz del repo):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Levantar la base (en la raíz del repo):
   ```powershell
   docker compose up -d
   ```
3. Levantar la API (en `backend/`, en su propia terminal; esperar a ver `Started SlotlyApplication`):
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
4. Levantar el front (en `frontend/`, en otra terminal; la primera vez, antes, `npm install`):
   ```powershell
   npm run dev
   ```
5. Abrir http://demo.localhost:5173

> El orden importa: si la base no está arriba, la API no arranca.

**Usuarios de la demo** (panel en http://demo.localhost:5173/ingresar; contraseña de juguete, solo existe en los datos de demo):

| Mail | Contraseña | Rol |
| --- | --- | --- |
| `admin@demo.com` | `demo1234` | admin (y profesional: Ana) |
| `bruno@demo.com` | `demo1234` | profesional (Bruno) |

Para apagar: `Ctrl+C` en las terminales del front y de la API, y `docker compose stop` en la raíz (no borra los datos).

## Tests

Back (en `backend/`; necesita Docker corriendo, porque Testcontainers levanta un Postgres 17 temporal):
```powershell
.\mvnw.cmd test
```

Front (en `frontend/`):
```powershell
npm run lint
npm test
npm run build
```

End-to-end con Playwright (los flujos críticos en un navegador de celular, contra la imagen de producción con los datos de demo y una base propia y descartable, en http://demo.localhost:8090). La primera vez, en `frontend/`, `npx playwright install chromium`. Después, desde la raíz:
```powershell
docker compose -f docker-compose.e2e.yml up -d --build --wait
```
En `frontend/`:
```powershell
npm run e2e
```
Y para apagarla y borrar su base, desde la raíz:
```powershell
docker compose -f docker-compose.e2e.yml down -v
```

Prueba de carga con [k6](https://k6.io) (en Docker, no hace falta instalarlo), contra la misma app de los end-to-end, ya levantada. Dos escenarios: 50 personas apartando la misma hora a la vez (tiene que salir una sola y 49 "ocupado", sin errores 500) y un minuto de uso normal con hasta 20 personas a la vez, que mide los tiempos (el 95 % de las consultas en menos de 500 ms y de las reservas en menos de 1 s, en esta máquina). Desde la raíz:
```powershell
docker run --rm --network slotly-e2e_default -v "${PWD}/carga:/carga" grafana/k6:1.0.0 run /carga/reserva.js
```
Al final dice qué umbrales pasaron. Para repetirla, levantar la app de nuevo con la base vacía (`down -v` y `up`), así hay horas libres.

## Desplegar la demo (gratis: Render + Neon)

La demo publicada es una sola app: la imagen del [`Dockerfile`](Dockerfile) trae la API y el front compilado, así el navegador ve un solo dominio (sin CORS y con la cookie de sesión del mismo sitio). La base va en Neon, que no vence ni se pausa por días sin uso. No hace falta tarjeta en ninguna de las dos.

**1. Base en Neon** ([neon.com](https://neon.com))

1. Crear la cuenta y un proyecto: nombre `slotly`, Postgres 17, región **AWS US East 2 (Ohio)**: la misma zona que la app en Render.
2. En "Connect", **apagar "Connection pooling"** (Flyway necesita la conexión directa: el host no tiene que terminar en `-pooler`) y anotar el host, la base, el usuario y la contraseña.

**2. App en Render** ([render.com](https://render.com))

1. Entrar con GitHub → "New" → "Web Service" → elegir este repo. Render detecta el `Dockerfile`.
2. Región **Ohio (US East)**, la misma que la base, e instancia **Free**.
3. Variables de entorno (las de la base, de Neon):

   | Variable | Valor |
   | --- | --- |
   | `SPRING_PROFILES_ACTIVE` | `prod,demo` |
   | `POSTGRES_HOST` | el host de Neon, por ejemplo `ep-algo-123.us-east-1.aws.neon.tech` |
   | `POSTGRES_DB` | la base de Neon (por ejemplo `neondb`) |
   | `POSTGRES_USER` | el usuario de Neon |
   | `POSTGRES_PASSWORD` | la contraseña de Neon |
   | `SLOTLY_DOMINIO_BASE` | `onrender.com` |
   | `SLOTLY_URL_SITIO` | la dirección que da Render, por ejemplo `https://slotly-demo.onrender.com` |
   | `SLOTLY_LOCAL_POR_DEFECTO` | `demo` |

4. En "Advanced": **Health Check Path** `/api/health`. Si ofrece "Auto-Deploy: After CI Checks Pass", elegirlo (así no se publica un commit con el CI en rojo).
5. "Create Web Service". El primer deploy tarda unos minutos (arma la imagen) y termina con "Your service is live". Las migraciones y los datos de demo se cargan solos al arrancar.

**Para probarla:** la dirección de Render abre la web de "Barbería Demo"; el panel está en `/ingresar` con los usuarios de la demo (tabla de arriba) y la documentación de la API en `/swagger-ui.html`. Los mensajes al cliente salen por el envío simulado (en los logs de Render queda solo un aviso, sin el texto ni el teléfono completo); para que "Mis turnos" se pueda probar sin WhatsApp, en la demo la pantalla del código lo muestra.

**Límites del plan gratis:**

- Render la duerme después de 15 minutos sin visitas. La primera visita después la despierta y tarda **unos 2 minutos** (Spring Boot con poco CPU); las siguientes van normal. Conviene avisarlo donde se comparta el link.
- 512 MB de memoria: la imagen le dice a la JVM que se acomode a ese límite (ver el `Dockerfile`).
- Cualquiera que entre puede cambiar los datos de la demo.

Para armar y probar la imagen en la máquina (con los mismos 512 MB de Render): `docker build -t slotly .` en la raíz.

## Mail para recuperar la contraseña

"Olvidé mi contraseña" manda un link por mail. Si falta configurarlo en producción, la opción no aparece en el ingreso. En desarrollo, el mail se ve en la terminal de la API.

**1. Preparar la cuenta.** Crear un Gmail solo para Slotly, activarle la verificación en dos pasos y generar una [contraseña de aplicación](https://myaccount.google.com/apppasswords) (16 letras).

**2. Cargar las variables** en el servidor, o en `.env` para probar en la máquina propia. La clave nunca va al repo.

| Variable | Valor |
| --- | --- |
| `SLOTLY_MAIL_USUARIO` | la cuenta de Gmail |
| `SLOTLY_MAIL_CLAVE` | la contraseña de aplicación, sin espacios |
| `SLOTLY_MAIL_REMITENTE` | opcional: otra dirección como remitente |
| `SLOTLY_MAIL_HOST` y `SLOTLY_MAIL_PUERTO` | solo si no es Gmail (por defecto, `smtp.gmail.com` y `587`) |

**3. Revisar el servidor:**

- Tiene que permitir la salida por el puerto 587. El plan gratis de Render la bloquea.
- Para un local real, `SPRING_PROFILES_ACTIVE` va en `prod`, sin `demo`: en la demo no se puede cambiar la contraseña.
- `SLOTLY_URL_SITIO` tiene que ser la dirección real, porque con ella se arma el link.

**Si el mail no llega:** mirar el correo no deseado y buscar en los logs "No se pudo mandar el mail de recuperación".

## Último recurso: cambiar a mano la contraseña del dueño

Solo si el mail no funciona o el dueño perdió esa cuenta. A un profesional se la cambia el admin desde **Profesionales → Cambiar contraseña**.

**Antes de empezar,** confirmar que quien la pide es el dueño, llamando a un teléfono que ya se conozca. No alcanza con un mail o un mensaje.

**1. Generar una contraseña provisoria en la máquina propia.** La base guarda solo un hash, y la app local sabe generarlo.

1. Levantar Slotly y entrar a http://demo.localhost:5173/ingresar como `bruno@demo.com`.
2. Tocar el mail, arriba, y poner una contraseña provisoria larga, que no se use en otro lado.
3. En la raíz del repo, copiar el hash (empieza con `$argon2id$`):
   ```powershell
   docker compose exec db psql -U slotly -d slotly -tAc "SELECT password_hash FROM usuario WHERE email = 'bruno@demo.com'"
   ```

**2. Buscar al dueño en la base real,** con su subdominio y su mail. Tiene que salir una sola fila, con `rol` en `admin` y `activo` en verdadero. Si no, no seguir.

```sql
SELECT u.id, u.email, u.rol, u.activo, l.nombre
FROM usuario u JOIN local l ON l.id = u.local_id
WHERE l.subdominio = 'SUBDOMINIO' AND u.email = 'MAIL-EN-MINUSCULAS';
```

**3. Poner la provisoria.** También cierra sus sesiones y anula los links pendientes. Tiene que devolver una fila, con su mail.

```sql
WITH cambiado AS (
  UPDATE usuario u SET password_hash = 'HASH-COPIADO'
  FROM local l
  WHERE l.id = u.local_id AND l.subdominio = 'SUBDOMINIO' AND u.email = 'MAIL-EN-MINUSCULAS'
    AND u.rol = 'admin' AND u.activo
  RETURNING u.id, u.email
), sesiones AS (
  DELETE FROM spring_session WHERE principal_name IN (SELECT id::text FROM cambiado)
), links AS (
  UPDATE recuperacion_contrasena SET estado = 'anulada'
  WHERE usuario_id IN (SELECT id FROM cambiado) AND estado IN ('pendiente', 'enviada')
)
SELECT email AS cambiada FROM cambiado;
```

**4. Terminar.**

1. Pasarle la provisoria por teléfono y pedirle que la cambie enseguida, tocando su mail en el panel.
2. Si dice "Demasiados intentos", esperar lo que indique el mensaje.
3. En la máquina propia, volver a poner `demo1234` como contraseña de Bruno.

## Convenciones

- **Nombres:** el dominio va en castellano (`Turno`, `Profesional`, `reservar()`, `estado`) y los términos técnicos en inglés (`Controller`, `Repository`, `Response`, `health`).
- **Paquetes por funcionalidad, no por capa:** cada parte del negocio tiene su paquete con todo lo suyo (`ar.com.slotly.local` tiene la entidad, el repositorio, el servicio y el controlador del local). Lo que cambia junto está junto, y las clases que no hace falta exponer quedan sin `public`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) con la historia o la etapa como alcance, por ejemplo `feat(HU-07): ofrece solo horarios que entran antes del cierre` o `chore(etapa-0): ...`.