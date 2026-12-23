import type { ServicioDelRanking } from '../../api/tipos'
import { formatearPrecio } from '../../formato'

// Los 5 servicios más pedidos del período, sin contar los turnos cancelados.
function RankingServicios({ servicios }: { servicios: ServicioDelRanking[] }) {
  const maximo = servicios[0]?.cantidad ?? 1
  return (
    <section className="dash-bloque" aria-labelledby="dash-servicios">
      <h2 id="dash-servicios" className="dash-bloque__titulo">Servicios más pedidos</h2>
      {servicios.length === 0 ? <p className="dash-vacio">No hubo turnos en este período.</p> : (
        <ol className="dash-ranking">
          {servicios.map((servicio) => (
            <li key={servicio.id}>
              <div className="dash-ranking__fila">
                <span className="admin__nombre">{servicio.nombre}</span>
                <span className="price">{servicio.cantidad}</span>
              </div>
              <div className="dash-ranking__pista" aria-hidden="true">
                <div style={{ width: `${(servicio.cantidad / maximo) * 100}%` }} />
              </div>
              <span className="admin__detalle">{formatearPrecio(servicio.facturado)} facturados</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default RankingServicios
