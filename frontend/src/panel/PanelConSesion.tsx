import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'

import { obtenerUsuario, salir } from '../api/panel'
import type { Apariencia, LocalPublico, UsuarioPanel } from '../api/tipos'
import PantallaMensaje from '../PantallaMensaje'
import { useAvisos } from './avisos'
import { BotonAvisos, ListaAvisos } from './AvisosDelPanel'
import { variablesDelPanel } from './coloresDelPanel'
import MenuDelPanel from './MenuDelPanel'
import { useModoDelPanel } from './modo'
import PrimerIngreso from './PrimerIngreso'
import { ContextoSesion, linkIngresar } from './sesion'
import './panel.css'

type Props = {
  local: LocalPublico
  // Los datos del local que cambiaron desde el panel, para que los vea todo el sitio sin recargar.
  cambiarLocal?: (cambios: Partial<LocalPublico>) => void
}

type Estado = { tipo: 'cargando' } | { tipo: 'error' } | { tipo: 'ok'; usuario: UsuarioPanel }

// El marco de todas las páginas del panel: pide "quién soy" y, sin sesión, lleva al login recordando a qué página
// se quería entrar (HU-16 CA6). Lo vuelve a pedir al cambiar de página: si la sesión se cerró en otra pestaña,
// cualquier paso lleva al login (CA7).
function PanelConSesion({ local, cambiarLocal }: Props) {
  const ubicacion = useLocation()
  const navegar = useNavigate()
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const [intento, setIntento] = useState(0)
  const { oscuro, alternarModo, seguirAlLocal } = useModoDelPanel(local.modoPanel)
  const aqui = ubicacion.pathname + ubicacion.search
  // HU-37: los avisos son de la agenda propia; un admin sin agenda no tiene.
  const avisos = useAvisos(estado.tipo === 'ok' && estado.usuario.profesionalId !== null)

  const sesionPerdida = useCallback(() => {
    navegar(linkIngresar(aqui), { replace: true })
  }, [navegar, aqui])

  const recargarUsuario = useCallback(() => setIntento((n) => n + 1), [])

  useEffect(() => {
    let vigente = true
    obtenerUsuario().then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
      } else if (resultado.estado === 'ok') {
        setEstado({ tipo: 'ok', usuario: resultado.datos })
      } else {
        setEstado({ tipo: 'error' })
      }
    })
    return () => {
      vigente = false
    }
  }, [sesionPerdida, intento])

  async function cerrarSesion() {
    await salir()
    navegar('/ingresar', { replace: true })
  }

  const aparienciaGuardada = useCallback((apariencia: Apariencia) => {
    if (apariencia.modoPanel !== local.modoPanel) {
      seguirAlLocal()
    }
    cambiarLocal?.({
      colorAcento: apariencia.colorAcento ?? null,
      colorPanel: apariencia.colorPanel ?? null,
      modoPanel: apariencia.modoPanel,
      logoUrl: apariencia.logoUrl ?? null,
      fondoFotoUrl: apariencia.fondoPortada === 'foto' ? apariencia.fondoFotoUrl ?? null : null,
    })
  }, [local.modoPanel, cambiarLocal, seguirAlLocal])

  // Todo el panel, también mientras carga, con sus colores (D16): los propios o, si no eligió otros, los de la web.
  const enElMarco = (contenido: ReactNode, clase = 'panel') => (
    <div className={oscuro ? `${clase} panel--oscuro` : clase}
      style={variablesDelPanel(local.colorPanel ?? local.colorAcento, oscuro) as CSSProperties}>
      {contenido}
    </div>
  )

  if (estado.tipo === 'error') {
    return enElMarco(
      <PantallaMensaje
        titulo="No pudimos cargar el panel"
        texto="Revisá tu conexión y probá de nuevo."
        accion={{ texto: 'Probar de nuevo', alHacerClic: recargarUsuario }}
      />,
      'panel panel--sin-menu',
    )
  }
  if (estado.tipo === 'cargando') {
    return enElMarco(<p className="panel__cargando" role="status">Cargando…</p>, 'panel panel--sin-menu')
  }

  // HU-57: el admin de un local sin color lo elige antes de ver el panel.
  if (estado.usuario.rol === 'admin' && local.colorAcento === null) {
    return enElMarco(
      <PrimerIngreso local={local} oscuro={oscuro} listo={aparienciaGuardada} sesionPerdida={sesionPerdida} salir={cerrarSesion} />,
      'panel panel--sin-menu',
    )
  }

  return (
    <ContextoSesion.Provider value={{ usuario: estado.usuario, sesionPerdida, recargarUsuario, aparienciaGuardada }}>
      {enElMarco(
        <>
          <div className="panel__lateral">
            <header className="panel__encabezado">
              {/* El nombre va al lado: el logo no agrega nada para quien no lo ve. */}
              {local.logoUrl
                ? <img className="panel__logo" src={local.logoUrl} alt="" />
                : <span className="panel__logo" aria-hidden="true">{local.nombre.charAt(0).toUpperCase()}</span>}
              <p className="panel__local">{local.nombre}</p>
              {estado.usuario.profesionalId !== null && <BotonAvisos avisos={avisos} />}
            </header>
            <MenuDelPanel usuario={estado.usuario} oscuro={oscuro} alternarModo={alternarModo} salir={cerrarSesion} />
          </div>
          <main className="panel__contenido">
            <ListaAvisos avisos={avisos} />
            <Outlet />
          </main>
        </>,
      )}
    </ContextoSesion.Provider>
  )
}

export default PanelConSesion
