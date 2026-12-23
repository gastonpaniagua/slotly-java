import type { Ref } from 'react'
import { Link } from 'react-router'

import type { LocalPublico } from '../api/tipos'
import { IconoFacebook, IconoInstagram, IconoTikTok, IconoWhatsApp } from '../Iconos'
import { redesDe } from './redes'

type Props = {
  local: LocalPublico
  ref?: Ref<HTMLElement>
}

const ICONOS = { WhatsApp: IconoWhatsApp, Instagram: IconoInstagram, TikTok: IconoTikTok, Facebook: IconoFacebook }

// El cierre de la home: contacto y redes del local (doc 01 §2.1 A, HU-32 CA1) y, si hay servicios, "Reservar turno".
function Contacto({ local, ref }: Props) {
  const redes = redesDe(local)
  return (
    <section ref={ref} id="contacto" className="contacto" aria-labelledby="titulo-contacto">
      <div className="contacto__contenido">
        <div className="contacto__datos">
          <h2 id="titulo-contacto" className="contacto__titulo">Contacto</h2>
          {redes.length > 0 && (
            <ul className="contacto__redes">
              {redes.map(({ nombre, detalle, url }) => {
                const Icono = ICONOS[nombre]
                return (
                  <li key={nombre}>
                    <a className="contacto__red" href={url} target="_blank" rel="noopener noreferrer">
                      <Icono />
                      <span className="contacto__texto">{detalle ? `${nombre} ${detalle}` : nombre}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {local.servicios.length > 0 && (
          <Link className="btn btn-claro boton-home contacto__reservar" to="/reservar/servicios">Reservar turno</Link>
        )}
      </div>
    </section>
  )
}

export default Contacto
