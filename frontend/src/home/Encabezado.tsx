import { useState, type RefObject } from 'react'
import { Link } from 'react-router'

import type { LocalPublico } from '../api/tipos'
import Logo from './Logo'

type Props = {
  local: Pick<LocalPublico, 'nombre' | 'descripcion' | 'logoUrl' | 'fondoFotoUrl'>
  // Sin servicios no hay nada para reservar: el botón principal no aparece.
  puedeReservar: boolean
  // El botón grande: las barras aparecen cuando sale de la pantalla. La vista previa del panel no tiene barras.
  botonGrande?: RefObject<HTMLAnchorElement | null>
}

// Nombre, logo y descripción del local (HU-03 CA1), sobre color liso o sobre una foto del local. El botón principal
// lleva al paso 1 de la reserva.
function Encabezado({ local, puedeReservar, botonGrande }: Props) {
  // La foto que no cargó. Se guarda cuál fue, así al elegir otra en el panel se vuelve a intentar.
  const [fallada, setFallada] = useState<string | null>(null)
  const foto = local.fondoFotoUrl && local.fondoFotoUrl !== fallada ? local.fondoFotoUrl : null

  return (
    <header id="inicio" className={foto ? 'encabezado encabezado--foto' : 'encabezado'}>
      {foto && (
        // Es decorativa: el nombre del local ya está en el título.
        <div className="encabezado__fondo">
          <img src={foto} alt="" onError={() => setFallada(foto)} />
        </div>
      )}
      <div className="tarjeta encabezado__tarjeta">
        <Logo local={local} className="encabezado__logo" alt={`Logo de ${local.nombre}`} />
        <h1 className="encabezado__nombre">{local.nombre}</h1>
        {local.descripcion && <p className="encabezado__descripcion">{local.descripcion}</p>}
        <div className="encabezado__acciones">
          {puedeReservar && (
            <Link ref={botonGrande} className="btn btn-primary boton-home" to="/reservar/servicios">Reservar turno</Link>
          )}
          {/* HU-10 CA9 y HU-22: sus turnos a mano; desde otro dispositivo, ahí se entra con el teléfono. */}
          <Link className="btn btn-borde boton-home" to="/mis-turnos">Mis turnos</Link>
        </div>
      </div>
    </header>
  )
}

export default Encabezado
