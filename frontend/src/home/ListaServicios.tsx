import type { ServicioPublico } from '../api/tipos'
import { formatearDuracion, formatearPrecio } from '../formato'
import { IconoReloj } from '../Iconos'

type Props = {
  servicios: ServicioPublico[]
}

// Los servicios visibles del local en una sola tarjeta, en el orden que eligió (el back ya los manda filtrados y
// ordenados).
function ListaServicios({ servicios }: Props) {
  return (
    <section id="servicios" className="servicios" aria-labelledby="titulo-servicios">
      <div className="tarjeta servicios__tarjeta">
        <h2 id="titulo-servicios" className="servicios__titulo">Servicios</h2>
        {servicios.length === 0 ? (
          // HU-01 CA3: un local sin servicios no es un error.
          <p className="servicios__vacio">Todavía no hay servicios para reservar.</p>
        ) : (
          <>
            <p className="servicios__bajada">Duración y precio de cada uno.</p>
            <ul className="servicios__lista">
              {servicios.map((servicio) => (
                <li key={servicio.id} className="servicio">
                  <h3 className="servicio__nombre">{servicio.nombre}</h3>
                  {servicio.descripcion && <p className="servicio__descripcion">{servicio.descripcion}</p>}
                  <p className="servicio__duracion"><IconoReloj />{formatearDuracion(servicio.duracionMin)}</p>
                  <p className="servicio__precio price">{formatearPrecio(servicio.precio)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

export default ListaServicios
