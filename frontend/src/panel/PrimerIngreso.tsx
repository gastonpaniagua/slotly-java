import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'

import { ACENTO_SLOTLY } from '../acento'
import { guardarApariencia, verApariencia } from '../api/admin'
import type { Apariencia, LocalPublico } from '../api/tipos'
import './apariencia.css'
import { variablesDelPanel } from './coloresDelPanel'
import { esUnColor } from './coloresSugeridos'
import ElegirColor from './ElegirColor'
import { VistaDeLaWeb, VistaDelPanel } from './VistasDeApariencia'

type Props = {
  local: LocalPublico
  oscuro: boolean
  // El color quedó guardado: se puede mostrar el panel.
  listo: (apariencia: Apariencia) => void
  sesionPerdida: () => void
  salir: () => void
}

// La primera vez que entra el admin de un local sin color, lo elige antes de ver el panel (HU-57). Arranca en el gris
// de Slotly, que es como se ve la web hasta que se elige uno.
function PrimerIngreso({ local, oscuro, listo, sesionPerdida, salir }: Props) {
  // Lo demás de la apariencia (logo, portada, modo) se guarda junto: se trae para mandarlo igual.
  const [actual, setActual] = useState<Apariencia | null>(null)
  const [intento, setIntento] = useState(0)
  const [falloAlCargar, setFalloAlCargar] = useState(false)
  const [color, setColor] = useState(ACENTO_SLOTLY)
  const [panelAparte, setPanelAparte] = useState(false)
  const [otroColor, setOtroColor] = useState(ACENTO_SLOTLY)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vigente = true
    verApariencia().then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
      } else if (resultado.estado !== 'ok') {
        setFalloAlCargar(true)
      } else if (resultado.datos.colorAcento) {
        // Ya lo eligió en otro dispositivo.
        listo(resultado.datos)
      } else {
        setActual(resultado.datos)
      }
    })
    return () => {
      vigente = false
    }
  }, [intento, listo, sesionPerdida])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (actual === null) {
      return
    }
    const invalido = 'El color tiene que ser como #2e7d32.'
    const faltan: Record<string, string> = {}
    if (!esUnColor(color)) {
      faltan.colorAcento = invalido
    }
    if (panelAparte && !esUnColor(otroColor)) {
      faltan.colorPanel = invalido
    }
    setErrores(faltan)
    setAviso(null)
    if (Object.keys(faltan).length > 0) {
      return
    }
    setEnviando(true)
    const resultado = await guardarApariencia({ ...actual, colorAcento: color, colorPanel: panelAparte ? otroColor : null })
    setEnviando(false)
    if (resultado.estado === 'ok') {
      listo(resultado.datos)
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setAviso('No pudimos guardar. Probá de nuevo.')
    }
  }

  const colorPanel = panelAparte ? otroColor : color

  return (
    <div className="primer-ingreso" style={variablesDelPanel(esUnColor(colorPanel) ? colorPanel : null, oscuro) as CSSProperties}>
      <main className="primer-ingreso__elegir">
        <form className="primer-ingreso__formulario" onSubmit={guardar} noValidate aria-label="Color del local">
          <h1 className="primer-ingreso__titulo">Elegí el color de tu local</h1>
          <p className="panel__texto">
            Va a estar en la web donde reservan tus clientes y en este panel. Lo podés cambiar cuando quieras, en Apariencia.
          </p>
          <ElegirColor para="local" valor={color} error={errores.colorAcento} cambiar={setColor} />
          <label className="admin__opcion">
            <input type="checkbox" checked={panelAparte} onChange={(e) => {
              setPanelAparte(e.target.checked)
              setOtroColor(color)
            }} />
            Usar otro color en el panel
          </label>
          {panelAparte && <ElegirColor para="panel" valor={otroColor} error={errores.colorPanel} cambiar={setOtroColor} />}
          {falloAlCargar && (
            <p className="campo__error" role="alert">
              No pudimos cargar los datos.{' '}
              <button type="button" className="link" onClick={() => { setFalloAlCargar(false); setIntento((n) => n + 1) }}>
                Probar de nuevo
              </button>
            </p>
          )}
          {aviso && <p className="campo__error" role="alert">{aviso}</p>}
          <div className="turno__acciones">
            <button type="submit" className="btn btn-primary btn-lg" disabled={enviando || actual === null}>
              {enviando ? 'Guardando…' : 'Guardar y empezar'}
            </button>
            <button type="button" className="link" onClick={salir}>Salir</button>
          </div>
        </form>
      </main>
      <aside className="primer-ingreso__vistas" aria-label="Vistas previas">
        <h2 className="mis-turnos__titulo">Tu web de turnos</h2>
        <VistaDeLaWeb local={local} color={color} />
        <h2 className="mis-turnos__titulo">Tu panel</h2>
        <VistaDelPanel color={colorPanel} oscuro={oscuro} />
      </aside>
    </div>
  )
}

export default PrimerIngreso
