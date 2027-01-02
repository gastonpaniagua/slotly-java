import type { CSSProperties } from 'react'

import { ACENTO_SLOTLY, avisoDeContraste } from '../acento'
import { COLORES_SUGERIDOS, esUnColor } from './coloresSugeridos'

type Props = {
  // Para armar los id y los nombres accesibles: "local" o "panel".
  para: 'local' | 'panel'
  valor: string
  cambiar: (valor: string) => void
  error?: string
}

// Un color: los sugeridos, el selector del navegador o el código a mano. Avisa si los botones van a costar leerse,
// antes de guardar (HU-56 CA4).
function ElegirColor({ para, valor, cambiar, error }: Props) {
  const aviso = avisoDeContraste(valor)
  const id = `color-${para}`
  return (
    <div className="elegir-color">
      <div className="elegir-color__muestras" role="group" aria-label={`Colores sugeridos para el ${para}`}>
        {COLORES_SUGERIDOS.map((color) => (
          <button key={color.valor} type="button" className="elegir-color__muestra" aria-label={color.nombre}
            aria-pressed={valor.toLowerCase() === color.valor} style={{ '--muestra': color.valor } as CSSProperties}
            onClick={() => cambiar(color.valor)} />
        ))}
      </div>
      <div className="local__color">
        <input type="color" aria-label={`Elegir otro color para el ${para}`} value={esUnColor(valor) ? valor : ACENTO_SLOTLY}
          onChange={(e) => cambiar(e.target.value)} />
        <label className="campo__ayuda" htmlFor={id}>Otro color</label>
        <input id={id} className="elegir-color__codigo" type="text" value={valor} placeholder="#2e7d32" maxLength={7}
          aria-label={`Código del color del ${para}`} aria-invalid={Boolean(error)} onChange={(e) => cambiar(e.target.value.trim())} />
      </div>
      {error && <p className="campo__error" role="alert">{error}</p>}
      {aviso && <p className="campo__error" role="status">{aviso}</p>}
    </div>
  )
}

export default ElegirColor
