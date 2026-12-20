import { useEffect, useState } from 'react'

import { obtenerLookbook } from '../api/publico'
import type { LocalPublico, Lookbook } from '../api/tipos'
import Revista from './Revista'

type Props = {
  local: LocalPublico
}

// La sección del Lookbook en la home, entre el encabezado y los servicios (HU-40 CA1). Solo pide la revista si la
// home dice que hay una para mostrar; si al pedirla ya no está (la apagaron recién) o falla, la sección no aparece
// (HU-40 CA8): la revista suma, pero la home anda sin ella.
function SeccionLookbook({ local }: Props) {
  const [revista, setRevista] = useState<Lookbook | 'cargando' | 'nada'>('cargando')

  useEffect(() => {
    if (!local.tieneLookbook) {
      return
    }
    let vigente = true
    obtenerLookbook().then((resultado) => {
      if (vigente) {
        setRevista(resultado.estado === 'ok' && resultado.datos.trabajos.length > 0 ? resultado.datos : 'nada')
      }
    })
    return () => {
      vigente = false
    }
  }, [local.tieneLookbook])

  if (!local.tieneLookbook || revista === 'nada') {
    return null
  }
  if (revista === 'cargando') {
    // Reserva el lugar de la revista para que la home no salte cuando llega.
    return (
      <section className="revista revista--cargando" aria-labelledby="titulo-revista" aria-busy="true">
        <header className="revista__intro">
          <h2 id="titulo-revista" className="revista__titulo">Nuestros trabajos</h2>
        </header>
        <div className="revista__esqueleto" />
      </section>
    )
  }
  return <Revista datos={{ revista, local, puedeReservar: local.servicios.length > 0 }} />
}

export default SeccionLookbook
