# Historias de usuario (backlog v1)

Contrato del trabajo de la v1. Sale de los docs 01 a 04 y de las decisiones del 2026-10-02 y 2026-10-05. Gaston lo aprobó el 2026-10-05; el 2026-10-10 se reinició el proyecto en Java + Spring Boot + React y se conserva tal cual, con todas las historias en Pendiente y las URLs de desarrollo de Vite (puerto 5173). Cada historia se resuelve en una etapa y no pasa a **Hecha** hasta que todos sus criterios estén cubiertos por un test automático o por un caso manual ejecutado por Gaston (ver `06-estrategia-de-testing.md` y `07-plan-de-pruebas.md`).

## Cómo leer este documento

- **Formato:** "Como [rol] quiero [acción] para [beneficio]". Roles: _cliente_ (reserva sin cuenta), _profesional_, _admin_ (dueño del local) y, solo si hace falta, _Slotly_ (la plataforma).
- **Prioridad:** Debe (sin esto no hay v1), Debería (importante, pero la v1 sale sin ella si hace falta), Podría (si sobra tiempo).
- **Tamaño:** S (menos de un día), M (uno a tres días), L (más de tres días). Es una estimación para ordenar, no un compromiso.
- **Criterios:** se citan como `HU-07 CA3`. Ese ID va en el nombre del test o del caso manual que lo cubre.
- **Estado:** Pendiente, En curso, Hecha.
- **Datos de ejemplo:** "el local demo" es el del seed: `demo.localhost:5173`, zona `America/Argentina/Buenos_Aires`, 2 profesionales (Ana y Bruno), horario 10 a 13 y 16 a 20, intervalo de 15 min, anticipación mínima 1 h, tope 30 días.

## Resumen

| ID    | Historia                                          | Rol                 | Prioridad | Tamaño | Etapa | Estado    |
| ----- | ------------------------------------------------- | ------------------- | --------- | ------ | ----- | --------- |
| HU-01 | Ver los servicios del local con precio y duración | cliente             | Debe      | S      | 1     | Hecha     |
| HU-02 | Ver horarios de atención y ubicación              | cliente             | Debe      | S      | 1     | Hecha     |
| HU-03 | Tener mi dirección web con mi marca               | admin               | Debe      | M      | 1     | Hecha     |
| HU-04 | Que los datos de mi local no se mezclen con otro  | admin               | Debe      | M      | 1     | Hecha     |
| HU-05 | Elegir uno o varios servicios y ver el total      | cliente             | Debe      | S      | 2     | Hecha     |
| HU-06 | Elegir profesional o "cualquiera"                 | cliente             | Debe      | S      | 2     | Hecha     |
| HU-07 | Ver solo las horas en las que entra lo que elegí  | cliente             | Debe      | L      | 3     | Hecha     |
| HU-08 | Ver en gris los días sin lugar                    | cliente             | Debe      | M      | 3     | Hecha     |
| HU-09 | Que la lista de horas se actualice sola           | cliente             | Debería   | S      | 3     | Hecha     |
| HU-10 | Reservar sin crear cuenta                         | cliente             | Debe      | M      | 4     | Hecha     |
| HU-11 | Que nadie me saque el horario mientras completo   | cliente             | Debe      | M      | 4     | Hecha     |
| HU-12 | Elegir otra hora si la mía se ocupó               | cliente             | Debe      | S      | 4     | Hecha     |
| HU-13 | Que nunca haya dos turnos superpuestos            | admin               | Debe      | M      | 4     | Hecha     |
| HU-14 | Máximo 2 turnos futuros por teléfono              | admin               | Debe      | S      | 4     | Hecha     |
| HU-15 | Frenar reservas automáticas                       | admin               | Debe      | S      | 4     | Hecha     |
| HU-16 | Iniciar y cerrar sesión en el panel               | profesional y admin | Debe      | M      | 5     | Hecha     |
| HU-17 | Ver mi agenda del día y de la semana              | profesional         | Debe      | M      | 5     | Hecha     |
| HU-18 | Ver la agenda de todos los profesionales          | admin               | Debe      | S      | 5     | Hecha     |
| HU-19 | Ver mi turno desde el link                        | cliente             | Debe      | M      | 6     | Hecha     |
| HU-20 | Cancelar mi turno                                 | cliente             | Debe      | S      | 6     | Hecha     |
| HU-21 | Reprogramar mi turno                              | cliente             | Debe      | M      | 6     | Hecha     |
| HU-22 | Volver a entrar con mi teléfono y un código       | cliente             | Debería   | M      | 6     | Hecha     |
| HU-23 | Ver mi historial y reservar lo mismo de nuevo     | cliente             | Podría    | S      | 6     | Hecha     |
| HU-24 | Administrar servicios                             | admin               | Debe      | M      | 7     | Hecha     |
| HU-25 | Administrar profesionales y sus usuarios          | admin               | Debe      | M      | 7     | Hecha     |
| HU-26 | Cargar el horario semanal con pausas              | admin               | Debe      | M      | 7     | Hecha     |
| HU-27 | Bloquear días y horas (feriados, vacaciones)      | admin y profesional | Debe      | M      | 7     | Hecha     |
| HU-28 | Cargar un turno manual                            | admin y profesional | Debe      | S      | 7     | Hecha     |
| HU-29 | Mover o cancelar un turno desde la agenda         | admin y profesional | Debe      | M      | 7     | Hecha     |
| HU-30 | Marcar "vino" o "no vino"                         | admin y profesional | Debe      | S      | 7     | Hecha     |
| HU-31 | Ver mis clientes con visitas y faltas             | admin               | Debe      | S      | 7     | Hecha     |
| HU-32 | Configurar datos y reglas del local               | admin               | Debe      | M      | 7     | Hecha     |
| HU-33 | Ver un resumen de la semana                       | admin               | Podría    | S      | 7     | Hecha     |
| HU-34 | Borrar los datos de un cliente que lo pide        | admin               | Podría    | S      | 7     | Hecha     |
| HU-35 | Recibir la confirmación con el link de mi turno   | cliente             | Debe      | S      | 8     | Hecha     |
| HU-36 | Recibir un recordatorio 24 h antes                | cliente             | Debe      | M      | 8     | Hecha     |
| HU-37 | Enterarme de cada reserva, cancelación o cambio   | profesional         | Debe      | M      | 8     | Hecha     |
| HU-38 | Pedirle reseña al cliente sin cansarlo            | admin               | Debe      | M      | 8     | Hecha     |
| HU-39 | Ver si el mensaje al cliente se entregó           | admin               | Debería   | S      | 8     | Hecha     |
| HU-40 | Hojear los trabajos del local en una revista      | cliente             | Debería   | L      | 10    | Pendiente |
| HU-41 | Ver cada trabajo con sus fotos y su servicio      | cliente             | Debería   | M      | 10    | Pendiente |
| HU-42 | Reservar el corte que me gustó                    | cliente             | Debería   | M      | 10    | Pendiente |
| HU-43 | Ver el estilo elegido en la agenda                | profesional         | Debería   | S      | 10    | Pendiente |
| HU-44 | Administrar los trabajos                          | admin               | Debería   | L      | 10    | Pendiente |
| HU-45 | Subir las fotos de los trabajos                   | admin               | Debería   | M      | 10    | Pendiente |
| HU-46 | Configurar la revista                             | admin               | Debería   | M      | 10    | Pendiente |
| HU-47 | Que la revista no me frene                        | cliente             | Debería   | S      | 10    | Pendiente |
| HU-48 | Ver cómo viene el local en un período             | admin               | Debería   | L      | 12    | En curso  |
| HU-49 | Saber cuánto rindió cada profesional              | admin               | Debería   | M      | 12    | En curso  |
| HU-50 | Exportar el período a CSV                         | admin               | Debería   | S      | 12    | En curso  |
| HU-51 | Ver el resumen según el plan                      | Slotly              | Debería   | S      | 12    | En curso  |
| HU-52 | Cambiar mi contraseña                             | profesional y admin | Debería   | S      | —     | Hecha     |
| HU-53 | Cambiarle la contraseña a un profesional          | admin               | Debería   | S      | —     | Hecha     |
| HU-54 | Recuperar mi contraseña por mail                  | profesional y admin | Debería   | M      | —     | Hecha     |
| HU-55 | Cambiar el mail de ingreso                        | profesional y admin | Debería   | S      | —     | Hecha     |
| HU-56 | Elegir los colores de mi web y mi panel           | admin               | Debería   | M      | 13    | Pendiente |
| HU-57 | Elegir el color la primera vez que entro          | admin               | Debería   | S      | 13    | Pendiente |
| HU-58 | Usar el panel en modo oscuro                      | profesional y admin | Podría    | M      | 13    | Pendiente |
| HU-59 | Ver el día de un vistazo                          | profesional y admin | Debería   | L      | 13    | Pendiente |

La Etapa 9 (calidad, observabilidad y cierre) no agrega historias nuevas: cubre HU-03 CA6 y refuerza la cobertura de las anteriores (e2e, carga, logs, deploy).

La Etapa 10 (Lookbook) es la primera de la v1.1: suma HU-40 a HU-47 (pedido del 2026-12-19).

La Etapa 11 (rediseño de la home) se descartó el 2026-12-21 y no dejó historias. La Etapa 12 (Dashboard Pro) suma HU-48 a HU-51 (pedido del 2026-12-23).

HU-52 a HU-55 no son de ninguna etapa: salieron de la auditoría de seguridad del 2026-12-25.

La Etapa 13 (rediseño del panel) suma HU-56 a HU-59 (pedido del 2027-01-02).

