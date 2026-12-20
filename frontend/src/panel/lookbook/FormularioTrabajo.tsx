import { useState, type FormEvent } from 'react'

import { subirImagen } from '../../api/admin'
import { crearTrabajo, editarTrabajo } from '../../api/lookbook'
import type { TrabajoAdmin, TrabajoPedido } from '../../api/tipos'
import { useSesion } from '../sesion'
import EditorDeFotos from './EditorDeFotos'
import { fotoGuardada, type FotoEnEdicion } from './edicion'
import type { DatosDelLookbook } from './PaginaLookbook'

type Props = {
  trabajo: TrabajoAdmin | null
  datos: DatosDelLookbook
  alGuardar: (trabajo: TrabajoAdmin) => void
  alCancelar: () => void
}

type Formulario = {
  nombre: string
  descripcion: string
  categoriaId: string
  profesionalId: string
  servicioId: string
  composicion: TrabajoAdmin['composicion']
  publicado: boolean
  destacado: boolean
}

const COMPOSICIONES: { valor: TrabajoAdmin['composicion']; nombre: string }[] = [
  { valor: 'automatica', nombre: 'Automática (según las fotos)' },
  { valor: 'completa', nombre: 'Foto completa, con el texto encima' },
  { valor: 'superior', nombre: 'Foto arriba y texto abajo' },
  { valor: 'detalles', nombre: 'Foto grande y detalles' },
  { valor: 'antes_despues', nombre: 'Antes y después' },
]

function formularioDe(trabajo: TrabajoAdmin | null): Formulario {
  return {
    nombre: trabajo?.nombre ?? '',
    descripcion: trabajo?.descripcion ?? '',
    categoriaId: trabajo?.categoriaId ?? '',
    profesionalId: trabajo?.profesionalId ?? '',
    servicioId: trabajo?.servicioId ?? '',
    composicion: trabajo?.composicion ?? 'automatica',
    // Uno nuevo se publica de una: si no tiene foto principal, la API avisa.
    publicado: trabajo?.publicado ?? true,
    destacado: trabajo?.destacado ?? false,
  }
}

