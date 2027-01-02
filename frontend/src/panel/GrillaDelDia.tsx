import type { Agenda, ProfesionalDeAgenda, TurnoDeAgenda } from '../api/tipos'
import { fechaLarga } from '../fechas'
import { franjasDelDia, itemsDelDia } from './agenda'
import ElementoDeAgenda from './ElementoDeAgenda'
import { aHora, alturaDe, aMinutos, armarGrilla, cuantosTurnos, horaEnLaAltura, horasLibres, lugarDe } from './grilla'

type Props = {
  agenda: Agenda
  fecha: string
  profesionales: ProfesionalDeAgenda[]
  // La hora del local, "2026-11-17T11:25".
  ahora: string
  alAbrir: (turno: TurnoDeAgenda) => void
  // hora: la que se tocó; null si se llegó con el teclado.
  alAgregar: (profesional: ProfesionalDeAgenda, hora: string | null) => void
}

// HU-59 CA1 y CA2: el día por hora, con una columna por profesional y una línea en la hora actual.
function GrillaDelDia({ agenda, fecha, profesionales, ahora, alAbrir, alAgregar }: Props) {
  const grilla = armarGrilla(fecha, profesionales.map((p) => p.id), agenda.franjas, agenda.turnos)
  const columnas = profesionales.map((profesional) => ({
    profesional,
    franjas: franjasDelDia(agenda.franjas, fecha, profesional.id),
    items: itemsDelDia(fecha, profesional.id, agenda.franjas, agenda.turnos),
  }))

  // Nadie trabaja ni hay turnos: no hay horas para mostrar, pero sí puede haber un bloqueo (un feriado).
  if (grilla === null) {
    return (
      <div className="agenda__tarjeta">
        <p className="agenda__vacio">{profesionales.length > 1 ? 'Nadie trabaja este día.' : 'No trabaja este día.'}</p>
        <ul className="agenda__lista">
          {columnas.flatMap(({ profesional, items }) => items.map((item) => item.tipo !== 'pausa' && (
            <ElementoDeAgenda key={item.turno.id} {...item} ahora={ahora} alAbrir={() => alAbrir(item.turno)}
              profesional={profesionales.length > 1 ? profesional.nombre : undefined} />
          )))}
        </ul>
      </div>
    )
  }

  const pausas = grilla.tramos.filter((t) => t.esPausa)
  const minutosDeAhora = aMinutos(ahora.slice(11))
  const seVeAhora = ahora.slice(0, 10) === fecha
    && minutosDeAhora >= grilla.tramos[0].desde && minutosDeAhora <= grilla.tramos[grilla.tramos.length - 1].hasta
  return (
    <div className="agenda__tarjeta grilla">
      <div className="grilla__ancho" style={{ minWidth: 56 + profesionales.length * 180 }}>
        <div className="grilla__fondo" aria-hidden="true" style={{ height: grilla.alto }}>
          {grilla.horas.map((hora) => (
            <div key={hora} className="grilla__hora" style={{ top: alturaDe(grilla, hora) }}><span>{aHora(hora)}</span></div>
          ))}
        </div>
        {columnas.map(({ profesional, franjas, items }) => {
          const cantidad = items.filter((i) => i.tipo === 'turno').length
          return (
            <section key={profesional.id} className="grilla__columna" aria-label={profesional.nombre}>
              <div className="grilla__profesional">
                <span className="grilla__inicial" aria-hidden="true">{profesional.nombre.slice(0, 1)}</span>
                <div className="grilla__datos">
                  <h2 className="grilla__nombre">{profesional.nombre}</h2>
                  {/* HU-17 CA4: un día sin turnos lo dice; no es un error. */}
                  <p className="grilla__cantidad">
                    {franjas.length === 0 && cantidad === 0 ? 'No trabaja este día.' : cuantosTurnos(cantidad)}
                  </p>
                </div>
              </div>
              <div className="grilla__horas" style={{ height: grilla.alto }}>
                {horasLibres(grilla, franjas).map(({ desde, hasta }) => (
                  <div key={desde} className="grilla__libre" style={lugarDe(grilla, desde, hasta)} />
                ))}
                {/* HU-28: tocar un hueco carga un turno a esa hora. Con el teclado (detail 0) no hay una hora tocada. */}
                <button type="button" className="grilla__hueco"
                  aria-label={`Agregar turno con ${profesional.nombre} el ${fechaLarga(fecha)}`}
                  onClick={(e) => alAgregar(profesional,
                    e.detail === 0 ? null : horaEnLaAltura(grilla, e.clientY - e.currentTarget.getBoundingClientRect().top))} />
                <ul className="grilla__items">
                  {items.map((item) => {
                    if (item.tipo !== 'pausa') {
                      return <ElementoDeAgenda key={item.turno.id} {...item} ahora={ahora}
                        lugar={lugarDe(grilla, item.desde, item.hasta)} alAbrir={() => alAbrir(item.turno)} />
                    }
                    // Si la pausa es de todos, la dice la banda.
                    const enLaBanda = pausas.some((p) => p.desde < aMinutos(item.hasta) && p.hasta > aMinutos(item.desde))
                    return (
                      <li key={`pausa-${item.desde}`} className={enLaBanda ? 'solo-lectores' : 'grilla__pausa'}
                        style={enLaBanda ? undefined : lugarDe(grilla, item.desde, item.hasta)}>
                        Pausa de {item.desde} a {item.hasta}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </section>
          )
        })}
        <div className="grilla__encima" aria-hidden="true" style={{ height: grilla.alto }}>
          {pausas.map((p) => (
            <div key={p.desde} className="grilla__banda" style={{ top: p.arriba + 4, height: p.alto - 8 }}>
              <span>Pausa de {aHora(p.desde)} a {aHora(p.hasta)}</span>
            </div>
          ))}
          {seVeAhora && (
            <div className="grilla__ahora" data-testid="linea-de-ahora" style={{ top: alturaDe(grilla, minutosDeAhora) }}>
              <span>{ahora.slice(11)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default GrillaDelDia
