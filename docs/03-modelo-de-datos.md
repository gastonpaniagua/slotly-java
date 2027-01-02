# Modelo de datos

Modelo acordado para la v1 (diseñado el 2026-10-05 en la versión TypeScript y conservado al pasar a Java + Spring Boot). La fuente de verdad del código van a ser las migraciones SQL de Flyway: las tablas, claves y reglas se escriben a mano en SQL, y las entidades JPA se validan contra ese esquema (`spring.jpa.hibernate.ddl-auto=validate`), nunca al revés.

Mapeo JPA (2026-10-27): las relaciones se guardan como ids simples (`UUID localId`, `UUID profesionalId`), sin `@ManyToOne`, porque las claves foráneas compuestas comparten la columna `local_id` y Hibernate no las mapea bien; la integridad entre locales la garantiza la base. Cada entidad mapea solo las columnas que usa la etapa en curso y suma las demás cuando se necesitan.

```mermaid
erDiagram
    LOCAL ||--o{ PROFESIONAL : tiene
    LOCAL ||--o{ SERVICIO : ofrece
    LOCAL ||--o{ CLIENTE : tiene
    PROFESIONAL ||--o{ TURNO : atiende
    CLIENTE |o--o{ TURNO : reserva
    TURNO ||--o{ TURNO_SERVICIO : incluye
    SERVICIO ||--o{ TURNO_SERVICIO : "aparece en"
    PROFESIONAL ||--o{ PROFESIONAL_SERVICIO : hace
    SERVICIO ||--o{ PROFESIONAL_SERVICIO : "lo hacen"
    PROFESIONAL ||--o{ HORARIO : trabaja
    TURNO |o--o{ TURNO : "reprogramado de"
    LOCAL ||--o{ USUARIO : tiene
    PROFESIONAL |o--o| USUARIO : "entra como"
    LOCAL {
        uuid id PK
        string nombre
        string subdominio UK
        string zona_horaria
        boolean activo
        enum plan "base, pro (lo define Slotly)"
        string marca "descripcion, logo_url, color_acento"
        string contacto "whatsapp, instagram, tiktok, facebook (todos opcionales; de las redes se guarda el usuario, no la URL)"
        string ubicacion "direccion, ciudad, latitud, longitud"
        string pago "alias, cbu, titular_cuenta, link_resena"
        int reglas "intervalo, limpieza, anticipacion, tope, cancelacion, max turnos, apartado"
    }
    SERVICIO {
        uuid id PK
        uuid local_id FK
        string nombre
        string descripcion
        int duracion_min
        int precio "en pesos, sin centavos"
        int limpieza_min "opcional, pisa la del local"
        int orden
        string foto_url
        boolean activo
    }
    PROFESIONAL {
        uuid id PK
        uuid local_id FK
        string nombre
        string foto_url
        string telefono_whatsapp
        int orden
        boolean activo
        decimal comision_pct "0 a 100; null sin definir"
    }
    CLIENTE {
        uuid id PK
        uuid local_id FK
        string nombre
        string telefono "normalizado, único por local; null solo en clientes de turnos manuales"
        string email "opcional"
        datetime consentimiento_en
        datetime ultima_resena_pedida_en
    }
    TURNO {
        uuid id PK
        uuid local_id FK
        uuid profesional_id FK
        uuid cliente_id FK "null en bloqueos y en apartados"
        enum tipo "reserva, manual, bloqueo"
        enum estado "apartado, confirmado, cancelado, vencido, completado, ausente"
        datetime inicio "UTC"
        datetime fin "UTC, fin del servicio"
        datetime ocupado_hasta "fin + limpieza"
        datetime vence_en "solo apartados"
        string token_hash UK "link de Mi turno, hasheado"
        datetime token_vence_en
        enum forma_pago "efectivo, transferencia"
        string nota
        string motivo "texto de un bloqueo"
        uuid reprogramado_de_id FK
        decimal comision_pct "copiada al marcar vino"
        datetime marcado_en "primera marca de vino o no vino"
    }
    TURNO_SERVICIO {
        uuid turno_id PK, FK
        uuid servicio_id PK, FK
        uuid local_id FK
        int duracion_min "copiada al reservar"
        int precio "copiado al reservar"
    }
    PROFESIONAL_SERVICIO {
        uuid profesional_id PK, FK
        uuid servicio_id PK, FK
        uuid local_id FK
    }
    HORARIO {
        uuid id PK
        uuid local_id FK
        uuid profesional_id FK
        int dia_semana "0 domingo a 6 sábado"
        time hora_inicio "hora del local"
        time hora_fin "hora del local"
    }
    USUARIO {
        uuid id PK
        uuid local_id FK
        string email "en minúsculas, único por local"
        string password_hash "argon2id"
        enum rol "admin, profesional"
        uuid profesional_id FK "obligatorio para profesional; opcional para el admin que también atiende"
        boolean activo
    }
```

