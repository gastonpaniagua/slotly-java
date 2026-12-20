import { useState, type FormEvent } from 'react'

import { agregarCategoriasDeEjemplo, borrarCategoria, crearCategoria, renombrarCategoria } from '../../api/lookbook'
import type { ResultadoGuardar } from '../../api/panel'
import type { CategoriaAdmin } from '../../api/tipos'
import { useSesion } from '../sesion'
import Confirmacion from './Confirmacion'
import type { DatosDelLookbook } from './PaginaLookbook'

type Props = {
  datos: DatosDelLookbook
  cambiar: (cambios: Partial<DatosDelLookbook>) => void
}

// HU-44 CA2: las categorías de los trabajos. Borrar una deja sus trabajos sin categoría. Las de ejemplo se suman
// solo con el botón.
function SeccionCategorias({ datos, cambiar }: Props) {
  const { sesionPerdida } = useSesion()
  const { categorias, revista } = datos
  const [nueva, setNueva] = useState('')
  const [errorNueva, setErrorNueva] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [editando, setEditando] = useState<{ id: string; nombre: string; error?: string } | null>(null)
  const [borrando, setBorrando] = useState<string | null>(null)
  const lleno = categorias.length >= revista.limites.maxCategorias

  // Un error que no es de un campo: sin sesión, al login; si no, el mensaje de la API (por ejemplo, el límite).
  function avisar(resultado: ResultadoGuardar<unknown>) {
    if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else if (resultado.estado === 'error') {
      setAviso(resultado.mensaje ?? 'No pudimos guardar el cambio. Probá de nuevo.')
    } else if (resultado.estado === 'sin-permiso') {
      setAviso('Solo el admin del local puede cambiar el Lookbook.')
    }
  }

  async function agregar(evento: FormEvent) {
    evento.preventDefault()
    setAviso(null)
    const resultado = await crearCategoria(nueva)
    if (resultado.estado === 'ok') {
      cambiar({ categorias: [...categorias, resultado.datos] })
      setNueva('')
      setErrorNueva(null)
    } else if (resultado.estado === 'validacion') {
      setErrorNueva(resultado.errores.nombre ?? resultado.mensaje)
    } else {
      avisar(resultado)
    }
  }

  async function guardarNombre(evento: FormEvent) {
    evento.preventDefault()
    if (editando === null) {
      return
    }
    const resultado = await renombrarCategoria(editando.id, editando.nombre)
    if (resultado.estado === 'ok') {
      cambiar({ categorias: categorias.map((c) => (c.id === resultado.datos.id ? resultado.datos : c)) })
      setEditando(null)
    } else if (resultado.estado === 'validacion') {
      setEditando({ ...editando, error: resultado.errores.nombre ?? resultado.mensaje })
    } else {
      avisar(resultado)
    }
  }

  async function borrar(categoria: CategoriaAdmin) {
    setAviso(null)
    setBorrando(null)
    const resultado = await borrarCategoria(categoria.id)
    if (resultado.estado === 'ok') {
      cambiar({
        categorias: categorias.filter((c) => c.id !== categoria.id),
        trabajos: datos.trabajos.map((t) => (t.categoriaId === categoria.id ? { ...t, categoriaId: null } : t)),
      })
    } else {
      avisar(resultado)
    }
  }

  async function sumarEjemplos() {
    setAviso(null)
    const resultado = await agregarCategoriasDeEjemplo()
    if (resultado.estado === 'ok') {
      cambiar({ categorias: resultado.datos })
    } else {
      avisar(resultado)
    }
  }

  return (
    <div className="lookbook-admin__seccion">
      <div className="admin__barra">
        <p className="panel__texto">
          {categorias.length} de {revista.limites.maxCategorias} categorías. Sirven para ordenar y se ven en cada página.
        </p>
        <button type="button" className="btn btn-secondary" onClick={sumarEjemplos} disabled={lleno}>
          Agregar las de ejemplo
        </button>
      </div>
      {aviso && <p className="reserva__aviso" role="alert">{aviso}</p>}

      <form className="formulario admin__formulario lookbook-admin__nueva" onSubmit={agregar} noValidate
        aria-label="Agregar una categoría">
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="categoria-nueva">Nueva categoría</label>
          <input id="categoria-nueva" type="text" value={nueva} maxLength={40} placeholder="Mullet"
            onChange={(e) => setNueva(e.target.value)} aria-invalid={errorNueva !== null}
            aria-describedby={errorNueva ? 'error-categoria-nueva' : undefined} />
          {errorNueva && <p id="error-categoria-nueva" className="campo__error">{errorNueva}</p>}
        </div>
        <button type="submit" className="btn btn-primary" disabled={lleno}>Agregar</button>
      </form>

      {categorias.length === 0 ? (
        <p className="panel__texto">Todavía no hay categorías.</p>
      ) : (
        <ul className="admin__lista" aria-label="Categorías">
          {categorias.map((categoria) => (
            <li key={categoria.id} className="admin__item">
              {borrando === categoria.id ? (
                <Confirmacion
                  pregunta={categoria.trabajos > 0
                    ? `¿Borrar "${categoria.nombre}"? ${categoria.trabajos === 1 ? 'Su trabajo queda' : `Sus ${categoria.trabajos} trabajos quedan`} sin categoría.`
                    : `¿Borrar "${categoria.nombre}"?`}
                  si="Sí, borrar" no="No"
                  alConfirmar={() => borrar(categoria)} alCancelar={() => setBorrando(null)} />
              ) : editando?.id === categoria.id ? (
                <form className="lookbook-admin__renombrar" onSubmit={guardarNombre} noValidate
                  aria-label={`Renombrar ${categoria.nombre}`}>
                  <div className="campo">
                    <label className="campo__etiqueta" htmlFor={`categoria-${categoria.id}`}>Nombre</label>
                    <input id={`categoria-${categoria.id}`} type="text" value={editando.nombre} maxLength={40} autoFocus
                      onChange={(e) => setEditando({ ...editando, nombre: e.target.value })}
                      aria-invalid={Boolean(editando.error)} />
                    {editando.error && <p className="campo__error">{editando.error}</p>}
                  </div>
                  <div className="admin__acciones">
                    <button type="submit" className="btn btn-primary">Guardar</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="admin__datos">
                    <span className="admin__nombre">{categoria.nombre}</span>
                    <span className="admin__detalle">
                      {categoria.trabajos === 1 ? '1 trabajo' : `${categoria.trabajos} trabajos`}
                    </span>
                  </div>
                  <div className="admin__acciones">
                    <button type="button" className="btn btn-secondary"
                      onClick={() => setEditando({ id: categoria.id, nombre: categoria.nombre })}>
                      Renombrar
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setBorrando(categoria.id)}
                      aria-label={`Borrar ${categoria.nombre}`}>
                      Borrar
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default SeccionCategorias
