import { useRef, useState, type DragEvent } from 'react'

import { borrarTrabajo, duplicarTrabajo, editarTrabajo, ordenarTrabajos, pedidoDe } from '../../api/lookbook'
import type { ResultadoGuardar } from '../../api/panel'
import type { TrabajoAdmin } from '../../api/tipos'
import { useSesion } from '../sesion'
import Confirmacion from './Confirmacion'
import { moverEnLaLista } from './edicion'
import FormularioTrabajo from './FormularioTrabajo'
import type { DatosDelLookbook } from './PaginaLookbook'

type Props = {
  datos: DatosDelLookbook
  cambiar: (cambios: Partial<DatosDelLookbook>) => void
  recargarCategorias: () => Promise<void>
}

// HU-44: los trabajos de la revista, en su orden. Se reordenan arrastrando o con las flechas (teclado y celular).
function SeccionTrabajos({ datos, cambiar, recargarCategorias }: Props) {
  const { sesionPerdida } = useSesion()
  const { trabajos, revista } = datos
  const [editando, setEditando] = useState<TrabajoAdmin | 'nuevo' | null>(null)
  const [borrando, setBorrando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // El que se arrastra: en una ref para que el drop lo lea aunque React todavía no haya vuelto a dibujar; el estado
  // es solo para atenuarlo en la lista.
  const desde = useRef<number | null>(null)
  const [arrastrado, setArrastrado] = useState<number | null>(null)
  const lleno = trabajos.length >= revista.limites.maxTrabajos

  function avisar(resultado: ResultadoGuardar<unknown>) {
    if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else if (resultado.estado === 'validacion') {
      setAviso(Object.values(resultado.errores)[0] ?? resultado.mensaje)
    } else if (resultado.estado === 'sin-permiso') {
      setAviso('Solo el admin del local puede cambiar el Lookbook.')
    } else if (resultado.estado === 'error') {
      setAviso(resultado.mensaje ?? 'No pudimos guardar el cambio. Probá de nuevo.')
    }
  }

  function reemplazar(trabajo: TrabajoAdmin) {
    cambiar({ trabajos: trabajos.map((t) => (t.id === trabajo.id ? trabajo : t)) })
  }

  async function reordenar(desde: number, hasta: number) {
    if (desde === hasta || hasta < 0 || hasta >= trabajos.length) {
      return
    }
    setAviso(null)
    const nuevos = moverEnLaLista(trabajos, desde, hasta)
    // Se ve en el acto; si la API no lo acepta, vuelve como estaba.
    cambiar({ trabajos: nuevos })
    const resultado = await ordenarTrabajos(nuevos.map((t) => t.id))
    if (resultado.estado === 'ok') {
      cambiar({ trabajos: resultado.datos })
    } else {
      cambiar({ trabajos })
      avisar(resultado)
    }
  }

  // Publicar, ocultar o destacar es guardar el trabajo con ese dato cambiado. Publicar sin foto principal lo frena la API.
  async function alternar(trabajo: TrabajoAdmin, dato: 'publicado' | 'destacado') {
    setAviso(null)
    const resultado = await editarTrabajo(trabajo.id, { ...pedidoDe(trabajo), [dato]: !trabajo[dato] })
    if (resultado.estado === 'ok') {
      reemplazar(resultado.datos)
    } else {
      avisar(resultado)
    }
  }

  async function duplicar(trabajo: TrabajoAdmin) {
    setAviso(null)
    const resultado = await duplicarTrabajo(trabajo.id)
    if (resultado.estado === 'ok') {
      cambiar({ trabajos: [...trabajos, resultado.datos] })
      await recargarCategorias()
    } else {
      avisar(resultado)
    }
  }

  async function borrar(trabajo: TrabajoAdmin) {
    setAviso(null)
    setBorrando(null)
    const resultado = await borrarTrabajo(trabajo.id)
    if (resultado.estado === 'ok') {
      cambiar({ trabajos: trabajos.filter((t) => t.id !== trabajo.id) })
      await recargarCategorias()
    } else {
      avisar(resultado)
    }
  }

  async function guardado(trabajo: TrabajoAdmin) {
    const existe = trabajos.some((t) => t.id === trabajo.id)
    cambiar({ trabajos: existe ? trabajos.map((t) => (t.id === trabajo.id ? trabajo : t)) : [...trabajos, trabajo] })
    setEditando(null)
    await recargarCategorias()
  }

  function empezarAArrastrar(evento: DragEvent, indice: number, trabajo: TrabajoAdmin) {
    desde.current = indice
    setArrastrado(indice)
    evento.dataTransfer.effectAllowed = 'move'
    // Sin un dato, Firefox no empieza el arrastre.
    evento.dataTransfer.setData('text/plain', trabajo.nombre)
  }

  function soltar(evento: DragEvent, indice: number) {
    evento.preventDefault()
    if (desde.current !== null) {
      void reordenar(desde.current, indice)
    }
    terminarDeArrastrar()
  }

  function terminarDeArrastrar() {
    desde.current = null
    setArrastrado(null)
  }

  if (editando !== null) {
    return (
      <FormularioTrabajo
        trabajo={editando === 'nuevo' ? null : editando}
        datos={datos}
        alGuardar={guardado}
        alCancelar={() => setEditando(null)}
      />
    )
  }

  const categoriaDe = (trabajo: TrabajoAdmin) => datos.categorias.find((c) => c.id === trabajo.categoriaId)?.nombre

  return (
    <div className="lookbook-admin__seccion">
      <div className="admin__barra">
        <p className="panel__texto">
          {trabajos.length} de {revista.limites.maxTrabajos} trabajos. La revista muestra los publicados, en este orden.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => setEditando('nuevo')} disabled={lleno}>
          Nuevo trabajo
        </button>
      </div>
      {lleno && (
        <p className="panel__texto">Llegaste al máximo de trabajos. Borrá uno para cargar otro.</p>
      )}
      {aviso && <p className="reserva__aviso" role="alert">{aviso}</p>}

      {trabajos.length === 0 ? (
        <p className="panel__texto">Todavía no hay trabajos. Cargá el primero con sus fotos.</p>
      ) : (
        <ol className="admin__lista" aria-label="Trabajos">
          {trabajos.map((trabajo, indice) => {
            const principal = trabajo.fotos.find((f) => f.papel === 'principal') ?? trabajo.fotos[0]
            return (
              <li
                key={trabajo.id}
                className={`admin__item lookbook-admin__trabajo${trabajo.publicado ? '' : ' admin__item--oculto'}${arrastrado === indice ? ' lookbook-admin__trabajo--arrastrado' : ''}`}
                draggable={borrando !== trabajo.id}
                onDragStart={(e) => empezarAArrastrar(e, indice, trabajo)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => soltar(e, indice)}
                onDragEnd={terminarDeArrastrar}
              >
                {borrando === trabajo.id ? (
                  <Confirmacion
                    pregunta={`¿Borrar "${trabajo.nombre}" y sus fotos?`}
                    si="Sí, borrar" no="No"
                    alConfirmar={() => borrar(trabajo)} alCancelar={() => setBorrando(null)} />
                ) : (
                  <>
                    <span className="lookbook-admin__asa" aria-hidden="true" title="Arrastrá para cambiar el orden">⠿</span>
                    {principal
                      ? <img className="lookbook-admin__miniatura" src={principal.url} alt="" draggable={false} />
                      : <span className="lookbook-admin__miniatura lookbook-admin__miniatura--vacia" aria-hidden="true" />}
                    <div className="admin__datos">
                      <span className="admin__nombre">{trabajo.nombre}</span>
                      <span className="admin__detalle">
                        {[categoriaDe(trabajo), trabajo.fotos.length === 1 ? '1 foto' : `${trabajo.fotos.length} fotos`]
                          .filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    <span className="admin__etiqueta">{trabajo.publicado ? 'Publicado' : 'Oculto'}</span>
                    {trabajo.destacado && <span className="admin__etiqueta">Destacado</span>}
                    {trabajo.demo && <span className="admin__etiqueta">Demo</span>}
                    <div className="admin__acciones lookbook-admin__acciones">
                      <button type="button" className="btn btn-secondary admin__flecha" aria-label={`Subir ${trabajo.nombre}`}
                        disabled={indice === 0} onClick={() => reordenar(indice, indice - 1)}>↑</button>
                      <button type="button" className="btn btn-secondary admin__flecha" aria-label={`Bajar ${trabajo.nombre}`}
                        disabled={indice === trabajos.length - 1} onClick={() => reordenar(indice, indice + 1)}>↓</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setEditando(trabajo)}
                        aria-label={`Editar ${trabajo.nombre}`}>Editar</button>
                      <button type="button" className="btn btn-secondary" onClick={() => alternar(trabajo, 'publicado')}
                        aria-label={`${trabajo.publicado ? 'Ocultar' : 'Publicar'} ${trabajo.nombre}`}>
                        {trabajo.publicado ? 'Ocultar' : 'Publicar'}
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => alternar(trabajo, 'destacado')}
                        aria-pressed={trabajo.destacado} aria-label={`Destacar ${trabajo.nombre}`}>
                        Destacar
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => duplicar(trabajo)} disabled={lleno}
                        aria-label={`Duplicar ${trabajo.nombre}`}>Duplicar</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setBorrando(trabajo.id)}
                        aria-label={`Borrar ${trabajo.nombre}`}>Borrar</button>
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export default SeccionTrabajos
