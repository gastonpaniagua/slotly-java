import { useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, useLocation } from 'react-router'

import type { UsuarioPanel } from '../api/tipos'
import {
  IconoAgenda, IconoApariencia, IconoClientes, IconoLocal, IconoLookbook, IconoLuna, IconoMas, IconoProfesionales,
  IconoResumen, IconoSalir, IconoServicios, IconoSol,
} from './IconosDelPanel'

// Lo de todos los días: en el celular, siempre a la vista en la barra de abajo.
const DIA_A_DIA = [
  { ruta: '/agenda', nombre: 'Agenda', Icono: IconoAgenda },
  { ruta: '/admin/resumen', nombre: 'Resumen', Icono: IconoResumen },
  { ruta: '/admin/clientes', nombre: 'Clientes', Icono: IconoClientes },
]
// Lo que se toca cada tanto: en el celular, adentro de "Más".
const TU_LOCAL = [
  { ruta: '/admin/servicios', nombre: 'Servicios', Icono: IconoServicios },
  { ruta: '/admin/profesionales', nombre: 'Profesionales', Icono: IconoProfesionales },
  { ruta: '/admin/lookbook', nombre: 'Lookbook', Icono: IconoLookbook },
  { ruta: '/admin/apariencia', nombre: 'Apariencia', Icono: IconoApariencia },
  { ruta: '/admin/local', nombre: 'Local', Icono: IconoLocal },
]

type Props = {
  usuario: UsuarioPanel
  oscuro: boolean
  alternarModo: () => void
  salir: () => void
}

// El menú del panel: una sola lista que el CSS acomoda a la izquierda en la compu y abajo en el celular. El admin ve
// todas las secciones; el profesional, solo su agenda (doc 00). Al pie, lo de la cuenta.
function MenuDelPanel({ usuario, oscuro, alternarModo, salir }: Props) {
  const { pathname } = useLocation()
  // En qué página se abrió "Más": al cambiar de página queda cerrado solo.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === pathname
  const botonMas = useRef<HTMLButtonElement>(null)
  const esAdmin = usuario.rol === 'admin'
  // En el celular, "Más" queda marcado cuando la página de ahora es una de las suyas.
  const enMas = pathname === '/cuenta' || TU_LOCAL.some(({ ruta }) => pathname.startsWith(ruta))
  const cerrar = () => setAbiertoEn(null)

  function alApretar(evento: KeyboardEvent) {
    if (evento.key === 'Escape' && abierto) {
      cerrar()
      botonMas.current?.focus()
    }
  }

  return (
    <>
      {abierto && <div className="panel__velo" onClick={cerrar} />}
      <nav className="panel__menu" aria-label="Secciones del panel" onKeyDown={alApretar}>
        <div className="panel__principales">
          {(esAdmin ? DIA_A_DIA : DIA_A_DIA.slice(0, 1)).map(({ ruta, nombre, Icono }) => (
            <NavLink key={ruta} to={ruta} className="panel__entrada" onClick={cerrar}><Icono /><span>{nombre}</span></NavLink>
          ))}
          <button ref={botonMas} type="button" aria-expanded={abierto} aria-controls="panel-mas"
            className={enMas ? 'panel__entrada panel__boton-mas active' : 'panel__entrada panel__boton-mas'}
            onClick={() => setAbiertoEn(abierto ? null : pathname)}>
            <IconoMas /><span>Más</span>
          </button>
        </div>
        <div id="panel-mas" className={abierto ? 'panel__mas panel__mas--abierto' : 'panel__mas'}>
          {esAdmin && (
            <div className="panel__grupo">
              <p className="panel__grupo-titulo">Tu local</p>
              {TU_LOCAL.map(({ ruta, nombre, Icono }) => (
                <NavLink key={ruta} to={ruta} className="panel__entrada" onClick={cerrar}><Icono /><span>{nombre}</span></NavLink>
              ))}
            </div>
          )}
          <div className="panel__grupo panel__grupo--cuenta">
            <button type="button" className="panel__entrada" onClick={alternarModo}>
              {oscuro ? <IconoSol /> : <IconoLuna />}<span>{oscuro ? 'Modo claro' : 'Modo oscuro'}</span>
            </button>
            {/* HU-52: el mail lleva a "Mi cuenta". */}
            <NavLink to="/cuenta" className="panel__entrada" aria-label={`Mi cuenta (${usuario.email})`} onClick={cerrar}>
              <IconoClientes /><span>{usuario.email}</span>
            </NavLink>
            <button type="button" className="panel__entrada" onClick={salir}><IconoSalir /><span>Salir</span></button>
          </div>
        </div>
      </nav>
    </>
  )
}

export default MenuDelPanel
