import type { RefObject } from 'react'
import { Link } from 'react-router'

import type { LocalPublico } from '../api/tipos'
import Logo from './Logo'
import { useLugar } from './visibilidad'

// Alto que ocupa la barra de arriba (16 de aire + 64): el botón grande que queda atrás ya no se ve.
const ALTO_BARRA = 80

export type EnlaceDeSeccion = { ancla: string; texto: string }

// Escritorio y tablet: barra flotante con el logo y los enlaces a las secciones que el local tiene. Su "Reservar
// turno" aparece recién cuando el botón grande del encabezado sale de la pantalla. En celular la oculta el CSS.
export function BarraDeSecciones({ local, enlaces, botonGrande }: {
  local: LocalPublico
  enlaces: EnlaceDeSeccion[]
  botonGrande: RefObject<HTMLElement | null>
}) {
  const salioElBoton = useLugar(botonGrande, ALTO_BARRA) === 'arriba'
  return (
    <div className="barra-secciones">
      <nav className="barra-secciones__nav" aria-label="Secciones">
        <a className="barra-secciones__inicio" href="#inicio" aria-label={`${local.nombre}, volver al inicio`}>
          <Logo local={local} className="barra-secciones__logo" alt="" />
        </a>
        <div className="barra-secciones__enlaces">
          {enlaces.map(({ ancla, texto }) => (
            <a key={ancla} className="barra-secciones__enlace" href={`#${ancla}`}>{texto}</a>
          ))}
          {salioElBoton && (
            <Link className="btn btn-primary barra-secciones__reservar" to="/reservar/servicios">Reservar turno</Link>
          )}
        </div>
      </nav>
    </div>
  )
}

// Celular: barra fija abajo, solo con "Reservar turno". Está mientras no se ven ni el botón grande ni Contacto, que
// tiene el suyo. En escritorio y tablet la oculta el CSS.
export function BarraDeReserva({ botonGrande, contacto }: {
  botonGrande: RefObject<HTMLElement | null>
  contacto: RefObject<HTMLElement | null>
}) {
  const salioElBoton = useLugar(botonGrande) === 'arriba'
  const llegoAContacto = useLugar(contacto) !== 'abajo'
  if (!salioElBoton || llegoAContacto) {
    return null
  }
  return (
    <div className="barra-reserva">
      <Link className="btn btn-primary barra-reserva__boton" to="/reservar/servicios">Reservar turno</Link>
    </div>
  )
}