// HU-44 CA1 y HU-45: alta y edición de un trabajo con sus fotos. Las fotos nuevas se suben recién al guardar.
function FormularioTrabajo({ trabajo, datos, alGuardar, alCancelar }: Props) {
  const { sesionPerdida } = useSesion()
  const [formulario, setFormulario] = useState<Formulario>(() => formularioDe(trabajo))
  const [fotos, setFotos] = useState<FotoEnEdicion[]>(() => (trabajo?.fotos ?? []).map(fotoGuardada))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<string | null>(null)
  const titulo = trabajo ? `Editar ${trabajo.nombre}` : 'Nuevo trabajo'

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }))
  }

  // Sube las fotos que todavía no están en la API. Si una falla, las que ya subieron quedan marcadas: al volver a
  // guardar no se suben de nuevo.
  async function subirFotosNuevas(): Promise<FotoEnEdicion[] | null> {
    let actuales = fotos
    const pendientes = actuales.filter((foto) => foto.archivo !== null)
    for (const [i, pendiente] of pendientes.entries()) {
      setProgreso(`Subiendo foto ${i + 1} de ${pendientes.length}…`)
      const resultado = await subirImagen(pendiente.archivo!)
      if (resultado.estado !== 'ok') {
        if (resultado.estado === 'sin-sesion') {
          sesionPerdida()
        }
        setErrores({ fotos: resultado.estado === 'validacion' ? resultado.mensaje : 'No pudimos subir una foto. Probá de nuevo.' })
        return null
      }
      actuales = actuales.map((foto) => (foto.clave === pendiente.clave
        ? { ...foto, url: resultado.datos.url, archivo: null }
        : foto))
      setFotos(actuales)
    }
    return actuales
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setAviso(null)
    setErrores({})
    const subidas = await subirFotosNuevas()
    if (subidas === null) {
      setProgreso(null)
      return
    }
    setProgreso('Guardando…')
    const pedido: TrabajoPedido = {
      nombre: formulario.nombre,
      descripcion: formulario.descripcion.trim() === '' ? null : formulario.descripcion,
      categoriaId: formulario.categoriaId || null,
      profesionalId: formulario.profesionalId || null,
      servicioId: formulario.servicioId || null,
      composicion: formulario.composicion,
      publicado: formulario.publicado,
      destacado: formulario.destacado,
      fotos: subidas.map((foto) => ({
        url: foto.url!,
        papel: foto.papel,
        encuadreX: foto.encuadreX,
        encuadreY: foto.encuadreY,
        textoAlternativo: foto.textoAlternativo.trim() === '' ? null : foto.textoAlternativo.trim(),
      })),
    }
    const resultado = trabajo ? await editarTrabajo(trabajo.id, pedido) : await crearTrabajo(pedido)
    setProgreso(null)
    if (resultado.estado === 'ok') {
      alGuardar(resultado.datos)
    } else if (resultado.estado === 'validacion') {
      // Los errores de cada foto (fotos[0].textoAlternativo) van juntos, debajo de las fotos.
      const porCampo: Record<string, string> = {}
      for (const [campo, mensaje] of Object.entries(resultado.errores)) {
        porCampo[campo.startsWith('fotos') ? 'fotos' : campo] = mensaje
      }
      setErrores(porCampo)
      setAviso('Revisá los datos marcados.')
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else if (resultado.estado === 'error') {
      // LIMITE_ALCANZADO o algo que ya no es del local (por ejemplo, un servicio borrado en otra pestaña).
      setAviso(resultado.mensaje ?? 'No pudimos guardar el trabajo. Probá de nuevo.')
    } else {
      setAviso('Solo el admin del local puede cambiar el Lookbook.')
    }
  }

  const ocupado = progreso !== null
  const servicios = datos.servicios.filter((s) => s.activo || s.id === formulario.servicioId)
  const profesionales = datos.profesionales.filter((p) => p.activo || p.id === formulario.profesionalId)

  function error(campo: string) {
    return errores[campo] ? <p id={`error-trabajo-${campo}`} className="campo__error">{errores[campo]}</p> : null
  }

  return (
    <form className="formulario admin__formulario lookbook-admin__formulario" onSubmit={guardar} noValidate aria-label={titulo}>
      <h2 className="mis-turnos__titulo">{titulo}</h2>
      {trabajo?.demo && (
        <p className="panel__texto">Es un trabajo de la demo: sus fotos son ilustrativas y en la revista lo dice.</p>
      )}

      <div className="campo">
        <label className="campo__etiqueta" htmlFor="trabajo-nombre">Nombre</label>
        <input id="trabajo-nombre" type="text" value={formulario.nombre} maxLength={60} placeholder="Mid fade texturizado"
          onChange={(e) => cambiar('nombre', e.target.value)} aria-invalid={Boolean(errores.nombre)}
          aria-describedby={errores.nombre ? 'error-trabajo-nombre' : undefined} />
        {error('nombre')}
      </div>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="trabajo-descripcion">Descripción</label>
        <textarea id="trabajo-descripcion" value={formulario.descripcion} maxLength={280}
          onChange={(e) => cambiar('descripcion', e.target.value)} aria-invalid={Boolean(errores.descripcion)} />
        {errores.descripcion ? error('descripcion') : (
          <p className="campo__ayuda">
            Opcional. En la revista se ven las primeras dos líneas (unos 90 caracteres); lo demás queda cortado con
            «…». {formulario.descripcion.length} de 280.
          </p>
        )}
      </div>

      <div className="admin__fila">
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="trabajo-categoria">Categoría</label>
          <select id="trabajo-categoria" className="admin__select" value={formulario.categoriaId}
            onChange={(e) => cambiar('categoriaId', e.target.value)}>
            <option value="">Sin categoría</option>
            {datos.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="trabajo-profesional">Lo hizo</label>
          <select id="trabajo-profesional" className="admin__select" value={formulario.profesionalId}
            onChange={(e) => cambiar('profesionalId', e.target.value)}>
            <option value="">Nadie en particular</option>
            {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
      </div>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="trabajo-servicio">Servicio para reservarlo</label>
        <select id="trabajo-servicio" className="admin__select" value={formulario.servicioId}
          onChange={(e) => cambiar('servicioId', e.target.value)}>
          <option value="">Ninguno (el cliente elige)</option>
          {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
        <p className="campo__ayuda">"Quiero este corte" entra a la reserva con este servicio elegido.</p>
      </div>

      <EditorDeFotos fotos={fotos} cambiar={setFotos} maximo={datos.revista.limites.maxFotosPorTrabajo}
        error={errores.fotos} deshabilitado={ocupado} />

      <div className="campo">
        <label className="campo__etiqueta" htmlFor="trabajo-composicion">Cómo se arma la página</label>
        <select id="trabajo-composicion" className="admin__select" value={formulario.composicion}
          onChange={(e) => cambiar('composicion', e.target.value as Formulario['composicion'])}
          aria-invalid={Boolean(errores.composicion)}>
          {COMPOSICIONES.map((c) => <option key={c.valor} value={c.valor}>{c.nombre}</option>)}
        </select>
        {error('composicion')}
      </div>

      <label className="admin__opcion">
        <input type="checkbox" checked={formulario.publicado} onChange={(e) => cambiar('publicado', e.target.checked)} />
        Publicado: se ve en la revista
      </label>
      <label className="admin__opcion">
        <input type="checkbox" checked={formulario.destacado} onChange={(e) => cambiar('destacado', e.target.checked)} />
        Destacado: lleva la marca y puede ir en la portada
      </label>

      {progreso && <p className="panel__texto" role="status">{progreso}</p>}
      {aviso && <p className="campo__error" role="alert">{aviso}</p>}
      <div className="turno__acciones">
        <button type="submit" className="btn btn-primary" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="btn btn-secondary" onClick={alCancelar} disabled={ocupado}>Cancelar</button>
      </div>
    </form>
  )
}

export default FormularioTrabajo