## Valores por defecto de las reglas del local (doc 01 §3.3)

| Columna                | Default | Qué es                                            |
| ---------------------- | ------- | ------------------------------------------------- |
| `intervalo_min`        | 15      | Cada cuánto se ofrece un horario de inicio        |
| `limpieza_min`         | 0       | Minutos libres después de cada turno              |
| `anticipacion_min`     | 60      | No se puede reservar para dentro de menos de esto |
| `tope_dias`            | 30      | Hasta cuántos días hacia adelante se reserva      |
| `cancelar_hasta_horas` | 3       | Hasta cuándo se cancela o reprograma sin llamar   |
| `max_turnos_futuros`   | 2       | Turnos futuros por teléfono                       |
| `apartado_min`         | 5       | Cuánto dura el apartado del horario               |

## Reglas que el diagrama no muestra

- **Turnos que no se pisan:** un profesional no puede tener dos filas de `turno` cuyos rangos `[inicio, ocupado_hasta)` se crucen, salvo que estén `cancelado` o `vencido`. Lo garantiza PostgreSQL con un constraint de exclusión (`btree_gist`), no el código. El rango es semiabierto: 10:00–10:45 y 10:45–11:30 no se pisan. Las columnas son `timestamptz` y el rango es `tstzrange` (no `tsrange` sobre `timestamp` sin zona). La extensión `btree_gist` la crea la primera migración, no un script de Docker, para que exista también en la base de tests y en producción.
- **Bloqueos y apartados en la misma tabla:** un constraint de exclusión mira una sola tabla, así que los bloqueos (feriados, vacaciones, "el jueves salgo a las 18") son filas de `turno` con `tipo = 'bloqueo'` y sin cliente, y la reserva en curso es una fila con `estado = 'apartado'` y `vence_en`. Así los dos pasan por la misma regla que los turnos. Un bloqueo de todo el local es una fila por profesional, en una transacción.
- **Apartados vencidos:** el constraint no puede depender de `now()`, así que un apartado vencido que sigue figurando como `apartado` todavía bloquea. La transacción que reserva primero pasa a `vencido` los apartados vencidos que se cruzan con el horario pedido y después inserta; si dos lo hacen a la vez, el constraint deja entrar a uno solo. El cálculo de horas libres trata como libre a un apartado vencido. Confirmar es un `UPDATE` de la misma fila (`apartado → confirmado`). Un trabajo programado limpia los viejos (Etapa 8).
- **Limpieza:** `ocupado_hasta = fin + limpieza` lo calcula la API, porque un índice no puede sumar intervalos a fechas con zona.
- **Integridad entre locales:** profesional, servicio, cliente y turno tienen un único `(local_id, id)`, y todas las relaciones entre ellos usan claves foráneas compuestas `(local_id, x_id)`. La base rechaza un turno del local A con un profesional, cliente o servicio del local B, aunque la API tenga un bug. Esta es la regla de seguridad más importante del multi-tenant.
- **Horarios:** dos franjas del mismo profesional y día no se pueden pisar (otro constraint de exclusión) y el fin tiene que ser posterior al inicio. Una pausa son dos franjas. En la versión TypeScript se guardaban en minutos desde la medianoche porque Prisma maneja mal el tipo `time`; con JPA, `time` se mapea limpio a `LocalTime`, así que se usa `time`, con un tipo rango propio (`rango_hora`) para el constraint de exclusión, porque Postgres no trae uno para `time`. (Confirmado 2026-10-14)
- **Coherencia del turno (CHECK):** `fin > inicio`, `ocupado_hasta >= fin`, todo apartado tiene `vence_en`, un bloqueo nunca tiene cliente, y una reserva o turno manual tiene cliente salvo mientras está `apartado` o si venció sin confirmarse (`vencido`); la V7 corrigió esa regla (2026-11-12). El apartado se crea al llegar al paso de datos, antes de conocer al cliente; el `UPDATE` que lo confirma completa el `cliente_id`. (2026-10-12)
- **Valores válidos (CHECK):** subdominio en minúsculas, color en `#rrggbb`, duración del servicio entre 5 y 480 minutos, precio no negativo y reglas del local dentro de rangos razonables.
- **Cliente único por local:** no puede haber dos clientes con el mismo `telefono` en el mismo local (`UNIQUE (local_id, telefono)`; Postgres permite varios nulos). El teléfono se normaliza a formato internacional (`+549...`) antes de guardarlo, para que `11 2345-6789` y `+54 9 11 2345-6789` sean el mismo cliente. El teléfono es obligatorio en toda reserva web (lo valida la API: la regla cruza `turno` y `cliente`, así que no puede ser un CHECK) y opcional solo en los turnos manuales del panel (HU-28). (2026-10-12)
- **Visitas y faltas:** no se guardan como contador. Se calculan contando los turnos `completado` y `ausente` del cliente, igual que los horarios libres se calculan desde la agenda: una sola fuente de verdad. (2026-10-12)
- **Máximo de turnos futuros por teléfono:** lo chequea la API dentro de la transacción de reserva, bloqueando la fila del cliente (`SELECT … FOR UPDATE`) antes de contar, para que dos reservas simultáneas del mismo teléfono no pasen las dos.
- **Precio y duración copiados:** `turno_servicio` guarda la duración y el precio del momento de la reserva. Cambiar un servicio solo afecta a turnos nuevos.
- **Token del turno:** se guarda solo el hash (nunca el token en texto plano) y tiene vencimiento. Si se filtra la base, no se filtran los links.
- **Usuarios del panel (V8, 2026-11-12):** el mail es único por local y se guarda en minúsculas, porque el login es en el subdominio de cada local (la misma persona puede tener cuenta en dos). La contraseña se guarda solo como hash argon2id (un CHECK rechaza cualquier otra cosa). Un usuario `profesional` siempre tiene `profesional_id`, del mismo local (clave foránea compuesta), y cada profesional tiene a lo sumo un usuario. Las sesiones viven en las tablas de Spring Session (`spring_session` y `spring_session_attributes`), creadas por la misma migración.
- **Estilo copiado en el turno (Etapa 10):** el nombre del estilo se conserva siempre. La foto, si el trabajo se borró, se conserva hasta que pasa el turno; un trabajo diario limpia la referencia y borra la imagen si nadie más la usa. (2026-12-19)
- **Fotos del Lookbook (Etapa 10):** las de la demo son archivos estáticos del front, con la URL en `trabajo_foto`; las de los locales reales van a la tabla `imagen` (D10, D13). (2026-12-19)
- **Fondo de portada (V15, 2026-12-22):** `local.fondo_portada` es `color` (por defecto) o `foto`, y `local.fondo_foto_url` guarda la foto, distinta de la tapa de la revista. Un CHECK impide elegir `foto` sin una foto cargada. Al volver a `color` la foto se conserva; al quitarla o reemplazarla se borra si nadie más la usa. La API rechaza una foto que no sea de ese local.
- **Plan del local (V16, 2026-12-23):** `local.plan` es `base` (por defecto) o `pro`. Lo cambia Slotly por SQL; el dueño no puede desde su panel (D15).
- **Comisión (V16, 2026-12-23):** `profesional.comision_pct` es el porcentaje actual; null es "sin definir", que no es lo mismo que 0. Al marcar "vino" se copia a `turno.comision_pct`, igual que el precio en `turno_servicio`: cambiarla después no toca ese turno. Con "no vino" queda en null. La primera comisión que se define se copia también a los turnos completados que no tenían; después no cambian (V18, 2027-01-01).
- **Asistencia (V18, 2027-01-01):** `turno.marcado_en` guarda la primera vez que se marcó "vino" o "no vino"; corregir la marca no lo cambia. Una marca se puede corregir el día del turno o el día en que se marcó, en hora del local. Null: sin marcar, o marcado antes de V18.
- **Apariencia del panel (V19, 2027-01-02):** `local.color_panel`: null es "el mismo que la web", y lo sigue si cambia. `local.modo_panel`: `claro` (por defecto), `oscuro` o `auto`. Un local sin `color_acento` todavía no eligió color: su admin ve la pantalla de primer ingreso (D16).
- **Cuentas del dashboard:** no se guardan, se calculan de los turnos en cada pedido. Completado es lo marcado como "vino"; estimado suma los confirmados. El ausentismo es ausentes sobre completados más ausentes, sin contar los que nadie marcó. Un turno reprogramado no cuenta como cancelación. Los clientes nuevos y recurrentes son solo los que tienen teléfono, porque sin él cada turno manual crea un cliente.
- **Índices (V16):** `turno_local_inicio` (los turnos de un local entre dos fechas), `turno_cliente_inicio` (si un cliente ya venía) y `turno_reprogramado_de` (qué turno reemplazó a otro).
- **Fechas:** los turnos se guardan en UTC (`timestamptz`, `Instant` en Java) y los horarios de trabajo en hora del local. Todo se muestra en hora del local, con la zona fija del local (`America/Argentina/Buenos_Aires`).

