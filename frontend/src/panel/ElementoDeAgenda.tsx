import type { CSSProperties } from 'react'

import type { TurnoDeAgenda } from '../api/tipos'
import { TODO_EL_DIA } from './agenda'
import { hayQueLlamar, situacionDe, TEXTO_DE_LA_SITUACION } from './grilla'
import { IconoBloquear, IconoCerrar, IconoLlamar, IconoVino } from './IconosDelPanel'

type Props = {
  turno: TurnoDeAgenda
  // Las de ese día: un bloqueo de varios días se corta en cada uno.
  desde: string
  hasta: string
  ahora: string
  // En la grilla: su lugar. En la semana no va.
  lugar?: { top: number; height: number }
  // En la semana, con varios profesionales: de quién es.
  profesional?: string
  alAbrir: () => void
}

// Un turno o un bloqueo de la agenda, en la grilla o en la semana. Al tocarlo se abre su detalle. La diferencia entre
// uno y otro no depende solo del color: los bloqueos van rayados y cada estado tiene su texto.
function ElementoDeAgenda({ turno, desde, hasta, ahora, lugar, profesional, alAbrir }: Props) {
  const situacion = situacionDe(turno, ahora)
  const esBloqueo = situacion === 'bloqueo'
  const llamar = hayQueLlamar(turno, ahora)
  const todoElDia = desde === TODO_EL_DIA.desde && hasta === TODO_EL_DIA.hasta
  const horas = todoElDia ? 'Todo el día' : lugar ? `${desde} a ${hasta}` : desde
  const marca = llamar ? 'Llamar' : TEXTO_DE_LA_SITUACION[situacion]
  const clases = ['elemento', `elemento--${situacion}`]
  if (lugar) {
    clases.push('elemento--en-grilla')
    // No entran dos renglones.
    if (lugar.height < 42) {
      clases.push('elemento--bajo')
    }
  }
  return (
    <li className={clases.join(' ')} style={lugar as CSSProperties | undefined}>
      <button type="button" className="elemento__boton" onClick={alAbrir}>
        <span className="elemento__nombre">
          {esBloqueo ? `Bloqueado${turno.motivo ? `: ${turno.motivo}` : ''}` : turno.clienteNombre ?? 'Sin nombre'}
        </span>{' '}
        <span className="elemento__detalle">
          {horas}{lugar && turno.servicios.length > 0 && ` · ${turno.servicios.join(' + ')}`}{!lugar && marca && ` · ${marca}`}
        </span>{' '}
        {lugar && (marca || esBloqueo) && (
          <span className="elemento__marca">
            {esBloqueo ? <IconoBloquear /> : llamar ? <IconoLlamar />
              : situacion === 'vino' ? <IconoVino /> : situacion === 'no-vino' ? <IconoCerrar /> : null}
            {marca}
          </span>
        )}
        {profesional && (
          <span className="elemento__de" title={profesional}>
            <span aria-hidden="true">{profesional.slice(0, 1)}</span><span className="solo-lectores">con {profesional}</span>
          </span>
        )}
      </button>
    </li>
  )
}

export default ElementoDeAgenda