---

## Etapa 1 · Cimientos y home del local

### HU-01 · Ver los servicios del local

Como **cliente** quiero ver los servicios del local con su precio y duración para saber qué puedo reservar y cuánto me va a salir.
Prioridad: Debe · Tamaño: S · Etapa: 1 · Estado: Hecha

- **CA1.** Dado el local demo con servicios activos, cuando abro `demo.localhost:5173`, entonces veo cada servicio activo con nombre, descripción corta, precio en pesos (`$ 8.000`) y duración (`45 min`, `1 h 15 min`), en el orden que definió el local.
- **CA2.** Dado un servicio oculto (inactivo), cuando abro la home, entonces no aparece ni en la página ni en la respuesta de la API pública.
- **CA3.** Dado un local sin servicios activos, cuando abro la home, entonces veo "Todavía no hay servicios para reservar" y no un error.
- **CA4.** Dado que la API no responde, cuando abro la home, entonces veo un mensaje amable de "No pudimos cargar la página, probá de nuevo en un rato" sin detalles técnicos.

### HU-02 · Ver horarios de atención y ubicación

Como **cliente** quiero ver los horarios de atención de la semana y cómo llegar para saber cuándo y dónde ir.
Prioridad: Debe · Tamaño: S · Etapa: 1 · Estado: Hecha

- **CA1.** Dado el horario del seed (10 a 13 y 16 a 20, de martes a sábado), cuando abro la home, entonces veo cada día de la semana con sus franjas en hora del local y "Cerrado" en los días sin horario.
- **CA2.** Dado que mi navegador está en otra zona horaria, cuando abro la home, entonces los horarios se siguen mostrando en hora del local.
- **CA3.** Dado un local con dirección cargada, cuando abro la home, entonces veo la dirección, un mapa embebido y un botón "Cómo llegar" que abre Google Maps con esa dirección.
- **CA4.** Dado un local sin dirección cargada, cuando abro la home, entonces la sección de ubicación no aparece (no se muestra un mapa vacío).

### HU-03 · Mi dirección web con mi marca

Como **admin** quiero que mi local tenga su propia dirección (`milocal.slotly.com.ar`) con mi nombre, logo y color para que mis clientes sientan que la web es mía.
Prioridad: Debe · Tamaño: M · Etapa: 1 · Estado: En curso

- **CA1.** Dado el local demo, cuando abro `demo.localhost:5173`, entonces veo su nombre, logo y color de acento, y el título de la pestaña es el nombre del local.
- **CA2.** Dado un subdominio que no corresponde a ningún local (`noexiste.localhost:5173`), cuando lo abro, entonces la API responde 404 `LOCAL_NO_ENCONTRADO` y veo una página "Este local no existe en Slotly", sin errores técnicos.
- **CA3.** Dado un pedido a la API con un host con mayúsculas o caracteres raros (`DEMO.localhost`, `de mo`, `../`), cuando llega, entonces se normaliza o se responde 404 `LOCAL_NO_ENCONTRADO`, nunca 500. (Se prueba con MockMvc enviando el header `Host`.)
- **CA4.** Dada cualquier página pública, cuando la abro en el navegador, entonces el documento tiene `lang="es-AR"` y el título y la descripción del local.
- **CA5.** Dado el dominio raíz sin subdominio (`localhost:5173`), cuando lo abro, entonces veo una página simple de Slotly y no la home de un local.
- **CA6.** Dado el link del local pegado en WhatsApp o Instagram, cuando se genera la vista previa, entonces muestra nombre, descripción e imagen del local. (Etapa 9: en producción, quien sirve `index.html` reemplaza los metadatos según el subdominio antes de mandarlo.)

Cubierta. CA1 a CA5 el 2026-11-11 (tests + CP-HU03-01 a 03); CA6 el 2026-11-25 con `FrontControllerTest` y CP-HU03-04 (vista previa real en WhatsApp de la demo publicada).

### HU-04 · Datos aislados entre locales

Como **admin** quiero que ningún otro local pueda ver ni tocar mis datos para confiarle a Slotly la agenda y los teléfonos de mis clientes.
Prioridad: Debe · Tamaño: M · Etapa: 1 (y se refuerza en cada etapa) · Estado: Hecha

- **CA1.** Dados dos locales A y B, cuando pido la home pública de A, entonces la respuesta no incluye ningún servicio, profesional ni horario de B.
- **CA2.** Dado un turno del local A, cuando intento guardarlo (aun con SQL directo) apuntando a un profesional, servicio o cliente del local B, entonces la base lo rechaza.
- **CA3.** Dado un ID de un recurso del local B, cuando lo pido a la API desde el subdominio de A, entonces recibo 404 (no 403, para no confirmar que existe).

Cobertura: CA1 cubierto el 2026-11-11 (test + CP-HU04-01); CA2 cubierto el 2026-11-11 con tests contra Postgres real para profesional, cliente y servicio de otro local; CA3 cubierto en la Etapa 2 (test `servicioDeOtroLocalDa404` + CP-HU06-04). Cada endpoint nuevo con IDs suma su test de "recurso de otro local → 404".

Los criterios de aislamiento del panel van en HU-16, HU-17 y HU-18.

---

## Etapa 2 · Profesionales y primeros pasos de la reserva

### HU-05 · Elegir servicios y ver el total

Como **cliente** quiero elegir uno o varios servicios y ver el total de tiempo y precio para saber cuánto voy a tardar y pagar antes de elegir el horario.
Prioridad: Debe · Tamaño: S · Etapa: 2 · Estado: Hecha

- **CA1.** Dado que elijo "Corte" (45 min, $8.000) y "Barba" (30 min, $5.000), cuando miro el resumen, entonces dice "1 h 15 min · $ 13.000".
- **CA2.** Dado que no elegí ningún servicio, cuando miro el botón "Siguiente", entonces está deshabilitado y el resumen no aparece.
- **CA3.** Dado que elegí servicios y avancé, cuando toco "Atrás", entonces mi selección sigue marcada.
- **CA4.** Dado que estoy en el paso 1, cuando miro la pantalla, entonces veo una barra de progreso que indica el paso 1 de 6.

### HU-06 · Elegir profesional o "cualquiera"

Como **cliente** quiero elegir con quién atenderme o dejar que me asignen a cualquiera disponible para atenderme con quien prefiero o conseguir turno antes.
Prioridad: Debe · Tamaño: S · Etapa: 2 · Estado: Hecha

- **CA1.** Dados los servicios que elegí, cuando llego al paso 2, entonces veo solo los profesionales activos que hacen **todos** esos servicios, más la opción "Cualquiera disponible".
- **CA2.** Dado que ningún profesional hace todos los servicios elegidos, cuando llego al paso 2, entonces veo "Ningún profesional hace esta combinación, probá sacando un servicio" y puedo volver atrás.
- **CA3.** Dado que un solo profesional hace todos los servicios elegidos, cuando avanzo desde el paso 1, entonces el paso 2 se salta, queda elegido ese profesional y "Atrás" desde el paso 3 me lleva al paso 1.
- **CA4.** Dado que pido a la API los profesionales de un servicio de otro local, cuando respondo, entonces devuelve 404.

---

## Etapa 3 · Disponibilidad

### HU-07 · Ver solo las horas en las que entra lo que elegí

Como **cliente** quiero ver solo las horas en las que entra completo lo que elegí para no reservar algo que después no se puede cumplir.
Prioridad: Debe · Tamaño: L · Etapa: 3 · Estado: Hecha

- **CA1.** Dado un servicio de 1 h y cierre a las 20:00, cuando veo las horas del día, entonces la última opción es 19:00 (no 19:15, 19:30 ni 19:45).
- **CA2.** Dado un servicio de 45 min y pausa de 13:00 a 16:00, cuando veo las horas, entonces 12:15 aparece y 12:30 no (no se ofrece nada que cruce la pausa).
- **CA3.** Dado un turno existente de 10:00 a 10:45, cuando pido un servicio de 30 min, entonces no aparecen 9:45 (si se trabaja), 10:00, 10:15 ni 10:30, y sí aparece 10:45.
- **CA4.** Dado un bloqueo de 11:00 a 12:00, cuando veo las horas, entonces no aparece ninguna opción que se cruce con el bloqueo.
- **CA5.** Dado un apartado vigente de otro cliente, cuando veo las horas, entonces ese rango no se ofrece; dado un apartado vencido, entonces sí se ofrece.
- **CA6.** Dada la anticipación mínima de 1 h y que son las 10:20, cuando veo las horas de hoy, entonces la primera opción es 11:30 (la primera del intervalo de 15 min que respeta 1 h).
- **CA7.** Dado el tope de 30 días, cuando pido el día 31, entonces no hay horas; el día 30 sí.
- **CA8.** Dado un tiempo de limpieza de 10 min, cuando hay un turno que termina 10:45, entonces la primera opción siguiente es 11:00 (10:55 redondeado al intervalo).
- **CA9.** Dado "Cualquiera disponible", cuando veo las horas, entonces aparece cada hora en la que al menos un profesional que hace todos los servicios está libre, y al reservar se asigna al que tenga menos turnos ese día (empate: el primero por orden).
- **CA10.** Dado un local en una zona con cambio de horario de verano, cuando pido el día del cambio, entonces las horas se calculan en hora local sin duplicar ni perder opciones.
- **CA11.** Dado un pedido con servicios de otro local o un profesional que no hace el servicio, cuando lo hago, entonces la API responde 400 o 404 con un mensaje claro.

