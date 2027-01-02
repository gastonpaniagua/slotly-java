import { useState, type FormEvent } from 'react'

import { crearTurnoManual } from '../api/agenda'
import type { ProfesionalDeAgenda, ServicioPublico } from '../api/tipos'
import { formatearDuracion } from '../formato'
import { useSesion } from './sesion'

type Props = {
  // Lo que se tocó en la agenda: el día, la hora y de quién es. Los tres se pueden cambiar acá.
  fecha: string
  hora: string
  profesional: ProfesionalDeAgenda
  profesionales: ProfesionalDeAgenda[]
  servicios: ServicioPublico[]
  alGuardar: () => void
  alCancelar: () => void
}

// HU-28: cargar en dos toques un turno para quien llama o entra sin reserva. Solo el nombre es obligatorio
// (y la hora y un servicio); el teléfono, si lo deja, une el turno a ese cliente.
function FormularioTurnoManual(props: Props) {
  const { profesionales, servicios, alGuardar, alCancelar } = props
  const { usuario, sesionPerdida } = useSesion()
  const [profesional, setProfesional] = useState(props.profesional)
  const [fecha, setFecha] = useState(props.fecha)
  const [hora, setHora] = useState(props.hora)
  const [elegidos, setElegidos] = useState<string[]>([])
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function alternar(id: string) {
    setElegidos((actuales) => (actuales.includes(id) ? actuales.filter((s) => s !== id) : [...actuales, id]))
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErrores({})
    setAviso(null)
    const resultado = await crearTurnoManual({
      // El admin carga en la agenda que eligió; el profesional, siempre en la suya.
      profesional: usuario.rol === 'admin' ? profesional.id : null,
      fecha,
      hora,
      servicioIds: elegidos,
      clienteNombre: nombre,
      clienteTelefono: telefono.trim() === '' ? null : telefono,
    })
    setEnviando(false)
    if (resultado.estado === 'ok') {
      alGuardar()
    } else if (resultado.estado === 'validacion') {
      setErrores(resultado.errores)
      setAviso(Object.keys(resultado.errores).length === 0 ? resultado.mensaje : null)
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      // CA2: se pisa con otro turno o un bloqueo.
      setAviso(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos guardar el turno.')
    }
  }

  const titulo = `Nuevo turno con ${profesional.nombre}`
  return (
    <form className="formulario admin__formulario" onSubmit={guardar} noValidate aria-label={titulo}>
      {profesionales.length > 1 && (
        <div className="campo">
          <span id="manual-con-quien" className="campo__etiqueta">Con quién</span>
          <div className="agenda__vistas agenda__vistas--varias" role="group" aria-labelledby="manual-con-quien">
            {profesionales.map((p) => (
              <button key={p.id} type="button" className="agenda__vista" aria-pressed={p.id === profesional.id}
                onClick={() => setProfesional(p)}>{p.nombre}</button>
            ))}
          </div>
        </div>
      )}
      <div className="admin__fila">
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="manual-fecha">Día</label>
          <input id="manual-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          {errores.fecha && <p className="campo__error">{errores.fecha}</p>}
        </div>
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="manual-hora">Hora</label>
          <input id="manual-hora" type="time" step={300} value={hora} onChange={(e) => setHora(e.target.value)} />
          {errores.hora && <p className="campo__error">{errores.hora}</p>}
        </div>
      </div>
      <fieldset className="campo">
        <legend className="campo__etiqueta">Servicios</legend>
        {servicios.map((servicio) => (
          <label key={servicio.id} className="admin__opcion">
            <input type="checkbox" checked={elegidos.includes(servicio.id)} onChange={() => alternar(servicio.id)} />
            <span>{servicio.nombre}</span>
            <span className="admin__detalle">{formatearDuracion(servicio.duracionMin)}</span>
          </label>
        ))}
        {errores.servicioIds && <p className="campo__error">{errores.servicioIds}</p>}
      </fieldset>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="manual-nombre">Nombre del cliente</label>
        <input id="manual-nombre" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
          aria-invalid={Boolean(errores.clienteNombre)} />
        {errores.clienteNombre && <p className="campo__error">{errores.clienteNombre}</p>}
      </div>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="manual-telefono">Celular</label>
        <input id="manual-telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)}
          aria-invalid={Boolean(errores.clienteTelefono)} />
        {errores.clienteTelefono ? <p className="campo__error">{errores.clienteTelefono}</p>
          : <p className="campo__ayuda">Opcional.</p>}
      </div>
      {aviso && <p className="campo__error" role="alert">{aviso}</p>}
      <div className="turno__acciones">
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar turno'}</button>
        <button type="button" className="btn btn-secondary" onClick={alCancelar} disabled={enviando}>Cancelar</button>
      </div>
    </form>
  )
}

export default FormularioTurnoManual
