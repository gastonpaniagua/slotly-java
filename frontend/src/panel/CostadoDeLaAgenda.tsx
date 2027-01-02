import { useState } from 'react'

import type { ProfesionalDeAgenda, SinMarcar, TurnoDeAgenda, TurnoSinMarcar } from '../api/tipos'
import { fechaCorta, nombreCortoDelDia } from '../fechas'
import type { AccionesDeAgenda } from './DetalleDeAgenda'
import { hayQueLlamar, situacionDe } from './grilla'
import { IconoCerrar, IconoLlamar, IconoVino } from './IconosDelPanel'

// Los que se ven sin tocar "Ver más".
const A_LA_VISTA = 4

type Props = {
  // Los del día que se mira; en la semana, ninguno: ahí solo van los turnos sin marcar.
  turnos: TurnoDeAgenda[]
  profesionales: ProfesionalDeAgenda[]
  ahora: string
  // null: todavía no llegaron. 'error': no se pudieron pedir.
  sinMarcar: SinMarcar | 'error' | null
  conProfesional: boolean
  asistencia: AccionesDeAgenda['asistencia']
}

// Lo que pide atención, al lado de la agenda (en el celular, abajo): quién está ahora, lo que quedó sin marcar
// (HU-59 CA4) y a quién hay que llamar.
function CostadoDeLaAgenda({ turnos, profesionales, ahora, sinMarcar, conProfesional, asistencia }: Props) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)

  async function marcar(turno: { id: string; clienteNombre: string | null }, vino: boolean) {
    setEnviando(true)
    setError(null)
    const mensaje = await asistencia(turno, vino)
    setEnviando(false)
    setError(mensaje)
  }

  const deAhora = turnos.filter((t) => situacionDe(t, ahora) === 'ahora')
  const paraLlamar = turnos.filter((t) => hayQueLlamar(t, ahora))
  const pendientes = sinMarcar === null || sinMarcar === 'error' ? null : sinMarcar
  const visibles = pendientes === null ? [] : todos ? pendientes.turnos : pendientes.turnos.slice(0, A_LA_VISTA)
  if (deAhora.length === 0 && paraLlamar.length === 0 && sinMarcar !== 'error' && !pendientes?.total && error === null) {
    return null
  }
  return (
    <aside className="costado" aria-label="Para atender">
      {error && <p className="campo__error" role="alert">{error}</p>}
      {deAhora.map((turno) => (
        <section key={turno.id} className="destacado" aria-label={`Ahora: ${turno.clienteNombre ?? 'sin nombre'}`}>
          <p className="destacado__titulo">
            Ahora{conProfesional && ` con ${profesionales.find((p) => p.id === turno.profesionalId)?.nombre}`}
          </p>
          <h2 className="destacado__nombre">{turno.clienteNombre ?? 'Sin nombre'}</h2>
          <p className="destacado__detalle">{turno.servicios.join(' + ')}, hasta las {turno.fin.slice(11, 16)}</p>
          <div className="destacado__acciones">
            <button type="button" className="destacado__boton destacado__boton--lleno" disabled={enviando}
              onClick={() => marcar(turno, true)}>Vino</button>
            <button type="button" className="destacado__boton" disabled={enviando}
              onClick={() => marcar(turno, false)}>No vino</button>
          </div>
        </section>
      ))}
      {sinMarcar === 'error' && <p className="costado__tarjeta">No pudimos cargar los turnos sin marcar.</p>}
      {pendientes !== null && pendientes.total > 0 && (
        <section className="costado__tarjeta" aria-labelledby="costado-sin-marcar">
          <h2 id="costado-sin-marcar" className="costado__titulo">Sin marcar ({pendientes.total})</h2>
          <p className="costado__texto">Ya terminaron y falta decir si vinieron.</p>
          <ul className="costado__lista">
            {visibles.map((turno) => (
              <li key={turno.id} className="costado__turno">
                <div className="costado__datos">
                  <p className="costado__nombre">{turno.clienteNombre}</p>
                  <p className="costado__texto">
                    {cuando(turno, ahora)} · {turno.servicios.join(' + ')}{conProfesional && ` · ${turno.profesionalNombre}`}
                  </p>
                </div>
                <button type="button" className="costado__marca costado__marca--vino" disabled={enviando} title="Vino"
                  aria-label={`Vino: ${turno.clienteNombre}, ${cuando(turno, ahora)}`}
                  onClick={() => marcar(turno, true)}><IconoVino /></button>
                <button type="button" className="costado__marca" disabled={enviando} title="No vino"
                  aria-label={`No vino: ${turno.clienteNombre}, ${cuando(turno, ahora)}`}
                  onClick={() => marcar(turno, false)}><IconoCerrar /></button>
              </li>
            ))}
          </ul>
          {pendientes.turnos.length > A_LA_VISTA && (
            <button type="button" className="link" onClick={() => setTodos((v) => !v)}>
              {todos ? 'Ver menos' : `Ver ${pendientes.turnos.length - A_LA_VISTA} más`}
            </button>
          )}
          {todos && pendientes.total > pendientes.turnos.length && (
            <p className="costado__texto">
              Son los {pendientes.turnos.length} más recientes. Al marcarlos aparecen los anteriores.
            </p>
          )}
        </section>
      )}
      {paraLlamar.length > 0 && (
        <section className="costado__tarjeta" aria-labelledby="costado-para-llamar">
          <h2 id="costado-para-llamar" className="costado__titulo">Para llamar</h2>
          {paraLlamar.map((turno) => (
            <div key={turno.id} className="costado__llamado">
              <p className="costado__texto">
                A {turno.clienteNombre ?? 'un cliente'} ({turno.inicio.slice(11, 16)}) no le llegó un mensaje.
              </p>
              {turno.clienteTelefono && (
                <a className="btn btn-peligro" href={`tel:${turno.clienteTelefono}`}>
                  <IconoLlamar />Llamar a {turno.clienteNombre ?? turno.clienteTelefono}
                </a>
              )}
            </div>
          ))}
        </section>
      )}
    </aside>
  )
}

// "Hoy 10:30" o "mar 29/12, 17:30"
function cuando(turno: TurnoSinMarcar, ahora: string): string {
  const [fecha, hora] = turno.inicio.split('T')
  return fecha === ahora.slice(0, 10) ? `Hoy ${hora}` : `${nombreCortoDelDia(fecha)} ${fechaCorta(fecha)}, ${hora}`
}

export default CostadoDeLaAgenda