Cubierta el 2026-11-12. La segunda mitad de CA9 (al reservar con "Cualquiera disponible" se asigna al que tenga menos turnos ese día) se cerró en la Etapa 4 con los tests "HU-07 CA9" de `ApartadoControllerTest`. El resto: CA1 a CA7, CA9 (ver las horas) y CA11 con tests y casos manuales (CP-HU07-01 a 07); CA8 y CA10 solo con tests automáticos (la demo no tiene limpieza y Argentina no tiene horario de verano).

### HU-08 · Días sin lugar en gris

Como **cliente** quiero ver en gris los días sin lugar para no tocar día por día buscando un hueco.
Prioridad: Debe · Tamaño: M · Etapa: 3 · Estado: Hecha

- **CA1.** Dada una semana del calendario, cuando la veo, entonces los días cerrados, bloqueados, completos o fuera del tope aparecen en gris y no se pueden tocar.
- **CA2.** Dado un día con al menos una hora libre para lo que elegí, cuando veo la semana, entonces el día aparece habilitado.
- **CA3.** Dado que estoy en la semana actual, cuando miro el calendario, entonces no puedo ir a semanas anteriores; y no puedo avanzar más allá de la semana que contiene el último día permitido.
- **CA4.** Dado que entro al paso 3, cuando se carga el calendario, entonces queda elegido el primer día con lugar.

### HU-09 · La lista de horas se actualiza sola

Como **cliente** quiero que la lista de horas se actualice sola para no elegir una hora que alguien ya tomó.
Prioridad: Debería · Tamaño: S · Etapa: 3 · Estado: Hecha

- **CA1.** Dado que estoy mirando las horas de un día, cuando otra persona reserva una de ellas, entonces desaparece de mi lista en el próximo refresco (cada 15 s) sin recargar la página.
- **CA2.** Dado que cambié de pestaña y vuelvo, cuando la pestaña recupera el foco, entonces la lista se refresca en ese momento.
- **CA3.** Dado que un refresco falla, cuando pasa, entonces sigo viendo la última lista con un aviso discreto, y el siguiente refresco lo vuelve a intentar.
- **CA4.** Dado que la hora que tenía elegida desaparece en un refresco, cuando pasa, entonces se deselecciona y veo "Esa hora se acaba de ocupar".

---

## Etapa 4 · Reservar un turno

### HU-10 · Reservar sin crear cuenta

Como **cliente** quiero reservar dejando solo mi nombre y teléfono para no tener que crear una cuenta para cortarme el pelo.
Prioridad: Debe · Tamaño: M · Etapa: 4 · Estado: Hecha

- **CA1.** Dado que elegí servicios, profesional, día y hora, cuando completo nombre, teléfono, forma de pago y acepto el consentimiento, y toco "Confirmar", entonces veo la pantalla de confirmación con el día en palabras ("jueves 9 de octubre, 10:30"), profesional, servicios, total y forma de pago.
- **CA2.** Dado que no acepto el consentimiento (con link a la política de privacidad), cuando toco "Confirmar", entonces no se envía y se marca el campo.
- **CA3.** Dado un teléfono con formato argentino válido escrito de distintas formas (`11 2345-6789`, `+54 9 11 2345 6789`), cuando reservo, entonces se guarda normalizado y las dos formas identifican al mismo cliente del local.
- **CA4.** Dado un teléfono inválido, un nombre vacío o de más de 80 caracteres, o un mail mal escrito, cuando toco "Confirmar", entonces veo el error junto al campo y la API rechaza el pedido con 400 si se saltea el front.
- **CA5.** Dado que elijo "Transferencia", cuando veo el resumen y la confirmación, entonces aparecen alias, CBU y titular del local con botón de copiar.
- **CA6.** Dado que toco "Confirmar" dos veces seguidas, cuando se procesa, entonces se crea un solo turno.
- **CA7.** Dado que recargo la pantalla de confirmación, cuando vuelve a cargar, entonces veo el mismo turno y no se crea otro.
- **CA8.** Dado que el turno se guardó, cuando miro la base, entonces la duración y el precio de cada servicio quedaron copiados en el turno.
- **CA9.** Dado que reservé, cuando vuelvo a la web del local en el mismo navegador, entonces mis datos (nombre y teléfono) aparecen precargados y tengo un acceso a "Mi turno".
- **CA10.** Dado que elegí "Transferencia" y el local tiene WhatsApp y alias o CBU, cuando veo mi turno confirmado, entonces puedo tocar "Enviar comprobante por WhatsApp" y se abre el chat con el local con los datos del turno ya escritos.

### HU-11 · Apartado mientras completo mis datos

Como **cliente** quiero que el horario quede apartado mientras completo mis datos para que nadie me lo saque mientras escribo.
Prioridad: Debe · Tamaño: M · Etapa: 4 · Estado: Hecha

- **CA1.** Dado que elegí una hora y paso al formulario de datos, cuando se crea el apartado, entonces esa hora deja de ofrecerse a otros clientes.
- **CA2.** Dado un apartado de 5 minutos, cuando pasan 5 minutos sin confirmar, entonces la hora vuelve a ofrecerse y, si intento confirmar, veo "Se venció el tiempo para confirmar" y vuelvo al paso de horas.
- **CA3.** Dado que vuelvo atrás y elijo otra hora, cuando se crea el nuevo apartado, entonces el anterior se libera.
- **CA4.** Dado que estoy en el formulario, cuando miro la pantalla, entonces veo cuánto tiempo me queda para confirmar.
- **CA5.** Dado que alguien intenta apartar una hora ya apartada por otro, cuando lo hace, entonces recibe el mismo error que un horario ocupado (HU-12).

### HU-12 · Elegir otra hora si la mía se ocupó

Como **cliente** quiero que me avisen si el horario se ocupó y me dejen elegir otro para no perder todo lo que completé.
Prioridad: Debe · Tamaño: S · Etapa: 4 · Estado: Hecha

- **CA1.** Dado que la hora se ocupó entre que la elegí y confirmé, cuando toco "Confirmar", entonces veo "Ese horario se acaba de ocupar, elegí otro" y vuelvo al paso de horas con la lista actualizada.
- **CA2.** Dado ese caso, cuando vuelvo al paso de horas, entonces mis servicios, profesional y datos personales se conservan.
- **CA3.** Dado ese caso, cuando miro la respuesta de la API, entonces es un 409 con un código de error propio (`HORARIO_OCUPADO`), no un 500 ni el error de la base.

Nota: con el apartado (HU-11) la hora ya no se puede perder entre el formulario y "Confirmar"; el momento en que puede estar ocupada es al tocar "Siguiente" en el paso de horas, y ahí aparece el aviso de CA1.

### HU-13 · Nunca dos turnos superpuestos

Como **admin** quiero que nunca haya dos turnos superpuestos del mismo profesional para no tener dos clientes esperando a la misma hora.
Prioridad: Debe · Tamaño: M · Etapa: 4 (el constraint se crea en la 1) · Estado: Hecha

- **CA1.** Dado un turno de 10:00 a 10:45, cuando se intenta guardar otro del mismo profesional de 10:30 a 11:00 (por API o SQL directo), entonces la base lo rechaza.
- **CA2.** Dado un turno de 10:00 a 10:45, cuando se guarda otro de 10:45 a 11:30, entonces se acepta (turnos consecutivos no se pisan).
- **CA3.** Dado un turno cancelado de 10:00 a 10:45, cuando se guarda otro en ese rango, entonces se acepta.
- **CA4.** Dadas 10 reservas simultáneas al mismo horario y profesional, cuando se procesan a la vez, entonces entra exactamente una y las demás reciben `HORARIO_OCUPADO`.
- **CA5.** Dado un turno de otro profesional en el mismo horario, cuando se guarda, entonces se acepta.
- **CA6.** Dados un bloqueo o un turno manual, cuando se cruzan con un turno, entonces la misma regla los rechaza.

### HU-14 · Máximo 2 turnos futuros por teléfono

Como **admin** quiero que un mismo teléfono no pueda tener más de 2 turnos futuros para evitar que alguien me llene la agenda con reservas falsas.
Prioridad: Debe · Tamaño: S · Etapa: 4 · Estado: Hecha

- **CA1.** Dado un teléfono con 2 turnos futuros confirmados en el local, cuando intenta reservar un tercero, entonces ve "Ya tenés 2 turnos reservados" con acceso a "Mi turno" y no se crea.
- **CA2.** Dado un teléfono con 2 turnos, uno ya pasado, cuando reserva, entonces se acepta (solo cuentan los futuros).
- **CA3.** Dado un teléfono con 2 turnos futuros, uno cancelado, cuando reserva, entonces se acepta.
- **CA4.** Dado un teléfono con 2 turnos futuros en el local A, cuando reserva en el local B, entonces se acepta (el límite es por local).
- **CA5.** Dado un teléfono con 1 turno futuro que manda 2 reservas simultáneas, cuando se procesan a la vez, entonces entra solo una.

### HU-15 · Frenar reservas automáticas

Como **admin** quiero que nadie pueda disparar reservas en masa para que un bot no me deje la agenda llena de turnos falsos.
Prioridad: Debe · Tamaño: S · Etapa: 4 · Estado: Hecha

- **CA1.** Dada una misma IP que hace más de 10 pedidos de reserva o apartado por minuto, cuando hace el siguiente, entonces recibe 429 con "Demasiados intentos, esperá un minuto" y no se crea nada.
- **CA2.** Dado el límite superado, cuando pasa el minuto, entonces puede volver a intentar.
- **CA3.** Dado un pedido con campos que no existen en el contrato o tipos incorrectos, cuando llega a la API, entonces se rechaza con 400 (no se ignora en silencio un `estado` o `precio` enviado por el cliente).

