import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Navigate, Route, Routes } from 'react-router'

import type { LocalPublico } from '../api/tipos'
import { variablesDeAcento } from '../acento'
import Home from '../home/Home'
import PaginaAgenda from '../panel/PaginaAgenda'
import PaginaApariencia from '../panel/PaginaApariencia'
import PaginaIngresar from '../panel/PaginaIngresar'
import PaginaClientes from '../panel/PaginaClientes'
import PaginaCuenta from '../panel/PaginaCuenta'
import PaginaLookbook from '../panel/lookbook/PaginaLookbook'
import PaginaLocal from '../panel/PaginaLocal'
import PaginaProfesionales from '../panel/PaginaProfesionales'
import PaginaRecuperar from '../panel/PaginaRecuperar'
import PaginaRestablecer from '../panel/PaginaRestablecer'
import PaginaResumen from '../panel/PaginaResumen'
import PaginaServicios from '../panel/PaginaServicios'
import PanelConSesion from '../panel/PanelConSesion'
import SoloAdmin from '../panel/SoloAdmin'
import PaginaPrivacidad from '../PaginaPrivacidad'
import PaginaEntrar from '../reserva/PaginaEntrar'
import PaginaMisTurnos from '../reserva/PaginaMisTurnos'
import PaginaReprogramar from '../reserva/PaginaReprogramar'
import PaginaTurno from '../reserva/PaginaTurno'
import Reserva from '../reserva/Reserva'

type Props = {
  local: LocalPublico
}

// Todo lo que se ve en el subdominio de un local: la home, la reserva y el panel.
// Acá se aplican una sola vez el color del local y el título de la pestaña, para todas las pantallas.
function SitioDelLocal({ local: cargado }: Props) {
  // Lo que el admin cambió en Apariencia en esta visita: se ve en el acto, sin volver a pedir el local.
  const [cambios, setCambios] = useState<Partial<LocalPublico>>({})
  const local = { ...cargado, ...cambios }
  const cambiarLocal = useCallback((nuevos: Partial<LocalPublico>) => setCambios((antes) => ({ ...antes, ...nuevos })), [])

  // Título de la pestaña y descripción con los datos del local (HU-03 CA1 y CA4).
  useEffect(() => {
    document.title = local.nombre
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', local.descripcion ?? `Reservá tu turno en ${local.nombre}.`)
  }, [local.nombre, local.descripcion])

  // Las variables se calculan para que cualquier color se lea bien (contraste AA). Sin color, el de Slotly.
  const estilo = variablesDeAcento(local.colorAcento) as CSSProperties

  return (
    <div className="sitio" style={estilo}>
      <Routes>
        <Route index element={<Home local={local} />} />
        <Route path="reservar/*" element={<Reserva local={local} />} />
        <Route path="privacidad" element={<PaginaPrivacidad />} />
        <Route path="turno/:id" element={<PaginaTurno local={local} />} />
        <Route path="turno/:id/reprogramar/*" element={<PaginaReprogramar />} />
        <Route path="mis-turnos" element={<PaginaMisTurnos />} />
        <Route path="entrar" element={<PaginaEntrar />} />
        {/* Panel (Etapa 5): el login y, con sesión, la agenda. */}
        <Route path="ingresar" element={<PaginaIngresar local={local} />} />
        <Route path="recuperar" element={<PaginaRecuperar local={local} />} />
        <Route path="restablecer" element={<PaginaRestablecer local={local} />} />
        <Route element={<PanelConSesion local={local} cambiarLocal={cambiarLocal} />}>
          <Route path="agenda" element={<PaginaAgenda local={local} />} />
          <Route path="cuenta" element={<PaginaCuenta />} />
          {/* Gestión del local (Etapa 7): solo el admin. */}
          <Route path="admin/servicios" element={<SoloAdmin><PaginaServicios /></SoloAdmin>} />
          <Route path="admin/profesionales" element={<SoloAdmin><PaginaProfesionales /></SoloAdmin>} />
          <Route path="admin/clientes" element={<SoloAdmin><PaginaClientes /></SoloAdmin>} />
          <Route path="admin/lookbook" element={<SoloAdmin><PaginaLookbook marca={local} /></SoloAdmin>} />
          <Route path="admin/apariencia" element={<SoloAdmin><PaginaApariencia local={local} /></SoloAdmin>} />
          <Route path="admin/local" element={<SoloAdmin><PaginaLocal /></SoloAdmin>} />
          <Route path="admin/resumen" element={<SoloAdmin><PaginaResumen /></SoloAdmin>} />
        </Route>
        {/* Cualquier otra dirección vuelve a la home del local. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default SitioDelLocal
