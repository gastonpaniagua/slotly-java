import { useState, type ChangeEvent } from 'react'

import { prepararFoto } from './lookbook/fotos'

// Una foto elegida que todavía no se subió: se sube al guardar, así probar una no deja nada en la base.
export type FotoNueva = { archivo: File; vista: string }

type Props = {
  fondo: string
  // La foto elegida: la nueva o la guardada; null si no hay.
  vista: string | null
  error?: string
  cambiarFondo: (fondo: 'color' | 'foto') => void
  elegirFoto: (foto: FotoNueva) => void
  quitarFoto: () => void
  avisarError: (mensaje: string) => void
}

const ANCHO_RECOMENDADO = 1600

// Fondo de la portada de la web: color liso o una foto del local.
function FondoDePortada({ fondo, vista, error, cambiarFondo, elegirFoto, quitarFoto, avisarError }: Props) {
  const [preparando, setPreparando] = useState(false)
  const [consejo, setConsejo] = useState<string | null>(null)

  async function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) {
      return
    }
    setPreparando(true)
    const resultado = await prepararFoto(archivo)
    setPreparando(false)
    if (resultado.estado === 'error') {
      avisarError(resultado.mensaje)
      return
    }
    const { foto } = resultado
    setConsejo(foto.alto >= foto.ancho
      ? 'La foto no es horizontal: en computadora se va a ver muy recortada.'
      : foto.ancho < ANCHO_RECOMENDADO
        ? `La foto tiene ${foto.ancho} px de ancho: en pantallas grandes puede verse borrosa.`
        : null)
    elegirFoto({ archivo: foto.archivo, vista: foto.vistaPrevia })
  }

  return (
    <fieldset className="local__fondo">
      <legend className="campo__etiqueta">Fondo de portada</legend>
      <div className="local__fondo-opciones">
        <label className="local__fondo-opcion">
          <input type="radio" name="fondoPortada" value="color" checked={fondo !== 'foto'} onChange={() => cambiarFondo('color')} />
          Color liso
        </label>
        <label className="local__fondo-opcion">
          <input type="radio" name="fondoPortada" value="foto" checked={fondo === 'foto'} onChange={() => cambiarFondo('foto')} />
          Foto del local
        </label>
      </div>

      {fondo === 'foto' && (
        <div className="campo">
          <label className="campo__etiqueta" htmlFor="local-fondoFotoUrl">Foto para la portada</label>
          <input id="local-fondoFotoUrl" type="file" accept="image/png,image/jpeg,image/webp" onChange={elegir}
            disabled={preparando} aria-invalid={Boolean(error)} aria-describedby="local-fondo-ayuda" />
          <p id="local-fondo-ayuda" className="campo__ayuda">
            Mejor horizontal y de {ANCHO_RECOMENDADO} px de ancho o más. La achicamos sola al subirla. No es la tapa de la revista.
          </p>
          {preparando && <p className="campo__ayuda" role="status">Achicando la foto…</p>}
          {vista && consejo && <p className="campo__ayuda" role="status">{consejo}</p>}
          {vista && (
            <button type="button" className="btn btn-secondary local__quitar" onClick={() => { setConsejo(null); quitarFoto() }}>Quitar foto</button>
          )}
        </div>
      )}
      {error && <p className="campo__error" role="alert">{error}</p>}
    </fieldset>
  )
}

export default FondoDePortada