---

## Etapa 5 · Acceso al panel y agenda

### HU-16 · Iniciar y cerrar sesión en el panel

Como **profesional o admin** quiero entrar al panel con mi usuario y contraseña para gestionar mi agenda sin que nadie más pueda verla.
Prioridad: Debe · Tamaño: M · Etapa: 5 · Estado: Hecha

- **CA1.** Dado un usuario válido del local demo, cuando inicio sesión en `demo.localhost:5173/ingresar`, entonces entro a la agenda y la sesión queda en una cookie httpOnly.
- **CA2.** Dado un mail inexistente o una contraseña incorrecta, cuando intento entrar, entonces veo el mismo mensaje "Mail o contraseña incorrectos" y la respuesta tarda lo mismo en los dos casos.
- **CA3.** Dados 5 intentos fallidos seguidos para el mismo mail desde la misma conexión, cuando intento de nuevo desde ahí, entonces recibo 429 durante 15 minutos. Desde otra conexión se puede entrar.
- **CA4.** Dado un usuario del local A, cuando intenta iniciar sesión en el subdominio del local B, entonces falla con el mismo mensaje genérico.
- **CA5.** Dada una sesión del local A, cuando la uso contra la API del local B, entonces recibo 401.
- **CA6.** Dado que entro a cualquier página del panel sin sesión o con la sesión vencida (más de 7 días sin uso), cuando la abro, entonces me lleva al login y después del login vuelvo a la página que quería.
- **CA7.** Dado que cierro sesión en una pestaña, cuando hago algo en otra, entonces me lleva al login (la sesión se invalida en el servidor).
- **CA8.** Dada una contraseña guardada, cuando miro la base, entonces está hasheada con argon2id.

Cubierta el 2026-11-12 con tests y casos manuales (CP-HU16-01 a 07). CA5 (una sesión del local A usada contra el local B) y la parte "tarda lo mismo" de CA2 quedan solo con tests automáticos (`IngresoTest` e `IngresoServiceTest`): el navegador no manda la cookie de un subdominio a otro y medir milisegundos a mano no sirve.

### HU-17 · Ver mi agenda

Como **profesional** quiero ver mis turnos del día y de la semana para organizarme.
Prioridad: Debe · Tamaño: M · Etapa: 5 · Estado: Hecha

- **CA1.** Dado que inicié sesión como profesional, cuando abro la agenda, entonces veo mis turnos de hoy en hora del local con cliente, servicios y estado, ordenados por hora.
- **CA2.** Dado que cambio a vista semana, cuando la veo, entonces aparecen mis turnos de los 7 días y puedo pasar a la semana anterior y la siguiente.
- **CA3.** Dado que soy profesional, cuando pido la agenda de otro profesional (por URL o API), entonces recibo 403.
- **CA4.** Dado un día sin turnos, cuando lo veo, entonces aparece "Sin turnos" y no un error.
- **CA5.** Dados bloqueos y pausas, cuando veo la agenda, entonces aparecen marcados distinto de los turnos.

### HU-18 · Ver la agenda de todos

Como **admin** quiero ver la agenda de todos los profesionales para saber cómo viene el día del local.
Prioridad: Debe · Tamaño: S · Etapa: 5 · Estado: Hecha

- **CA1.** Dado que inicié sesión como admin, cuando abro la agenda, entonces puedo ver todos los profesionales juntos o filtrar por uno.
- **CA2.** Dado un profesional de otro local, cuando el admin pide su agenda, entonces recibe 404.
- **CA3.** Dado un profesional, cuando intenta usar los endpoints de admin, entonces recibe 403.

Cubierta el 2026-11-12 con tests y casos manuales (CP-HU18-01 a 03). CA2 se probó a mano con un id que no existe en el local; el caso de un profesional de otro local lo cubre `AgendaTest` (misma respuesta: 404).

---

## Etapa 6 · Cliente: Mi turno

### HU-19 · Ver mi turno desde el link

Como **cliente** quiero abrir mi turno desde el link personal para consultarlo sin llamar al local.
Prioridad: Debe · Tamaño: M · Etapa: 6 · Estado: Hecha

- **CA1.** Dado un link válido, cuando lo abro, entonces veo día, hora, profesional, servicios, total, dirección y las acciones permitidas.
- **CA2.** Dado un link con un token inexistente o adulterado, cuando lo abro, entonces veo "Este link no es válido" con acceso a entrar con mi teléfono, y la API responde 404.
- **CA3.** Dado un link de un turno que ya pasó hace más de 30 días, cuando lo abro, entonces veo "Este link venció".
- **CA4.** Dado un token, cuando miro la base, entonces solo está guardado su hash.
- **CA5.** Dado un link del local A, cuando lo abro en el subdominio del local B, entonces se comporta como un link inválido.

Cubierta el 2026-11-13 con tests y casos manuales (CP-HU19-01 a 05).

### HU-20 · Cancelar mi turno

Como **cliente** quiero cancelar mi turno desde el link para liberar el horario si no puedo ir.
Prioridad: Debe · Tamaño: S · Etapa: 6 · Estado: Hecha

- **CA1.** Dado un turno a más de 3 horas (regla del local), cuando toco "Cancelar" y confirmo, entonces queda cancelado y el horario vuelve a ofrecerse.
- **CA2.** Dado un turno a menos de 3 horas, cuando lo abro, entonces no veo "Cancelar" sino "Para cancelar, escribile al local" con su WhatsApp, y la API responde 409 si se intenta igual.
- **CA3.** Dado un turno ya cancelado, cuando intento cancelarlo otra vez, entonces veo que ya está cancelado y no cambia nada.

Cubierta el 2026-11-13 con tests y casos manuales (CP-HU20-01 a 03). El 409 de la API al cancelar fuera de plazo (CA2) queda solo en `MiTurnoTest`; a mano se ve que el botón no aparece.

### HU-21 · Reprogramar mi turno

Como **cliente** quiero cambiar mi turno a otro día u hora para no perderlo si me surge algo.
Prioridad: Debe · Tamaño: M · Etapa: 6 · Estado: Hecha

- **CA1.** Dado un turno reprogramable, cuando toco "Reprogramar", entonces paso al calendario con los mismos servicios y profesional, y el horario actual no cuenta como ocupado para mí.
- **CA2.** Dado que elijo un horario libre y confirmo, cuando se guarda, entonces el turno nuevo queda confirmado y el viejo cancelado en la misma transacción.
- **CA3.** Dado que el horario nuevo se ocupó, cuando confirmo, entonces veo `HORARIO_OCUPADO` y mi turno viejo sigue intacto.
- **CA4.** Dado un turno a menos de 3 horas, cuando lo abro, entonces no puedo reprogramar (mismo criterio que HU-20 CA2).
- **CA5.** Dado que reprogramo, cuando miro el turno nuevo, entonces los precios copiados son los del turno original (no cambia lo que el cliente vio).

Cubierta el 2026-11-13 con tests y casos manuales (CP-HU21-01 a 03). CA3 (el horario nuevo se ocupó mientras elegía) queda solo con tests automáticos (`MiTurnoTest` y `Reprogramar.test`): al volver a la pestaña la lista se actualiza y la hora ya no se puede elegir a mano.

### HU-22 · Volver a entrar con mi teléfono y un código

Como **cliente** quiero entrar con mi teléfono y un código para ver mis turnos desde otro dispositivo sin crear una contraseña.
Prioridad: Debería · Tamaño: M · Etapa: 6 · Estado: Hecha

- **CA1.** Dado un teléfono con turnos en el local, cuando lo ingreso, entonces se genera un código de 6 dígitos que vence en 10 minutos y se envía por el canal de notificaciones (simulado en desarrollo).
- **CA2.** Dado un teléfono sin turnos en el local, cuando lo ingreso, entonces veo exactamente la misma respuesta que en CA1 (no se revela si el teléfono existe).
- **CA3.** Dado el código correcto dentro de los 10 minutos, cuando lo ingreso, entonces veo mis turnos.
- **CA4.** Dados 5 intentos fallidos, cuando ingreso otro código, entonces se invalida y tengo que pedir uno nuevo.
- **CA5.** Dado un código ya usado o vencido, cuando lo ingreso, entonces se rechaza.
- **CA6.** Dados más de 3 pedidos de código por teléfono en una hora, cuando pido otro, entonces recibo 429.
- **CA7.** Dado un código, cuando miro la base, entonces solo está guardado su hash.

Cubierta el 2026-11-13 con tests y casos manuales (CP-HU22-01 a 06). El código vencido a los 10 minutos (CA5) queda solo en `CodigoTest`; a mano se probó el código ya usado. En la v1 el código sale por un envío simulado (se escribe en la terminal de la API); el envío real llega en la Etapa 8.

### HU-23 · Historial y reservar lo mismo de nuevo

Como **cliente** quiero ver mis turnos anteriores y repetir uno para reservar mi corte de siempre en dos toques.
Prioridad: Podría · Tamaño: S · Etapa: 6 · Estado: Hecha

- **CA1.** Dado que entré a "Mi turno", cuando miro el historial, entonces veo mis turnos pasados y cancelados del local, del más nuevo al más viejo.
- **CA2.** Dado un turno pasado, cuando toco "Reservar lo mismo", entonces el flujo de reserva arranca en el paso 3 con los mismos servicios y profesional (si siguen activos).
- **CA3.** Dado que un servicio de ese turno ya no está activo, cuando toco "Reservar lo mismo", entonces arranco en el paso 1 con los servicios activos preseleccionados y un aviso.

