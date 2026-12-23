import type { LocalPublico } from '../api/tipos'
import Revista from './Revista'
import type { EstadoDeLaRevista } from './useRevista'

type Props = {
  local: LocalPublico
  revista: EstadoDeLaRevista
}

// La sección del Lookbook en la home, entre el encabezado y los servicios (HU-40 CA1).
function SeccionLookbook({ local, revista }: Props) {
  if (revista === 'nada') {
    return null
  }
  return (
    <div id="trabajos">
      {revista === 'cargando' ? (
        // Reserva el lugar de la revista para que la home no salte cuando llega.
        <section className="revista" aria-labelledby="titulo-revista" aria-busy="true">
          <div className="revista__contenido">
            <header className="revista__intro">
              <div className="revista__texto">
                <h2 id="titulo-revista" className="revista__titulo">Nuestros trabajos</h2>
              </div>
            </header>
            <div className="revista__lado"><div className="revista__esqueleto" /></div>
          </div>
        </section>
      ) : (
        <Revista datos={{ revista, local, puedeReservar: local.servicios.length > 0 }} />
      )}
    </div>
  )
}

export default SeccionLookbook
