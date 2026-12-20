import { useState, type ChangeEvent, type KeyboardEvent, type MouseEvent } from 'react'

import type { FotoAdmin } from '../../api/tipos'
import type { FotoEnEdicion } from './edicion'
import { prepararFoto } from './fotos'

const PAPELES: { valor: FotoAdmin['papel']; nombre: string }[] = [
  { valor: 'principal', nombre: 'Principal' },
  { valor: 'extra', nombre: 'Extra' },
  { valor: 'antes', nombre: 'Antes' },
  { valor: 'despues', nombre: 'Después' },
]

type Props = {
  fotos: FotoEnEdicion[]
  cambiar: (fotos: FotoEnEdicion[]) => void
  maximo: number
  error?: string
  deshabilitado: boolean
}

// HU-45: hasta 4 fotos, con vista previa antes de guardar, la principal, antes y después, y el encuadre.
function EditorDeFotos({ fotos, cambiar, maximo, error, deshabilitado }: Props) {
  const [preparando, setPreparando] = useState<{ hecho: number; total: number } | null>(null)
  const [rechazos, setRechazos] = useState<string[]>([])
  const [encuadrando, setEncuadrando] = useState<string | null>(null)
  const lugar = maximo - fotos.length

  async function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(evento.target.files ?? [])
    evento.target.value = ''
    if (archivos.length === 0) {
      return
    }
    const avisos: string[] = []
    if (archivos.length > lugar) {
      avisos.push(`Entran ${maximo} fotos por trabajo: se usan las primeras ${lugar}.`)
    }
    const elegidos = archivos.slice(0, lugar)
    const nuevas: FotoEnEdicion[] = []
    setPreparando({ hecho: 0, total: elegidos.length })
    for (const [i, archivo] of elegidos.entries()) {
      const resultado = await prepararFoto(archivo)
      if (resultado.estado === 'ok') {
        // La primera foto del trabajo es la principal; el resto, extra (se cambia abajo).
        const hayPrincipal = fotos.some((f) => f.papel === 'principal') || nuevas.some((f) => f.papel === 'principal')
        nuevas.push({
          clave: crypto.randomUUID(),
          url: null,
          archivo: resultado.foto.archivo,
          vista: resultado.foto.vistaPrevia,
          papel: hayPrincipal ? 'extra' : 'principal',
          encuadreX: 50,
          encuadreY: 50,
          textoAlternativo: '',
        })
      } else {
        avisos.push(resultado.mensaje)
      }
      setPreparando({ hecho: i + 1, total: elegidos.length })
    }
    setPreparando(null)
    setRechazos(avisos)
    cambiar([...fotos, ...nuevas])
  }

  function cambiarFoto(clave: string, cambios: Partial<FotoEnEdicion>) {
    cambiar(fotos.map((foto) => {
      if (foto.clave === clave) {
        return { ...foto, ...cambios }
      }
      // Hay una sola principal, una de antes y una de después: si otra ya lo era, pasa a extra.
      if (cambios.papel && cambios.papel !== 'extra' && foto.papel === cambios.papel) {
        return { ...foto, papel: 'extra' }
      }
      return foto
    }))
  }

  function quitar(clave: string) {
    cambiar(fotos.filter((foto) => foto.clave !== clave))
  }

  return (
    <fieldset className="lookbook-admin__fotos" aria-describedby="aviso-fotos">
      <legend className="campo__etiqueta">Fotos ({fotos.length} de {maximo})</legend>
      {/* HU-45 CA5 */}
      <p id="aviso-fotos" className="lookbook-admin__autorizacion">
        Subí solo fotos que tus clientes te autorizaron a publicar.
      </p>

      {fotos.length > 0 && (
        <ul className="lookbook-admin__lista-fotos">
          {fotos.map((foto, indice) => (
            <li key={foto.clave} className="lookbook-admin__foto">
              <img src={foto.vista} alt={`Foto ${indice + 1}`} draggable={false}
                style={{ objectPosition: `${foto.encuadreX}% ${foto.encuadreY}%` }} />
              <div className="lookbook-admin__foto-datos">
                <div className="campo">
                  <label className="campo__etiqueta" htmlFor={`papel-${foto.clave}`}>Foto {indice + 1}</label>
                  <select id={`papel-${foto.clave}`} className="admin__select" value={foto.papel} disabled={deshabilitado}
                    onChange={(e) => cambiarFoto(foto.clave, { papel: e.target.value as FotoAdmin['papel'] })}>
                    {PAPELES.map((p) => <option key={p.valor} value={p.valor}>{p.nombre}</option>)}
                  </select>
                </div>
                <div className="campo">
                  <label className="campo__etiqueta" htmlFor={`alt-${foto.clave}`}>Qué se ve</label>
                  <input id={`alt-${foto.clave}`} type="text" value={foto.textoAlternativo} maxLength={120}
                    placeholder="Para quien no ve la foto" disabled={deshabilitado}
                    onChange={(e) => cambiarFoto(foto.clave, { textoAlternativo: e.target.value })} />
                </div>
                <div className="admin__acciones">
                  <button type="button" className="btn btn-secondary" disabled={deshabilitado}
                    aria-expanded={encuadrando === foto.clave}
                    onClick={() => setEncuadrando(encuadrando === foto.clave ? null : foto.clave)}>
                    Encuadre
                  </button>
                  <button type="button" className="btn btn-secondary" disabled={deshabilitado}
                    onClick={() => quitar(foto.clave)} aria-label={`Quitar la foto ${indice + 1}`}>
                    Quitar
                  </button>
                </div>
              </div>
              {encuadrando === foto.clave && (
                <EditorDeEncuadre foto={foto} indice={indice}
                  cambiar={(x, y) => cambiarFoto(foto.clave, { encuadreX: x, encuadreY: y })} />
              )}
            </li>
          ))}
        </ul>
      )}

      {preparando && (
        <p className="panel__texto" role="status">
          Achicando las fotos… {preparando.hecho} de {preparando.total}
        </p>
      )}
      {rechazos.map((rechazo) => <p key={rechazo} className="campo__error" role="alert">{rechazo}</p>)}
      {error && <p className="campo__error" role="alert">{error}</p>}

      {lugar > 0 && (
        <div className="campo">
          <label className="btn btn-secondary lookbook-admin__subir">
            Agregar fotos
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={elegir}
              disabled={deshabilitado || preparando !== null} />
          </label>
          <p className="campo__ayuda">
            Desde la compu o el celular. Se achican solas (1600 px, WebP) y se les borran los datos de la cámara.
          </p>
        </div>
      )}
    </fieldset>
  )
}