Cubierta el 2026-11-13 con tests y casos manuales (CP-HU23-01 a 03).

---

## Etapa 7 · Gestión del local en el panel

### HU-24 · Administrar servicios

Como **admin** quiero crear, editar, ordenar y ocultar servicios para mantener mi oferta al día.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dado el formulario de servicio, cuando guardo nombre, descripción, precio, duración (múltiplo de 5, entre 5 y 480 min) y limpieza, entonces aparece en la lista y en la home pública.
- **CA2.** Dado un servicio con turnos reservados, cuando cambio su precio o duración, entonces los turnos ya reservados mantienen los valores copiados.
- **CA3.** Dado un servicio, cuando lo oculto, entonces deja de ofrecerse en la web pública y los turnos ya reservados siguen igual.
- **CA4.** Dados datos inválidos (precio negativo, duración 0), cuando guardo, entonces veo el error junto al campo y la API responde 400.
- **CA5.** Dado que soy profesional, cuando intento administrar servicios, entonces recibo 403.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU24-01 a 05). El 403 de la API para un profesional (CA5) se probó a mano con C13; el resto de los 403 y el servicio de otro local quedan en `ServiciosAdminTest`.

### HU-25 · Administrar profesionales y sus usuarios

Como **admin** quiero dar de alta profesionales, elegir qué servicios hace cada uno y darles su usuario para que cada uno vea su agenda.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dado el alta de un profesional con nombre, foto opcional y servicios, cuando guardo, entonces aparece en el paso 2 de la reserva para esos servicios.
- **CA2.** Dado un profesional, cuando le creo un usuario con mail y contraseña inicial, entonces puede iniciar sesión y solo ve su agenda.
- **CA3.** Dado un profesional con turnos futuros, cuando intento darlo de baja, entonces veo cuántos turnos tiene y la baja no se hace hasta que confirme; al confirmar deja de recibir reservas y sus turnos futuros quedan listados para reprogramar.
- **CA4.** Dado un mail ya usado en el local, cuando creo otro usuario con ese mail, entonces se rechaza.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU25-01 a 05). La imagen de más de 500 KB, el 403 para un profesional y el cierre de las sesiones abiertas del profesional dado de baja quedan solo en `ProfesionalesAdminTest`; a mano se probó que no puede volver a entrar. CA3: al confirmar la baja, sus turnos futuros siguen en la agenda para reprogramarlos desde ahí con "Mover" (no hay una lista aparte).

### HU-26 · Horario semanal con pausas

Como **admin** quiero cargar el horario semanal de cada profesional con pausas para que solo se ofrezcan las horas en las que trabaja.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dadas dos franjas el mismo día (10 a 13 y 16 a 20), cuando guardo, entonces la disponibilidad ofrece horas solo dentro de esas franjas.
- **CA2.** Dadas dos franjas que se pisan el mismo día o una franja con fin antes del inicio, cuando guardo, entonces se rechaza con un mensaje claro.
- **CA3.** Dado un cambio de horario que deja afuera turnos ya reservados, cuando guardo, entonces veo cuántos turnos quedan fuera del horario nuevo (no se cancelan solos).

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU26-01 a 03). La franja que termina antes de empezar (CA2) y el 403 para un profesional quedan solo en `HorarioAdminTest`.

### HU-27 · Bloqueos, feriados y vacaciones

Como **admin o profesional** quiero bloquear días u horas para que no se reserve cuando no voy a estar.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dado un bloqueo de un rango (horas o días enteros) para un profesional o para todo el local, cuando lo guardo, entonces esas horas dejan de ofrecerse.
- **CA2.** Dado un rango con turnos reservados, cuando intento bloquearlo, entonces veo "Hay N turnos en ese rango" con la lista, y el bloqueo no se guarda hasta que esos turnos se reprogramen o cancelen (lo garantiza el mismo constraint de HU-13).
- **CA3.** Dado que soy profesional, cuando creo un bloqueo, entonces solo puedo hacerlo sobre mi agenda.
- **CA4.** Dado un bloqueo, cuando lo borro, entonces esas horas vuelven a ofrecerse.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU27-01 a 05).

### HU-28 · Turno manual

Como **admin o profesional** quiero cargar en dos toques un turno para quien llama o entra sin reserva para que ese horario deje de aparecer libre.
Prioridad: Debe · Tamaño: S · Etapa: 7 · Estado: Hecha

- **CA1.** Dado un hueco de la agenda, cuando lo toco y completo servicios y nombre (teléfono opcional), entonces se crea el turno y deja de ofrecerse en la web pública.
- **CA2.** Dado un hueco que se superpone con otro turno o bloqueo, cuando guardo, entonces veo `HORARIO_OCUPADO`.
- **CA3.** Dado un turno manual, cuando lo cargo, entonces no cuenta para el límite de 2 turnos futuros del cliente y se permite fuera de la anticipación mínima.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU28-01 a 03). El máximo de 2 turnos futuros (CA3) queda en `TurnosPanelTest`; a mano se probó la anticipación. A propósito, el turno manual tampoco aplica el horario del profesional: quien lo carga decide.

### HU-29 · Mover o cancelar un turno desde la agenda

Como **admin o profesional** quiero mover o cancelar un turno desde la agenda para acomodar cambios que me piden por teléfono.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dado un turno, cuando lo muevo a un hueco libre, entonces queda en el horario nuevo y el viejo se libera en la misma transacción.
- **CA2.** Dado un hueco ocupado, cuando intento moverlo ahí, entonces veo `HORARIO_OCUPADO` y el turno no cambia.
- **CA3.** Dado un turno, cuando lo cancelo desde el panel, entonces queda cancelado aunque falten menos de 3 horas (la regla de anticipación es para el cliente).

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU29-01 a 03).

### HU-30 · Marcar "vino" o "no vino"

Como **admin o profesional** quiero marcar si el cliente vino para llevar la cuenta de quién falta.
Prioridad: Debe · Tamaño: S · Etapa: 7 · Estado: Hecha

- **CA1.** Dado un turno que ya empezó, cuando lo marco "vino" o "no vino", entonces cambia su estado y se actualiza el contador del cliente.
- **CA2.** Dado un turno que todavía no empezó, cuando intento marcarlo, entonces no se permite.
- **CA3.** Dado un turno marcado por error, cuando lo cambio el día del turno o el día en que lo marqué, entonces se corrige el estado y el contador.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU30-01 a 03).

### HU-31 · Ver mis clientes

Como **admin** quiero ver mis clientes con visitas, faltas y última visita para saber quién es fiel y quién falta seguido.
Prioridad: Debe · Tamaño: S · Etapa: 7 · Estado: Hecha

- **CA1.** Dada la lista de clientes, cuando la abro, entonces veo nombre, teléfono, visitas, faltas y última visita, y puedo buscar por nombre o teléfono.
- **CA2.** Dado un cliente, cuando lo abro, entonces veo su historial de turnos en el local.
- **CA3.** Dado que soy profesional, cuando intento ver la lista de clientes, entonces recibo 403.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU31-01 a 03). A mano, CA3 se ve como "No tenés permiso para ver esto"; el 403 de la API y el cliente de otro local quedan en `ClientesYAsistenciaTest`.

### HU-32 · Configurar datos y reglas del local

Como **admin** quiero configurar los datos, la imagen y las reglas de turnos de mi local para que la web y las reservas funcionen como yo trabajo.
Prioridad: Debe · Tamaño: M · Etapa: 7 · Estado: Hecha

- **CA1.** Dado el formulario de configuración, cuando cambio nombre, logo, color, dirección, redes, WhatsApp de contacto, alias/CBU/titular y link de reseña de Google, entonces se reflejan en la web pública.
- **CA2.** Dadas las reglas (intervalo 5 a 60 min, limpieza 0 a 30 min, anticipación mínima, tope de días, horas para cancelar, turnos futuros por teléfono), cuando las cambio, entonces la disponibilidad y las reservas nuevas las respetan.
- **CA3.** Dados valores fuera de rango, cuando guardo, entonces se rechazan con un mensaje claro.
- **CA4.** Dado un color de acento, cuando lo elijo, entonces se avisa si no tiene contraste suficiente con el texto.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU32-01 a 04). CA1: a mano se probaron nombre, logo e Instagram (en la sección Contacto de la home); color, dirección, WhatsApp y redes normalizados quedan en `LocalAdminTest`, y alias/CBU/titular se ven en los datos de transferencia de la reserva. El link de reseña de Google se guarda, pero se usa recién en la Etapa 8 (HU-38). El 403 para un profesional queda en `LocalAdminTest`.

### HU-33 · Resumen de la semana

Como **admin** quiero ver los turnos de hoy y de la semana, los ingresos estimados y las faltas para tener una idea rápida de cómo viene el local.
Prioridad: Podría · Tamaño: S · Etapa: 7 · Estado: Hecha

- **CA1.** Dados los turnos de la semana, cuando abro el resumen, entonces veo cantidad de turnos de hoy y de la semana, suma de precios copiados sin contar cancelados ni faltas, y cantidad de "no vino".

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU33-01). El 403 para un profesional queda en `ResumenAdminTest`.

### HU-34 · Borrar los datos de un cliente

Como **admin** quiero borrar los datos personales de un cliente que lo pide para cumplir con la ley de datos personales.
Prioridad: Podría · Tamaño: S · Etapa: 7 · Estado: Hecha

