import type { CSSProperties } from 'react'

import { variablesDeAcento } from '../acento'
import type { LocalPublico } from '../api/tipos'
import Encabezado from '../home/Encabezado'
import '../home/home.css'
import { variablesDelPanel } from './coloresDelPanel'
import { esUnColor } from './coloresSugeridos'

// Las vistas previas de la apariencia, con lo elegido sin guardar (HU-56 CA3). Son muestras (role="img"): nada de
// adentro recibe el foco ni lleva a ningún lado.

// La portada real de la web, en chico. Siempre en claro, aunque el panel esté en oscuro (HU-58 CA3).
export function VistaDeLaWeb({ local, color }: {
  local: Pick<LocalPublico, 'nombre' | 'descripcion' | 'logoUrl' | 'fondoFotoUrl'>
  color: string
}) {
  return (
    <div className="vista-web tema-claro" role="img" aria-label="Vista previa de la web">
      <p className="vista-web__direccion">{window.location.host}</p>
      <div className="home vista-web__home" style={variablesDeAcento(esUnColor(color) ? color : null) as CSSProperties} inert>
        <Encabezado puedeReservar local={local} />
      </div>
    </div>
  )
}

const TURNOS = [['Martín', '10:00'], ['Julián', '11:00'], ['Sofía', '12:00'], ['Tomás', '17:00']]

// Un panel de muestra con los mismos colores que va a tener el de verdad.
export function VistaDelPanel({ color, oscuro }: { color: string; oscuro: boolean }) {
  return (
    <div className="vista-panel" role="img" aria-label={`Vista previa del panel, en modo ${oscuro ? 'oscuro' : 'claro'}`}
      style={variablesDelPanel(esUnColor(color) ? color : null, oscuro) as CSSProperties}>
      <div className="vista-panel__menu">
        {['Agenda', 'Resumen', 'Clientes', 'Servicios'].map((nombre, i) => (
          <span key={nombre} className={i === 0 ? 'vista-panel__activa' : undefined}>{nombre}</span>
        ))}
      </div>
      <div className="vista-panel__contenido">
        <div className="vista-panel__barra">
          <strong>Hoy</strong>
          <span className="vista-panel__boton">Agregar turno</span>
        </div>
        <div className="vista-panel__tarjeta">
          {TURNOS.map(([cliente, hora], i) => (
            <p key={cliente} className={i === 1 ? 'vista-panel__turno vista-panel__turno--ahora' : 'vista-panel__turno'}>
              <strong>{cliente}</strong><span>{hora}</span>
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