export default EditorDeFotos

// HU-45 CA4: el encuadre es el punto de la foto que tiene que quedar a la vista cuando la página la recorta. Se elige
// tocando la foto o con las flechas, y al lado se ve cómo queda en una página.
function EditorDeEncuadre({ foto, indice, cambiar }: { foto: FotoEnEdicion; indice: number; cambiar: (x: number, y: number) => void }) {
  const limitar = (valor: number) => Math.round(Math.min(100, Math.max(0, valor)))

  function tocar(evento: MouseEvent<HTMLDivElement>) {
    const caja = evento.currentTarget.getBoundingClientRect()
    cambiar(limitar(((evento.clientX - caja.left) / caja.width) * 100), limitar(((evento.clientY - caja.top) / caja.height) * 100))
  }

  function tecla(evento: KeyboardEvent<HTMLDivElement>) {
    const pasos: Record<string, [number, number]> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }
    const paso = pasos[evento.key]
    if (paso) {
      evento.preventDefault()
      cambiar(limitar(foto.encuadreX + paso[0]), limitar(foto.encuadreY + paso[1]))
    }
  }

  return (
    <div className="lookbook-admin__encuadre">
      <div
        className="lookbook-admin__encuadre-foto"
        role="slider"
        tabIndex={0}
        aria-label={`Encuadre de la foto ${indice + 1}`}
        aria-valuetext={`${foto.encuadreX} % desde la izquierda, ${foto.encuadreY} % desde arriba`}
        aria-valuenow={foto.encuadreX}
        aria-valuemin={0}
        aria-valuemax={100}
        onClick={tocar}
        onKeyDown={tecla}
      >
        <img src={foto.vista} alt="" draggable={false} />
        <span className="lookbook-admin__punto" style={{ left: `${foto.encuadreX}%`, top: `${foto.encuadreY}%` }} />
      </div>
      <div className="lookbook-admin__encuadre-muestra">
        <img src={foto.vista} alt="" draggable={false}
          style={{ objectPosition: `${foto.encuadreX}% ${foto.encuadreY}%` }} />
        <p className="campo__ayuda">Así queda en la página. Tocá la foto (o usá las flechas) donde está lo importante.</p>
      </div>
    </div>
  )
}