- **CA1.** Dado un cliente sin turnos futuros, cuando confirmo "Borrar datos", entonces su nombre, teléfono y mail se anonimizan y los turnos pasados quedan sin datos personales (para no romper el historial del local).
- **CA2.** Dado un cliente con turnos futuros, cuando intento borrarlo, entonces se pide cancelarlos antes.

Cubierta el 2026-11-16 con tests y casos manuales (CP-HU34-01 y 02). El cliente de otro local queda en `ClientesYAsistenciaTest`.

---

## Etapa 8 · Trabajos en segundo plano y notificaciones

En la v1 los mensajes salen por un **adaptador simulado** (se guardan y se ven en el panel y en los logs). El adaptador de WhatsApp queda preparado pero apagado hasta que Gaston lo pida.

### HU-35 · Confirmación con el link de mi turno

Como **cliente** quiero recibir la confirmación con el link de mi turno para tenerlo a mano y poder cancelarlo o cambiarlo.
Prioridad: Debe · Tamaño: S · Etapa: 8 · Estado: Hecha

- **CA1.** Dado un turno reservado, cuando se confirma, entonces se encola un mensaje al cliente con el nombre del local, el día en palabras, la hora del local y el link personal.
- **CA2.** Dado que el trabajo de envío se ejecuta dos veces, cuando termina, entonces hay un solo mensaje enviado.
- **CA3.** Dado que el envío falla, cuando pasa, entonces se reintenta hasta 3 veces y después queda marcado como no entregado (ver HU-39).

Cubierta el 2026-11-18 con tests y casos manuales (CP-HU35-01 y 02). CA2 (el trabajo corre dos veces) y CA3 (reintentos a 1, 5 y 15 minutos y después fallido) quedan en `TrabajoDeMensajesTest`, igual que el envío que otra instancia tiene tomado (SKIP LOCKED).

### HU-36 · Recordatorio 24 h antes

Como **cliente** quiero recibir un recordatorio el día anterior para no olvidarme del turno.
Prioridad: Debe · Tamaño: M · Etapa: 8 · Estado: Hecha

- **CA1.** Dado un turno confirmado, cuando faltan 24 h, entonces se envía un recordatorio con día, hora y link.
- **CA2.** Dado un turno reservado con menos de 24 h de anticipación, cuando se confirma, entonces no se manda recordatorio.
- **CA3.** Dado un turno cancelado o reprogramado antes del recordatorio, cuando llega la hora, entonces no se manda (y el turno nuevo tiene su propio recordatorio).
- **CA4.** Dado que el trabajo corre dos veces, cuando termina, entonces hay un solo recordatorio.

Cubierta el 2026-11-18 con tests y casos manuales (CP-HU36-01 a 03). En CA3, el turno cancelado (el recordatorio se descarta al llegar su hora) y el movido desde el panel quedan en `TrabajoDeMensajesTest` y `MensajesDelTurnoTest`; CA4 (corre dos veces) queda en tests.

### HU-37 · Aviso al profesional

Como **profesional** quiero enterarme de cada reserva, cancelación o cambio en mi agenda para no encontrarme sorpresas.
Prioridad: Debe · Tamaño: M · Etapa: 8 · Estado: Hecha

- **CA1.** Dado un turno reservado, cancelado o reprogramado por un cliente, cuando pasa, entonces el profesional ve una notificación en el panel (contador y lista) con el detalle.
- **CA2.** Dado que abro las notificaciones, cuando las leo, entonces el contador baja a cero.
- **CA3.** Dado un cambio hecho por el mismo profesional desde el panel, cuando pasa, entonces no se le notifica a sí mismo.
- **CA4.** Dado un profesional, cuando pide las notificaciones, entonces solo ve las suyas.

Cubierta el 2026-11-18 con tests y casos manuales (CP-HU37-01 a 04). Cada aviso guarda el horario del turno en ese momento (V13), así un cambio posterior no altera los avisos anteriores; lo cubre `AvisosAlProfesionalTest`, junto con la reprogramación del cliente y el 401 sin sesión.

Decisión 2026-10-05: en la v1 el profesional se entera solo por el panel; el WhatsApp al profesional queda para después (PD-18).

### HU-38 · Pedido de reseña sin cansar al cliente

Como **admin** quiero que a mis clientes les llegue un pedido de reseña de Google después del servicio para sumar reseñas sin molestar.
Prioridad: Debe · Tamaño: M · Etapa: 8 · Estado: Hecha

- **CA1.** Dado un turno marcado "vino" (o terminado sin marcar), cuando pasan 2 horas desde el fin, entonces se envía el pedido con el link de reseña del local.
- **CA2.** Dado un cliente que recibió un pedido hace menos de 90 días, cuando termina otro turno, entonces no se le manda.
- **CA3.** Dado un turno cancelado o "no vino", cuando pasan las 2 horas, entonces no se manda.
- **CA4.** Dado un local sin link de reseña configurado, cuando termina un turno, entonces no se manda.
- **CA5.** Dado que el trabajo corre dos veces, cuando termina, entonces hay un solo pedido.

Cubierta el 2026-11-18 con tests y casos manuales (CP-HU38-01 y 02). CA3 (cancelado o "no vino"), CA4 (local sin link) y CA5 (corre dos veces) quedan en `PedidosDeResenaTest`, que también cubre el cliente sin teléfono y los turnos de hace más de 3 días (estos no reciben pedido).

### HU-39 · Estado de entrega del mensaje

Como **admin** quiero ver si el mensaje al cliente se entregó para llamarlo si no le llegó.
Prioridad: Debería · Tamaño: S · Etapa: 8 · Estado: Hecha

- **CA1.** Dado un turno, cuando lo abro en la agenda, entonces veo el estado de cada mensaje (pendiente, enviado, falló).
- **CA2.** Dado un mensaje fallido, cuando miro la agenda del día, entonces el turno aparece marcado.

Cubierta el 2026-11-18 con tests y casos manuales (CP-HU39-01 y 02).

---

## Etapa 10 · Lookbook (v1.1)

Primera funcionalidad después de la v1 (pedido del 2026-12-19); hace realidad PD-10. La revista usa page-flip 2.0.7 (MIT) en modo HTML: portada y contraportada rígidas, hojas interiores flexibles. El admin no puede cambiar la rigidez (D12). Las fotos van en Postgres (D13).

### HU-40 · Hojear los trabajos del local en una revista

Como **cliente** quiero hojear los trabajos del local como una revista para inspirarme antes de reservar.
Prioridad: Debería · Tamaño: L · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado un local con la revista activa y al menos un trabajo publicado, cuando entro a la home, entonces veo la sección "Nuestros trabajos" entre el encabezado y los servicios, con la revista cerrada mostrando la portada.
- **CA2.** Dada la revista cerrada, cuando la abro (botón, flecha, clic, arrastre, deslizar el dedo o teclado), entonces la portada gira rígida y las hojas interiores se doblan como papel.
- **CA3.** Dado que estoy en la última hoja, cuando avanzo, entonces la revista se cierra mostrando la contraportada, que también gira rígida.
- **CA4.** Dados 1, 2, 3 o más trabajos (pares o impares), cuando hojeo, entonces ningún trabajo gira rígido y la contraportada queda en su lugar (se agregan guardas y una página de relleno cuando hace falta).
- **CA5.** Dada la revista abierta, cuando miro los controles, entonces veo la página actual y el total, y puedo volver a la portada.
- **CA6.** Dado un celular, cuando miro la revista, entonces veo una página por vez, y si deslizo el dedo en vertical sobre ella la página sigue bajando hacia los servicios. Dado un escritorio, veo dos páginas con el pliegue central.
- **CA7.** Dado que abro la pantalla completa, cuando la cierro (botón o Escape), entonces sigo en la misma página.
- **CA8.** Dado que la revista está apagada o no hay trabajos publicados, cuando entro a la home, entonces la sección no aparece.

### HU-41 · Ver cada trabajo con sus fotos y su servicio

Como **cliente** quiero ver cada trabajo con sus fotos, y el precio y la duración del servicio, para saber qué voy a pedir.
Prioridad: Debería · Tamaño: M · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado un trabajo, cuando llego a su página, entonces veo su foto principal, el nombre en mayúsculas y, si los tiene, categoría, descripción, fotos extra, profesional y servicio con precio y duración.
- **CA2.** Dado que el admin cambia el precio o la duración del servicio, cuando vuelvo a abrir la revista, entonces veo los valores nuevos.
- **CA3.** Dado un trabajo con foto de antes y de después, cuando llego a su página, entonces veo la composición de antes y después; si no, la composición sale de la cantidad de fotos, salvo que el admin elija otra.
- **CA4.** Dada una foto que no carga, cuando llego a su página, entonces veo un reemplazo con el nombre del trabajo, no un ícono roto.
- **CA5.** Dado un trabajo oculto o de otro local, cuando hojeo la revista, entonces no aparece nunca.

### HU-42 · Reservar el corte que me gustó

Como **cliente** quiero tocar "Quiero este corte" para reservar ese estilo sin buscar el servicio.
Prioridad: Debería · Tamaño: M · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado un trabajo con un servicio activo, cuando toco "Quiero este corte", entonces entro a la reserva de siempre con ese servicio elegido y una referencia del estilo (nombre y foto); el botón no pasa la página.
- **CA2.** Dado un trabajo sin servicio, cuando toco el botón, entonces entro al paso 1 sin nada elegido, con la referencia.
- **CA3.** Dado que el servicio del trabajo ya no está, cuando toco el botón, entonces entro al paso 1 con el aviso "El servicio de este trabajo ya no está disponible. Elegí otro."
- **CA4.** Dado que confirmo, cuando abro Mi turno, entonces veo el estilo con la aclaración "La foto es una referencia del resultado buscado".
- **CA5.** Dado un turno con estilo, cuando lo reprogramo, entonces el turno nuevo conserva el estilo.
- **CA6.** Dado que el trabajo dejó de estar publicado mientras reservaba, cuando confirmo, entonces el turno se confirma igual, sin estilo.

