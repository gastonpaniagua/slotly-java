import type { Agenda, ProfesionalDeAgenda, TurnoDeAgenda } from '../api/tipos'
import { diasDeLaSemana, fechaLarga, nombreCortoDelDia, numeroDelDia } from '../fechas'
import { itemsDelDia } from './agenda'
import ElementoDeAgenda from './ElementoDeAgenda'

type Props = {
  agenda: Agenda
  profesionales: ProfesionalDeAgenda[]
  ahora: string
  alAbrir: (turno: TurnoDeAgenda) => void
  alElegirDia: (fecha: string) => void
}

// HU-17 CA2: los 7 días, de lunes a domingo. En la compu, uno al lado del otro; en el celular, uno abajo del otro.
function SemanaDeAgenda({ agenda, profesionales, ahora, alAbrir, alElegirDia }: Props) {
  const variosProfesionales = profesionales.length > 1
  return (
    <div className="agenda__tarjeta semana">
      {diasDeLaSemana(agenda.desde).map((fecha) => {
        const items = profesionales
          .flatMap((profesional) => itemsDelDia(fecha, profesional.id, agenda.franjas, agenda.turnos)
            .flatMap((item) => (item.tipo === 'pausa' ? [] : [{ ...item, profesional }])))
          .sort((a, b) => a.desde.localeCompare(b.desde))
        const cantidad = items.filter((i) => i.tipo === 'turno').length
        const trabajan = agenda.franjas.some((f) => f.fecha === fecha && profesionales.some((p) => p.id === f.profesionalId))
        return (
          <section key={fecha} aria-label={fechaLarga(fecha)}
            className={fecha === ahora.slice(0, 10) ? 'semana__dia semana__dia--hoy' : 'semana__dia'}>
            <h3 className="semana__titulo">
              <button type="button" className="semana__boton" aria-label={`Ver el ${fechaLarga(fecha)}`}
                onClick={() => alElegirDia(fecha)}>
                <span className="semana__numero">{numeroDelDia(fecha)}</span>{' '}
                <span className="semana__nombre">{nombreCortoDelDia(fecha)}</span>
                {cantidad > 0 && <span className="semana__cantidad">{cantidad}</span>}
              </button>
            </h3>
            {items.length > 0 ? (
              <ul className="agenda__lista">
                {items.map(({ profesional, ...item }) => (
                  <ElementoDeAgenda key={item.turno.id} {...item} ahora={ahora} alAbrir={() => alAbrir(item.turno)}
                    profesional={variosProfesionales ? profesional.nombre : undefined} />
                ))}
              </ul>
            ) : (
              <p className="semana__vacio">{trabajan ? 'Sin turnos' : variosProfesionales ? 'Nadie trabaja' : 'No trabaja'}</p>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default SemanaDeAgenda
