import { useState } from 'react'
import { Link } from 'react-router'

import { marcarAsistencia } from '../../api/agenda'
import type { SinMarcar, TurnoSinMarcar } from '../../api/tipos'
import { fechaCorta, nombreCortoDelDia } from '../../fechas'
import { formatearPrecio } from '../../formato'
import { useSesion } from '../sesion'

// Los que se ven sin tocar "Ver más": pocos, para no empujar las tarjetas fuera de la pantalla.
const A_LA_VISTA = 3

type Props = {
  sinMarcar: SinMarcar
  // Mientras se vuelven a pedir los números: el turno recién marcado sigue en la lista hasta que llegan.
  cargando: boolean
  // Después de marcar: hay que volver a pedir los números.
  alMarcar: () => void
}

// Los turnos terminados que nadie marcó, de cualquier fecha, para marcarlos acá mismo sin ir día por día a la agenda.
function TurnosSinMarcar({ sinMarcar, cargando, alMarcar }: Props) {
  const { sesionPerdida } = useSesion()
  const [todos, setTodos] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // El último que se marcó: ya no está en la lista, pero si fue un error se corrige desde acá.
  const [ultimo, setUltimo] = useState<{ turno: TurnoSinMarcar; vino: boolean } | null>(null)
  const { total, turnos } = sinMarcar

  async function marcar(turno: TurnoSinMarcar, vino: boolean) {
    setEnviando(true)
    setError(null)
    const resultado = await marcarAsistencia(turno.id, vino)
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setUltimo({ turno, vino })
      alMarcar()
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setError(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos marcarlo. Probá de nuevo.')
    }
  }

  if (total === 0 && ultimo === null) {
    return null
  }

  const visibles = todos ? turnos : turnos.slice(0, A_LA_VISTA)
  const ocupado = enviando || cargando
  return (
    <section className="dash-bloque" aria-labelledby="dash-sin-marcar">
      <h2 id="dash-sin-marcar" className="dash-bloque__titulo">Turnos sin marcar{total > 0 && ` (${total})`}</h2>
      <p className="admin__detalle">
        {total > 0
          ? 'Ya terminaron y falta indicar si el cliente vino. Hasta entonces no suman a los ingresos completados. Son de cualquier fecha, no solo del período elegido.'
          : 'Están todos marcados.'}
      </p>
      {ultimo && (
        <p className="dash-pendientes__ultimo" role="status">
          {ultimo.turno.clienteNombre}, {cuando(ultimo.turno)}: {ultimo.vino ? 'vino' : 'no vino'}.{' '}
          <button type="button" className="link" disabled={ocupado} onClick={() => marcar(ultimo.turno, !ultimo.vino)}>
            {ultimo.vino ? 'Corregir: no vino' : 'Corregir: vino'}
          </button>
        </p>
      )}
      {error && <p className="dash-error" role="alert">{error}</p>}
      {visibles.length > 0 && (
        <ul className="dash-pendientes">
          {visibles.map((turno) => (
            <li key={turno.id} className="dash-pendientes__turno">
              <div className="dash-pendientes__datos">
                <span className="admin__nombre">{turno.clienteNombre}</span>
                <span className="admin__detalle">
                  <Link className="link" to={`/agenda?dia=${turno.inicio.slice(0, 10)}`}>{cuando(turno)}</Link>
                  {` · ${turno.servicios.join(' + ')} · ${turno.profesionalNombre} · `}
                  <span className="dash-pendientes__precio">{formatearPrecio(turno.total)}</span>
                </span>
              </div>
              <div className="dash-pendientes__acciones">
                <button type="button" className="btn btn-secondary" disabled={ocupado}
                  aria-label={`Vino: ${turno.clienteNombre}, ${cuando(turno)}`} onClick={() => marcar(turno, true)}>Vino</button>
                <button type="button" className="btn btn-secondary" disabled={ocupado}
                  aria-label={`No vino: ${turno.clienteNombre}, ${cuando(turno)}`} onClick={() => marcar(turno, false)}>No vino</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {turnos.length > A_LA_VISTA && (
        <button type="button" className="link" onClick={() => setTodos((v) => !v)}>
          {todos ? 'Ver menos' : `Ver ${turnos.length - A_LA_VISTA} más`}
        </button>
      )}
      {todos && total > turnos.length && (
        <p className="admin__detalle">Son los {turnos.length} más recientes. Al marcarlos aparecen los anteriores.</p>
      )}
    </section>
  )
}

// "mié 30/12, 17:30"
function cuando(turno: TurnoSinMarcar): string {
  const dia = turno.inicio.slice(0, 10)
  return `${nombreCortoDelDia(dia)} ${fechaCorta(dia)}, ${turno.inicio.slice(11, 16)}`
}

export default TurnosSinMarcar
