import { useState, type FormEvent } from 'react'

import type { Filtro } from '../../api/dashboard'
import { cantidadDeDias } from '../../fechas'

const PERIODOS = [
  { periodo: 'hoy', nombre: 'Hoy' },
  { periodo: 'semana', nombre: 'Esta semana' },
  { periodo: 'mes', nombre: 'Este mes' },
  { periodo: 'mes-pasado', nombre: 'Mes pasado' },
] as const

// El mismo tope que la API (Periodo.java).
const MAXIMO_DE_DIAS = 366

type Props = {
  filtro: Filtro
  // Los días que se están viendo, para arrancar el rango personalizado desde ahí.
  desde: string
  hasta: string
  alCambiar: (filtro: Filtro) => void
}

function FiltroPeriodo({ filtro, desde, hasta, alCambiar }: Props) {
  // null: el formulario del rango está cerrado.
  const [rango, setRango] = useState<{ desde: string; hasta: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const personalizado = rango !== null || filtro.periodo === 'personalizado'

  function elegir(periodo: (typeof PERIODOS)[number]['periodo']) {
    setRango(null)
    setError(null)
    alCambiar({ periodo })
  }

  function aplicar(evento: FormEvent) {
    evento.preventDefault()
    if (rango === null) {
      return
    }
    if (rango.desde === '' || rango.hasta === '') {
      setError('Elegí los dos días.')
    } else if (rango.hasta < rango.desde) {
      setError('El último día tiene que ser igual o posterior al primero.')
    } else if (cantidadDeDias(rango.desde, rango.hasta) > MAXIMO_DE_DIAS) {
      setError(`El rango puede tener hasta ${MAXIMO_DE_DIAS} días.`)
    } else {
      setError(null)
      alCambiar({ periodo: 'personalizado', ...rango })
    }
  }

  return (
    <div className="dash-filtro">
      <div className="dash-filtro__opciones" role="group" aria-label="Período">
        {PERIODOS.map(({ periodo, nombre }) => (
          <button key={periodo} type="button" className="dash-opcion"
            aria-pressed={!personalizado && filtro.periodo === periodo} onClick={() => elegir(periodo)}>{nombre}</button>
        ))}
        <button type="button" className="dash-opcion" aria-pressed={personalizado}
          onClick={() => setRango((r) => r ?? { desde, hasta })}>Personalizado</button>
      </div>
      {rango !== null && (
        <form className="dash-filtro__rango" onSubmit={aplicar} noValidate>
          <label>Desde
            <input type="date" className="admin__select" value={rango.desde}
              onChange={(e) => setRango({ ...rango, desde: e.target.value })} />
          </label>
          <label>Hasta
            <input type="date" className="admin__select" value={rango.hasta}
              onChange={(e) => setRango({ ...rango, hasta: e.target.value })} />
          </label>
          <button type="submit" className="btn btn-secondary">Ver</button>
          {error && <p className="dash-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  )
}

export default FiltroPeriodo
