import { useRef } from 'react'

import type { LocalPublico } from '../api/tipos'
import SeccionLookbook from '../lookbook/SeccionLookbook'
import { useRevista } from '../lookbook/useRevista'
import { hayHorarios } from './agrupacion'
import { BarraDeReserva, BarraDeSecciones, type EnlaceDeSeccion } from './Barras'
import Contacto from './Contacto'
import { redesDe } from './redes'
import Encabezado from './Encabezado'
import Horarios from './Horarios'
import ListaServicios from './ListaServicios'
import Ubicacion from './Ubicacion'
import './home.css'

type Props = {
  local: LocalPublico
}

// La home pública de cualquier local (HU-01, HU-02, HU-03, HU-40). El color y el título los pone SitioDelLocal.
// Lo que el local no cargó no aparece, ni la sección ni su enlace en la barra.
function Home({ local }: Props) {
  const botonGrande = useRef<HTMLAnchorElement>(null)
  const contacto = useRef<HTMLElement>(null)
  const revista = useRevista(local.tieneLookbook)

  const puedeReservar = local.servicios.length > 0
  const conHorarios = hayHorarios(local.horarios)
  const conContacto = puedeReservar || redesDe(local).length > 0
  const enlaces: EnlaceDeSeccion[] = [
    ...(revista !== 'nada' ? [{ ancla: 'trabajos', texto: 'Trabajos' }] : []),
    { ancla: 'servicios', texto: 'Servicios' },
    ...(conHorarios ? [{ ancla: 'horarios', texto: 'Horarios' }] : []),
    ...(conContacto ? [{ ancla: 'contacto', texto: 'Contacto' }] : []),
  ]

  return (
    <div className="home">
      <BarraDeSecciones local={local} enlaces={enlaces} botonGrande={botonGrande} />
      <main>
        <Encabezado local={local} puedeReservar={puedeReservar} botonGrande={botonGrande} />
        {/* HU-40: la revista de trabajos va entre el encabezado y los servicios. */}
        <SeccionLookbook local={local} revista={revista} />
        <ListaServicios servicios={local.servicios} />
        {(conHorarios || local.direccion) && (
          <div className="visita">
            <div className="visita__contenido">
              {conHorarios && <Horarios horarios={local.horarios} />}
              {/* HU-02 CA4: sin dirección no hay sección de ubicación (ni un mapa vacío). */}
              {local.direccion && (
                <Ubicacion
                  nombre={local.nombre}
                  direccion={local.direccion}
                  ciudad={local.ciudad}
                  latitud={local.latitud}
                  longitud={local.longitud}
                />
              )}
            </div>
          </div>
        )}
        {conContacto && <Contacto ref={contacto} local={local} />}
      </main>
      {puedeReservar && <BarraDeReserva botonGrande={botonGrande} contacto={contacto} />}
    </div>
  )
}

export default Home
