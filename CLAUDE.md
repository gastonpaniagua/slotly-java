# Slotly · Instrucciones para Claude

## Regla: todo lo visual nuevo tiene que ser editable desde el panel de admin

Cada vez que agregues o modifiques algo en la web pública:

- **Colores**: nunca hardcodear colores en los componentes. Usar variables CSS
  (ej. `--color-fondo-portada`, `--accent`) que se cargan desde la configuración
  del local guardada en la base. Si agregás un color nuevo, sumalo también a
  Apariencia en el panel (`/admin/apariencia`), con un valor por defecto.
- **Secciones nuevas**: cada sección tiene que poder, desde el panel:
  - activarse / desactivarse,
  - cambiar su título, subtítulo y textos,
  - cambiar su color de fondo,
  - reordenarse respecto de las demás.
  (Excepción acordada el 2026-12-21: Portada y Contacto van fijas primera y última y siempre activas; ver D14.)
- **Textos e imágenes**: nada de texto fijo en el código para contenido del
  negocio. Todo sale de la base y se edita en el panel. Las imágenes se suben
  desde el panel. Los textos de la interfaz ("Reservar turno", "Mis turnos") no
  son contenido del negocio y pueden ir en el código.
- Siempre con valores por defecto, para que la web se vea bien aunque el admin
  no haya configurado nada. Los valores por defecto viven en un solo lugar del back.
- Al terminar cada cambio, decir qué campos nuevos aparecieron en el panel y dónde.

## Cómo trabajamos

- Responder en castellano rioplatense, con voseo.
- Claude escribe el código y explica qué hizo y por qué; Gaston hace los commits y los push.
- Los docs de `docs/` se muestran como borrador y se escriben solo con el OK de Gaston.
- Dependencias nuevas: solo con confirmación.
- Antes de correr tests, avisar; informar los resultados tal cual.