## Tablas que se agregan en su etapa

Para no crear tablas que nadie usa todavía, cada una entra con su migración en la etapa que la necesita:

| Tabla                             | Para qué                                                           | Etapa |
| --------------------------------- | ------------------------------------------------------------------ | ----- |
| `usuario` y tablas de sesión      | Login del panel (argon2id, sesiones guardadas en Postgres). Creadas en la V8 | 5     |
| `codigo_verificacion`             | Código por teléfono para volver a entrar (hasheado, con intentos)  | 6     |
| `mensaje`                         | Mensajes al cliente con estado de entrega y clave única (no duplicar) | 8     |
| `notificacion`                    | Avisos al profesional en el panel                                  | 8     |
| `lookbook`                        | Configuración de la revista: una por local (la clave es `local_id`), apagada por defecto. Nombre, título, subtítulo, edición, lema, URL de portada, estilo, colores principal, de fondo y de texto (opcionales: sin color, los del estilo), texto de contraportada, `creado_en` y `actualizado_en` | 10    |
| `categoria_trabajo`               | Categorías propias de cada local; nombre único por local sin distinguir mayúsculas | 10    |
| `trabajo`                         | Trabajos del Lookbook: nombre (1-60), descripción (hasta 280), `categoria_id`, `profesional_id` y `servicio_id` opcionales con clave foránea compuesta con `local_id` (si se borra la categoría, el trabajo queda sin categoría), orden, publicado, destacado, composición y `demo` (contenido ilustrativo) | 10    |
| `trabajo_foto`                    | Hasta 4 fotos por trabajo: URL, orden, papel (`principal`, `extra`, `antes`, `despues`), encuadre y texto alternativo; una sola principal | 10    |