### HU-43 · Ver el estilo elegido en la agenda

Como **profesional** quiero ver el estilo que eligió el cliente para preparar el corte.
Prioridad: Debería · Tamaño: S · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado un turno con estilo, cuando lo veo en la agenda, entonces veo el nombre y una miniatura que se abre en grande.
- **CA2.** Dado que el admin edita o borra el trabajo, cuando veo el turno, entonces sigue mostrando el nombre que tenía; la foto sigue hasta que pasa el turno.

### HU-44 · Administrar los trabajos

Como **admin** quiero cargar y ordenar los trabajos para mostrar lo mejor del local.
Prioridad: Debería · Tamaño: L · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado el panel, cuando entro a Lookbook, entonces puedo crear, editar, duplicar y borrar trabajos, con nombre, descripción, categoría, profesional y servicio de mi local.
- **CA2.** Dadas las categorías, cuando las administro, entonces puedo crearlas, renombrarlas y borrarlas (sus trabajos quedan sin categoría). Un botón suma las categorías de ejemplo (Degradés, Barba, Color…); no se cargan solas.
- **CA3.** Dados mis trabajos, cuando los publico, oculto, destaco o reordeno arrastrando (también con el teclado), entonces la revista respeta ese orden y solo muestra los publicados.
- **CA4.** Dado un id de profesional, servicio, categoría o trabajo de otro local, cuando lo mando, entonces recibo 404.
- **CA5.** Dado un profesional sin rol admin o alguien sin sesión, cuando intenta modificar algo, entonces recibe 403 o 401.
- **CA6.** Dado que llegué al límite de trabajos, cuando creo otro, entonces veo un mensaje claro (`LIMITE_ALCANZADO`). Los límites están en un solo lugar (PD-19).

### HU-45 · Subir las fotos de los trabajos

Como **admin** quiero subir fotos desde la compu o el celular sin preocuparme por el tamaño.
Prioridad: Debería · Tamaño: M · Etapa: 10 · Estado: Pendiente

- **CA1.** Dado un trabajo, cuando subo fotos, entonces puedo subir hasta 4, ver la vista previa antes de guardar, elegir la principal y marcar antes y después.
- **CA2.** Dada una foto grande, cuando la subo, entonces el navegador la achica (lado mayor de 1600 px, WebP, alrededor de 100-300 KB), le borra los datos ocultos y veo el progreso.
- **CA3.** Dado un archivo que no es imagen (aunque se llame .jpg) o que pesa más de 500 KB después de achicarlo, cuando lo subo, entonces se rechaza con un mensaje claro.
- **CA4.** Dada una foto, cuando ajusto el encuadre, entonces la revista muestra esa parte de la foto.
- **CA5.** Dado el formulario de fotos, cuando lo abro, entonces veo el aviso "Subí solo fotos que tus clientes te autorizaron a publicar."
- **CA6.** Dado que borro una foto o un trabajo, cuando se guarda, entonces sus imágenes se borran de la base; las que figuran en un turno que todavía no pasó se borran solas cuando pasa.

### HU-46 · Configurar la revista

Como **admin** quiero darle a la revista la identidad de mi local.
Prioridad: Debería · Tamaño: M · Etapa: 10 · Estado: Pendiente

- **CA1.** Dada la configuración, cuando la edito, entonces puedo prender o apagar la revista y cambiar nombre (por defecto "THE LOOKBOOK"), título, subtítulo, edición, lema, foto de portada y texto de contraportada.
- **CA2.** Dados los estilos, cuando elijo uno, entonces puedo usar Urban Dark (por defecto), Minimal Light o Classic Barber y cambiar los colores principal, de fondo y de texto; si no se leen (contraste AA), me avisa.
- **CA3.** Dados cambios sin publicar, cuando abro la vista previa, entonces veo la revista en formato escritorio y celular antes de que la vean los clientes.
- **CA4.** Dado cualquier estilo, cuando hojeo, entonces las hojas giran igual (tapas rígidas, interiores flexibles).

### HU-47 · Que la revista no me frene

Como **cliente** quiero que la revista no demore la página ni me impida reservar.
Prioridad: Debería · Tamaño: S · Etapa: 10 · Estado: Pendiente

- **CA1.** Dada la home, cuando entro, entonces la revista se arma recién al llegar a la pantalla y solo se baja la portada; después, la página visible y la siguiente.
- **CA2.** Dado que tengo activado "reducir movimiento", cuando hojeo, entonces las hojas pasan sin animación.
- **CA3.** Dado que la revista falla al armarse, cuando miro la sección, entonces veo los trabajos en una lista simple y el resto de la home anda igual.
- **CA4.** Dada la revista, cuando la recorro con lector de pantalla o teclado, entonces las fotos tienen texto alternativo y todos los controles se usan.

---

## Etapa 12 · Dashboard Pro (v1.1)

Pedido del 2026-12-23. Amplía el resumen de HU-33 para los locales con plan Pro (D15) y cubre parte de PD-03. Con tests automáticos en `DashboardTest`, `PeriodoTest`, `DashboardCsvTest` y `DashboardPro.test.tsx`; faltan los casos manuales (CP-HU48-01 a CP-HU51-02).

### HU-48 · Ver cómo viene el local en un período

Como **admin** de un local Pro quiero ver los números del período que elija para saber cómo viene el negocio.
Prioridad: Debería · Tamaño: L · Etapa: 12 · Estado: En curso

- **CA1.** Dado el dashboard, cuando elijo Hoy, Esta semana, Este mes, Mes pasado o un rango propio de hasta 366 días, entonces todo lo que veo corresponde a esos días, en hora del local. Un rango al revés o más largo avisa y no se pide.
- **CA2.** Dados los turnos del período, cuando miro las tarjetas, entonces veo ingresos completados y estimados por separado, turnos, ticket promedio, ausentismo, plata perdida por ausencias, cancelaciones y clientes nuevos. Sin datos para un porcentaje o promedio, veo "—".
- **CA3.** Dado un período en curso, cuando miro el cambio contra el anterior, entonces se comparan los mismos días transcurridos: el 10 de diciembre, contra el 1 al 10 de noviembre, hasta la misma hora.
- **CA4.** Dados turnos terminados que nadie marcó, cuando abro el dashboard, entonces veo los de cualquier fecha, aunque no sean del período elegido, y los marco "vino" o "no vino" ahí mismo.
- **CA5.** Dado el gráfico, cuando elijo ingresos o turnos, entonces lo veo por día, o por semana si el rango supera los 62 días, y puedo leer los mismos datos en una tabla.
- **CA6.** Dados los turnos no cancelados, cuando miro el final de la página, entonces veo los 5 servicios más pedidos y en qué días y horas empiezan más turnos.

### HU-49 · Saber cuánto rindió cada profesional y su comisión

Como **admin** de un local Pro quiero ver cuánto facturó cada profesional y cuánto le corresponde.
Prioridad: Debería · Tamaño: M · Etapa: 12 · Estado: En curso

- **CA1.** Dado el período, cuando miro la tabla, entonces veo por profesional sus turnos realizados, los que no vinieron, lo facturado, su comisión y cuánto pagarle. Uno dado de baja aparece solo si tuvo turnos en el período.
- **CA2.** Dado un profesional, cuando toco su porcentaje y lo cambio (0 a 100, hasta dos decimales, o vacío para dejarlo sin definir), entonces los números se actualizan.
- **CA3.** Dado un turno marcado como "vino" con una comisión, cuando después cambio el porcentaje, entonces ese turno conserva el que tenía. La primera comisión que defino alcanza también a los turnos ya completados sin comisión.

### HU-50 · Exportar el período

Como **admin** de un local Pro quiero bajar los números para mandárselos a mi contador o guardarlos.
Prioridad: Debería · Tamaño: S · Etapa: 12 · Estado: En curso

- **CA1.** Dado un período, cuando toco "Exportar CSV", entonces se baja un archivo con los mismos números que veo y el local y las fechas en el nombre.
- **CA2.** Dado ese archivo, cuando lo abro en Excel en español, entonces las columnas y los acentos se ven bien.
- **CA3.** Dado un nombre que empieza con `=`, `+`, `-` o `@`, cuando lo exporto, entonces Excel lo toma como texto y no como fórmula.

### HU-51 · Ver el resumen según el plan

Como **Slotly** quiero que el dashboard sea del plan Pro para poder ofrecerlo como extra.
Prioridad: Debería · Tamaño: S · Etapa: 12 · Estado: En curso

- **CA1.** Dado un local con plan Base, cuando su admin abre Resumen, entonces ve las cuatro tarjetas de HU-33.
- **CA2.** Dado un local con plan Base, cuando alguien pide el dashboard, el CSV o cambiar una comisión directo a la API, entonces recibe 403 `PLAN_INSUFICIENTE`.
- **CA3.** Dado un profesional, cuando pide el dashboard, entonces recibe 403, aunque su local sea Pro.

---

## Seguridad del panel (v1.1)

Sale de la auditoría del 2026-12-25.

### HU-52 · Cambiar mi contraseña

