import { useState, type FormEvent } from 'react'

import { guardarComision } from '../../api/dashboard'
import type { RendimientoProfesional } from '../../api/tipos'
import { formatearPorcentaje, formatearPrecio } from '../../formato'
import { useSesion } from '../sesion'

type Props = {
  profesionales: RendimientoProfesional[]
  // Después de cambiar una comisión: hay que volver a pedir los números.
  alGuardar: () => void
}

// Cuánto trabajó y facturó cada profesional, y cuánto le toca. El porcentaje se edita acá mismo.
function TablaProfesionales({ profesionales, alGuardar }: Props) {
  const [editando, setEditando] = useState<string | null>(null)
  const facturado = profesionales.reduce((suma, p) => suma + p.facturado, 0)
  const comisiones = profesionales.reduce((suma, p) => suma + (p.comision ?? 0), 0)

  return (
    <section className="dash-bloque" aria-labelledby="dash-profesionales">
      <h2 id="dash-profesionales" className="dash-bloque__titulo">Rendimiento por profesional</h2>
      <div className="dash-tabla__marco">
        <table className="dash-tabla">
          <thead>
            <tr>
              <th scope="col">Profesional</th>
              <th scope="col">Turnos realizados</th>
              <th scope="col">No vinieron</th>
              <th scope="col">Total facturado</th>
              <th scope="col">Comisión</th>
              <th scope="col">A pagar</th>
            </tr>
          </thead>
          <tbody>
            {profesionales.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.nombre}{!p.activo && <> <span className="admin__etiqueta">Dado de baja</span></>}</th>
                <td>{p.realizados}</td>
                <td>{p.ausentes}</td>
                <td>{formatearPrecio(p.facturado)}</td>
                <td>
                  {editando === p.id ? (
                    <EditorDeComision profesional={p} alCancelar={() => setEditando(null)}
                      alGuardar={() => { setEditando(null); alGuardar() }} />
                  ) : (
                    <button type="button" className="dash-comision" onClick={() => setEditando(p.id)}
                      aria-label={`Cambiar la comisión de ${p.nombre}`}>
                      {p.comisionPct === null ? 'Sin definir' : formatearPorcentaje(p.comisionPct)}
                    </button>
                  )}
                </td>
                <td>{p.comision === null ? '—' : formatearPrecio(p.comision)}</td>
              </tr>
            ))}
          </tbody>
          {profesionales.length > 1 && (
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{profesionales.reduce((suma, p) => suma + p.realizados, 0)}</td>
                <td>{profesionales.reduce((suma, p) => suma + p.ausentes, 0)}</td>
                <td>{formatearPrecio(facturado)}</td>
                <td />
                <td>{formatearPrecio(comisiones)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="admin__detalle">
        Tocá el porcentaje para cambiarlo. Vale para los turnos que marques como "vino" desde ese momento; los que ya
        tenían una comisión la conservan. La primera que definas se aplica también a los ya marcados sin comisión.
      </p>
    </section>
  )
}

type EditorProps = {
  profesional: RendimientoProfesional
  alGuardar: () => void
  alCancelar: () => void
}

function EditorDeComision({ profesional, alGuardar, alCancelar }: EditorProps) {
  const { sesionPerdida } = useSesion()
  const [valor, setValor] = useState(profesional.comisionPct === null ? '' : String(profesional.comisionPct).replace('.', ','))
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const limpio = valor.trim().replace(',', '.')
    if (!/^(\d{1,3}(\.\d{1,2})?)?$/.test(limpio) || Number(limpio) > 100) {
      setError('Poné un número de 0 a 100.')
      return
    }
    setEnviando(true)
    const resultado = await guardarComision(profesional.id, limpio === '' ? null : Number(limpio))
    setEnviando(false)
    if (resultado.estado === 'ok') {
      alGuardar()
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setError(resultado.estado === 'validacion' ? Object.values(resultado.errores)[0] ?? resultado.mensaje : 'No pudimos guardar. Probá de nuevo.')
    }
  }

  return (
    <form className="dash-editor" onSubmit={guardar} noValidate>
      <input type="text" inputMode="decimal" className="admin__select" value={valor} autoFocus
        aria-label={`Comisión de ${profesional.nombre}, en porcentaje`} aria-invalid={error !== null}
        onChange={(e) => setValor(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && alCancelar()} />
      <span aria-hidden="true">%</span>
      <button type="submit" className="btn btn-primary" disabled={enviando}>Guardar</button>
      <button type="button" className="btn btn-secondary" onClick={alCancelar}>Cancelar</button>
      {profesional.comisionPct === null && (
        <p className="dash-editor__nota">Revisalo bien: también se copia a los turnos ya marcados sin comisión, y ahí no cambia más.</p>
      )}
      {error && <p className="dash-error" role="alert">{error}</p>}
    </form>
  )
}

export default TablaProfesionales
