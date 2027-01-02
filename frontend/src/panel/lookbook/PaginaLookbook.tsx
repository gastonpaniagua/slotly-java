import { useCallback, useEffect, useState } from 'react'

import { listarProfesionales, listarServicios, verLocal } from '../../api/admin'
import { listarCategorias, listarTrabajos, verRevista } from '../../api/lookbook'
import type { ResultadoPanel } from '../../api/panel'
import type {
  CategoriaAdmin, ConfiguracionDelLocal, LocalPublico, ProfesionalAdmin, RevistaAdmin, ServicioAdmin, TrabajoAdmin,
} from '../../api/tipos'
import { useSesion } from '../sesion'
import SeccionCategorias from './SeccionCategorias'
import SeccionRevista from './SeccionRevista'
import SeccionTrabajos from './SeccionTrabajos'
import './lookbook.css'

// Lo que usan las tres pestañas. Los servicios, profesionales y el local son para elegir en los trabajos y para
// la vista previa.
export type DatosDelLookbook = {
  revista: RevistaAdmin
  categorias: CategoriaAdmin[]
  trabajos: TrabajoAdmin[]
  servicios: ServicioAdmin[]
  profesionales: ProfesionalAdmin[]
  local: ConfiguracionDelLocal
}

type Pestania = 'trabajos' | 'categorias' | 'revista'

const PESTANIAS: { id: Pestania; nombre: string }[] = [
  { id: 'trabajos', nombre: 'Trabajos' },
  { id: 'categorias', nombre: 'Categorías' },
  { id: 'revista', nombre: 'Revista y estilo' },
]

// El Lookbook del local (HU-44, HU-45, HU-46): los trabajos de la revista, sus categorías y cómo se ve.
// La marca (logo y color de la web) es para la vista previa.
function PaginaLookbook({ marca }: { marca: Pick<LocalPublico, 'logoUrl' | 'colorAcento'> }) {
  const { sesionPerdida } = useSesion()
  const [datos, setDatos] = useState<DatosDelLookbook | null>(null)
  const [error, setError] = useState(false)
  const [pestania, setPestania] = useState<Pestania>('trabajos')

  useEffect(() => {
    let vigente = true
    Promise.all([verRevista(), listarCategorias(), listarTrabajos(), listarServicios(), listarProfesionales(), verLocal()])
      .then((resultados: ResultadoPanel<unknown>[]) => {
        if (!vigente) {
          return
        }
        if (resultados.some((r) => r.estado === 'sin-sesion')) {
          sesionPerdida()
          return
        }
        if (resultados.some((r) => r.estado !== 'ok')) {
          setError(true)
          return
        }
        const [revista, categorias, trabajos, servicios, profesionales, local] =
          resultados.map((r) => (r as { datos: unknown }).datos)
        setDatos({
          revista: revista as RevistaAdmin,
          categorias: categorias as CategoriaAdmin[],
          trabajos: trabajos as TrabajoAdmin[],
          servicios: servicios as ServicioAdmin[],
          profesionales: profesionales as ProfesionalAdmin[],
          local: local as ConfiguracionDelLocal,
        })
      })
    return () => {
      vigente = false
    }
  }, [sesionPerdida])

  // Cada pestaña avisa lo que cambió; las demás lo ven en el acto (por ejemplo, la vista previa, un trabajo nuevo).
  const cambiar = useCallback((cambios: Partial<DatosDelLookbook>) => {
    setDatos((actuales) => actuales && { ...actuales, ...cambios })
  }, [])

  // Los trabajos cuentan cuántos tiene cada categoría: al cambiar los trabajos, se vuelven a pedir.
  const recargarCategorias = useCallback(async () => {
    const resultado = await listarCategorias()
    if (resultado.estado === 'ok') {
      cambiar({ categorias: resultado.datos })
    }
  }, [cambiar])

  if (datos === null) {
    return (
      <section>
        <h1 className="panel__titulo">Lookbook</h1>
        <p className="panel__texto" role={error ? 'alert' : 'status'}>
          {error ? 'No pudimos cargar el Lookbook. Probá de nuevo en un rato.' : 'Cargando el Lookbook…'}
        </p>
      </section>
    )
  }

  return (
    <section className="lookbook-admin">
      <div className="admin__barra">
        <h1 className="panel__titulo">Lookbook</h1>
        <p className="panel__texto">
          {datos.revista.activo ? 'La revista se ve en tu web.' : 'La revista está apagada: no se ve en tu web.'}
        </p>
      </div>
      <div className="lookbook-admin__pestanias" role="tablist" aria-label="Partes del Lookbook">
        {PESTANIAS.map((p) => (
          <button key={p.id} type="button" role="tab" id={`pestania-${p.id}`} aria-selected={pestania === p.id}
            aria-controls={`panel-${p.id}`} className="lookbook-admin__pestania" onClick={() => setPestania(p.id)}>
            {p.nombre}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${pestania}`} aria-labelledby={`pestania-${pestania}`}>
        {pestania === 'trabajos' && (
          <SeccionTrabajos datos={datos} cambiar={cambiar} recargarCategorias={recargarCategorias} />
        )}
        {pestania === 'categorias' && <SeccionCategorias datos={datos} cambiar={cambiar} />}
        {pestania === 'revista' && <SeccionRevista datos={datos} marca={marca} cambiar={cambiar} />}
      </div>
    </section>
  )
}

export default PaginaLookbook