En la Etapa 10, `turno` suma `trabajo_id` (el trabajo elegido en "Quiero este corte"; queda vacío si el trabajo se borra) y `estilo_nombre` y `estilo_foto_url`, copias del momento de la reserva, igual que el precio en `turno_servicio`. Un CHECK impide foto sin nombre.

## Datos de demostración

Local `demo` (zona `America/Argentina/Buenos_Aires`): 4 servicios activos y 1 oculto, 2 profesionales (Ana y Bruno), horario de martes a sábado de 10 a 13 y de 16 a 20, intervalo de 15 minutos, anticipación mínima 1 h, tope 30 días. Un segundo local, `otra`, sirve para probar el aislamiento entre locales.

Dashboard Pro: `demo` tiene plan `pro` y `otra`, `base`. `R__turnos_demo.sql` carga 24 clientes ficticios y unos 300 turnos de los 75 días anteriores a la fecha en que corre; ninguno futuro, para no ocupar horarios. Bruno tiene 45 % de comisión y Ana, sin definir.

Lookbook (Etapa 10): el local `demo` tiene la revista activa con 8 trabajos marcados como `demo` y el cartel "Contenido ilustrativo". Van en un script repetible aparte, `R__lookbook_demo.sql`, para no cambiar el checksum de `R__datos_demo.sql`.