Como **profesional o admin** quiero cambiar mi contraseña para que nadie más pueda entrar con la anterior.
Prioridad: Debería · Tamaño: S · Etapa: — · Estado: Hecha

- **CA1.** Con la actual correcta y una nueva válida, entro con la nueva y la anterior deja de servir.
- **CA2.** Con la actual incorrecta, veo el error en ese campo, no cambia nada y mi sesión sigue abierta.
- **CA3.** Después de 5 errores, el cambio se frena 15 minutos, sin bloquear el ingreso.
- **CA4.** La nueva tiene entre 8 y 200 caracteres y es distinta de la actual.
- **CA5.** Al cambiarla, se cierran mis otras sesiones y sigo en la que estoy.
- **CA6.** En la demo publicada no se puede cambiar.

Cubierta el 2026-12-25 con tests automáticos: `CuentaTest`, `DemoPublicadaTest` (CA6) y `PaginaCuenta.test.tsx`.

### HU-53 · Cambiarle la contraseña a un profesional

Como **admin** quiero ponerle una contraseña nueva a un profesional que se la olvidó, para que vuelva a entrar al panel.
Prioridad: Debería · Tamaño: S · Etapa: — · Estado: Hecha

- **CA1.** Entra con la nueva y la anterior deja de servir.
- **CA2.** Tiene entre 8 y 200 caracteres y se escribe dos veces.
- **CA3.** Se cierran todas sus sesiones y se levanta su bloqueo de ingreso.
- **CA4.** No sirve para un usuario admin.
- **CA5.** Solo puede hacerlo el admin, y solo en su local.
- **CA6.** En la demo no está disponible.

Cubierta el 2026-12-26 con tests automáticos: `ProfesionalesAdminTest`, `DemoPublicadaTest` (CA6) y `PaginaProfesionales.test.tsx`.

### HU-54 · Recuperar mi contraseña por mail

Como **profesional o admin** quiero recuperar mi contraseña con un link que me llega por mail, para volver a entrar al panel sin depender de nadie.
Prioridad: Debería · Tamaño: M · Etapa: — · Estado: Hecha

- **CA1.** Desde el ingreso pido el link con mi mail, me llega un mail del local y con ese link pongo una contraseña nueva y entro.
- **CA2.** La respuesta es la misma exista o no la cuenta. A un usuario dado de baja no le llega nada.
- **CA3.** El link vence a los 30 minutos y sirve una sola vez. Si ya no sirve, puedo pedir otro.
- **CA4.** Salen hasta 3 mails por hora por cuenta, sin avisar que se llegó al tope. También hay un límite por IP.
- **CA5.** La nueva tiene entre 8 y 200 caracteres y se escribe dos veces. Un error ahí no gasta el link.
- **CA6.** Al cambiarla se cierran todas mis sesiones y se levanta el bloqueo de ingreso. Cambiarla por Mi cuenta o Profesionales anula los links ya mandados.
- **CA7.** El link sirve solo en el local donde se pidió.
- **CA8.** En la demo, o sin mail configurado, no se ofrece.

Cubierta el 2026-12-28 con tests automáticos: `RecuperacionTest`, `EnvioDeMailsTest`, `DemoPublicadaTest` (CA8) y `Recuperar.test.tsx`. Envío real por Gmail probado a mano el 2026-12-30.

### HU-55 · Cambiar el mail de ingreso

Como **profesional o admin** quiero cambiar el mail con el que entro al panel, para no quedarme sin acceso ni sin forma de recuperar la contraseña si dejo de usar esa cuenta.
Prioridad: Debería · Tamaño: S · Etapa: — · Estado: Hecha

- **CA1.** Desde Mi cuenta cambio mi mail. Entro con el nuevo, el anterior deja de servir y mis sesiones siguen abiertas.
- **CA2.** Me pide la contraseña actual. Después de 5 errores se frena 15 minutos, junto con el cambio de contraseña y sin bloquear el ingreso.
- **CA3.** El mail tiene que estar bien escrito, ser distinto del actual y no estar usado por otro usuario del local.
- **CA4.** Al cambiarlo se anulan los links para recuperar la contraseña que ya se habían pedido.
- **CA5.** El admin le cambia el mail a un profesional desde Profesionales, sin contraseña. No sirve para un usuario admin.
- **CA6.** Cada uno cambia solo el suyo. El de un profesional lo cambia solo el admin, y solo en su local.
- **CA7.** En la demo no está disponible.

Cubierta el 2026-12-31 con tests automáticos: `CuentaTest`, `ProfesionalesAdminTest`, `DemoPublicadaTest` (CA7), `PaginaCuenta.test.tsx` y `PaginaProfesionales.test.tsx`.

---

## Etapa 13 · Rediseño del panel (v1.1)

Pedido del 2027-01-02. Cambia el diseño de todo el panel y deja elegir sus colores (D16).

### HU-56 · Elegir los colores de mi web y mi panel

Como **admin** quiero elegir el color de mi web y de mi panel para que los dos tengan la imagen de mi local.
Prioridad: Debería · Tamaño: M · Etapa: 13 · Estado: Pendiente

- **CA1.** Cuando elijo el color del local, cambian la web y el panel.
- **CA2.** Cuando elijo otro color para el panel, la web no cambia. Puedo volver a "el mismo del local".
- **CA3.** Antes de guardar, veo cómo quedan la web y el panel.
- **CA4.** Si el texto de los botones va a costar leerse, me avisa.
- **CA5.** El logo y la portada se editan en Apariencia y ya no en Local.

### HU-57 · Elegir el color la primera vez que entro

Como **admin** quiero elegir el color de mi local la primera vez que entro para empezar con la web y el panel a mi gusto.
Prioridad: Debería · Tamaño: S · Etapa: 13 · Estado: Pendiente

- **CA1.** Si mi local no tiene color, al entrar lo elijo antes de ver la agenda.
- **CA2.** Si ya tiene color, o si soy profesional, esa pantalla no aparece.

### HU-58 · Usar el panel en modo oscuro

Como **profesional o admin** quiero usar el panel en modo oscuro para que no me canse la vista.
Prioridad: Podría · Tamaño: M · Etapa: 13 · Estado: Pendiente

- **CA1.** El admin elige el modo del local: claro, oscuro o automático.
- **CA2.** El botón del menú lo cambia solo en mi dispositivo, y se mantiene al volver a entrar.
- **CA3.** La web pública y sus vistas previas siguen claras.

### HU-59 · Ver el día de un vistazo

Como **profesional o admin** quiero ver el día en una grilla por hora para saber enseguida qué hay y qué está libre.
Prioridad: Debería · Tamaño: L · Etapa: 13 · Estado: Pendiente

- **CA1.** Veo el día en una grilla por hora, con una columna por profesional.
- **CA2.** Si es hoy, una línea marca la hora actual del local.
- **CA3.** Agrego, muevo y bloqueo turnos sin salir de la agenda.
- **CA4.** Veo y marco los turnos sin marcar, con cualquier plan. Un profesional ve solo los suyos.
- **CA5.** En el celular veo un profesional por vez.

---

## Para después (fuera de la v1)

No se implementan. Quedan anotadas para no perderlas.

| ID    | Idea                                                                | Origen                        |
| ----- | ------------------------------------------------------------------- | ----------------------------- |
| PD-01 | Lista de espera                                                     | Doc 01 §1.3                   |
| PD-02 | Fidelización ("10.º corte con descuento")                           | Doc 01 §1.3                   |
| PD-03 | Estadísticas avanzadas (en parte en la Etapa 12: HU-48 a HU-51)      | Doc 01 §1.3                   |
| PD-04 | Cupones y promociones                                               | Doc 01 §1.3                   |
| PD-05 | App instalable y notificaciones push                                | Doc 01 §1.3, doc 02 §2        |
| PD-06 | Mercado Pago: cobro, seña y apartado hasta que entra el pago        | Doc 01 §1.2 (extra pago)      |
| PD-07 | Catálogo de productos                                               | Doc 01 §1.2 (extra pago)      |
| PD-08 | Envío real por WhatsApp (adaptador preparado, apagado)              | Prompt 2026-10-05             |
| PD-09 | Reseñas de Google en la home (Places API, requiere tarjeta)         | Doc 01 §2.1, doc 02 §3        |
| PD-10 | Galería de trabajos (hecha en la Etapa 10: Lookbook, HU-40 a HU-47) | Doc 01 §2.1 (sugerencia)      |
| PD-11 | Liberar el turno si el cliente no toca "Confirmo"                   | Decisión 2026-10-02           |
| PD-12 | Bloquear o exigir seña a clientes que faltan seguido                | Doc 01 §1.4                   |
| PD-13 | Verificar el teléfono con código en la primera reserva              | Doc 01 §1.4 y §2.1 paso 5     |
| PD-14 | Dominio propio del local y número de WhatsApp propio                | Doc 01 intro, doc 02 §2       |
| PD-15 | "Agregar al calendario" en la confirmación                          | Doc 01 §2.1 paso 6            |
| PD-16 | Ofrecer WhatsApp de reprogramación a los turnos de un día bloqueado | Doc 01 §3.5                   |
| PD-17 | Recuperar contraseña del panel por mail (hecha: HU-54)              | Hueco detectado en la Etapa 0 |
| PD-18 | WhatsApp al profesional por cada reserva, cancelación o cambio      | Decisión 2026-10-05           |
| PD-19 | Límites del Lookbook según el plan del local                        | Pedido 2026-12-19             |
| PD-20 | Pasar las fotos a Cloudflare R2 si la base queda chica              | Pedido 2026-12-19 (D13)       |
