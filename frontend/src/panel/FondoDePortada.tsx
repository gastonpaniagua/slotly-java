import { useState, type ChangeEvent, type CSSProperties } from 'react'

import { variablesDeAcento } from '../acento'
import Encabezado from '../home/Encabezado'
import '../home/home.css'
import { prepararFoto } from './lookbook/fotos'

// Una foto elegida que todavía no se subió: se sube al guardar, así probar una no deja nada en la base.
export type FotoNueva = { archivo: File; vista: string }

type Props = {
  fondo: string
  // La foto guardada; vacío si no tiene.
  fotoUrl: string
  fotoNueva: FotoNueva | null
  error?: string
  // Lo que se está editando arriba en el formulario: la vista previa lo muestra sin guardar.
  marca: { nombre: string; descripcion: string; logoUrl: string; colorAcento: string }
  cambiarFondo: (fondo: 'color' | 'foto') => void
  elegirFoto: (foto: FotoNueva) => void
  quitarFoto: () => void
  avisarError: (mensaje: string) => void
}

const ANCHO_RECOMENDADO = 1600

// Fondo de la portada de la web: color liso o una foto del local, con la portada real como vista previa.
function FondoDePortada({ fondo, fotoUrl, fotoNueva, error, marca, cambiarFondo, elegirFoto, quitarFoto, avisarError }: Props) {
  const [preparando, setPreparando] = useState(false)
  const [consejo, setConsejo] = useState<string | null>(null)
  const vista = fotoNueva?.vista ?? (fotoUrl || null)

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

  const color = /^#[0-9a-fA-F]{6}$/.test(marca.colorAcento) ? marca.colorAcento : null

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

      <p className="campo__ayuda">Vista previa, con los cambios sin guardar:</p>
      {/* inert: es una muestra, sus botones no llevan a ningún lado ni reciben el foco. */}
      <div className="local__vista" role="img" aria-label="Vista previa de la portada">
        <div className="home local__vista-home" style={variablesDeAcento(color) as CSSProperties} inert>
          <Encabezado puedeReservar local={{
            nombre: marca.nombre,
            descripcion: marca.descripcion || null,
            logoUrl: marca.logoUrl || null,
            fondoFotoUrl: fondo === 'foto' ? vista : null,
          }} />
        </div>
      </div>
    </fieldset>
  )
}

export default FondoDePortada
