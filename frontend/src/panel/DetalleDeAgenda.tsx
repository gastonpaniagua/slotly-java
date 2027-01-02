import { useState } from 'react'

import type { TurnoDeAgenda } from '../api/tipos'
import { algunMensajeFallo, textoDelEstado, textoDeLosMensajes } from './agenda'
import FormularioMover from './FormularioMover'
import { situacionDe } from './grilla'
import { IconoCerrar, IconoLlamar, IconoVino } from './IconosDelPanel'

// Lo que se puede hacer con un turno o un bloqueo. Cada una devuelve el error para mostrar, o null si salió bien (ahí la
// agenda cierra el detalle y se vuelve a pedir).
export type AccionesDeAgenda = {
  asistencia: (turno: { id: string; clienteNombre: string | null }, vino: boolean) => Promise<string | null>
  cancelarTurno: (id: string) => Promise<string | null>
  quitarBloqueo: (id: string) => Promise<string | null>
  movido: () => void
}

type Props = {
  turno: TurnoDeAgenda
  profesional: string
  ahora: string
  acciones: AccionesDeAgenda
}

const FORMAS_DE_PAGO: Record<string, string> = { efectivo: 'Efectivo', transferencia: 'Transferencia' }

// El detalle de lo que se tocó en la agenda, con todo lo que se puede hacer sin salir de ella (HU-59 CA3).
function DetalleDeAgenda({ turno, profesional, ahora, acciones }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const esBloqueo = turno.tipo === 'bloqueo'
  const situacion = situacionDe(turno, ahora)
  // HU-30 CA1 y CA2: recién cuando empezó. La hora avanza con la agenda abierta, por eso no alcanza con yaEmpezo.
  const sePuedeMarcar = situacion === 'ahora' || situacion === 'sin-marcar' || (turno.estado === 'confirmado' && !esBloqueo && turno.yaEmpezo)

  async function hacer(accion: Promise<string | null>) {
    setEnviando(true)
    setError(null)
    const mensaje = await accion
    setEnviando(false)
    setError(mensaje)
  }

  const datos: [string, string | null][] = [
    ['Servicio', turno.servicios.join(' + ') || null],
    ['Con', profesional],
    ['Teléfono', turno.clienteTelefono],
    ['Pago', turno.formaPago && (FORMAS_DE_PAGO[turno.formaPago] ?? turno.formaPago)],
    ['Estado', esBloqueo ? null : situacion === 'sin-marcar' ? 'Sin marcar' : textoDelEstado(turno.estado)],
    ['Mensajes', turno.mensajes.length > 0 ? textoDeLosMensajes(turno.mensajes) : null],
    ['Nota', turno.nota],
    ['Motivo', turno.motivo],
  ]
  return (
    <div className="detalle">
      {error && <p className="campo__error" role="alert">{error}</p>}
      {sePuedeMarcar && (
        <div className="destacado">
          <p className="destacado__titulo">¿Vino?</p>
          <div className="destacado__acciones">
            <button type="button" className="destacado__boton destacado__boton--lleno" disabled={enviando}
              onClick={() => hacer(acciones.asistencia(turno, true))}><IconoVino />Vino</button>
            <button type="button" className="destacado__boton" disabled={enviando}
              onClick={() => hacer(acciones.asistencia(turno, false))}>No vino</button>
          </div>
        </div>
      )}
      <dl className="detalle__datos">
        {datos.map(([nombre, valor]) => valor && (
          <div key={nombre} className="detalle__dato"><dt>{nombre}</dt><dd>{valor}</dd></div>
        ))}
      </dl>
      {/* HU-39 CA2 */}
      {algunMensajeFallo(turno.mensajes) && <p className="campo__error">No le llegó un mensaje: llamalo.</p>}
      {turno.clienteTelefono && (
        <a className="btn detalle__llamar" href={`tel:${turno.clienteTelefono}`}><IconoLlamar />Llamar</a>
      )}
      {/* HU-30 CA3: una marca equivocada se corrige el día del turno o el día en que se marcó: lo dice la API. */}
      {turno.corregible && (
        <button type="button" className="btn btn-secondary" disabled={enviando}
          onClick={() => hacer(acciones.asistencia(turno, turno.estado === 'ausente'))}>
          {turno.estado === 'completado' ? 'Corregir: no vino' : 'Corregir: vino'}
        </button>
      )}
      {!esBloqueo && turno.estado === 'confirmado' && <FormularioMover turno={turno} alGuardar={acciones.movido} />}

      {/* HU-29 CA3 y HU-27 CA4: cancelar y quitar piden un "sí", para no hacerlo con un toque sin querer. */}
      {(esBloqueo || turno.estado === 'confirmado') && (
        <div className="lateral__pie">
          {confirmando ? (
            <>
              <p className="detalle__pregunta">{esBloqueo ? '¿Quitar el bloqueo?' : '¿Cancelar el turno?'}</p>
              <button type="button" className="btn btn-peligro" disabled={enviando}
                onClick={() => hacer(esBloqueo ? acciones.quitarBloqueo(turno.id) : acciones.cancelarTurno(turno.id))}>
                {esBloqueo ? 'Sí, quitar' : 'Sí, cancelar'}
              </button>
              <button type="button" className="btn btn-secondary" disabled={enviando} onClick={() => setConfirmando(false)}>No</button>
            </>
          ) : (
            <button type="button" className="btn btn-peligro" onClick={() => setConfirmando(true)}>
              {esBloqueo ? <><IconoCerrar />Quitar el bloqueo</> : 'Cancelar el turno'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default DetalleDeAgenda
