import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'

import { guardarApariencia, subirImagen, verApariencia } from '../api/admin'
import type { Apariencia, LocalPublico } from '../api/tipos'
import './apariencia.css'
import { esUnColor } from './coloresSugeridos'
import ElegirColor from './ElegirColor'
import FondoDePortada, { type FotoNueva } from './FondoDePortada'
import { useDispositivoEnOscuro } from './modo'
import { useSesion } from './sesion'
import { VistaDeLaWeb, VistaDelPanel } from './VistasDeApariencia'

const MODOS: { valor: Apariencia['modoPanel']; nombre: string; detalle: string }[] = [
  { valor: 'claro', nombre: 'Claro', detalle: 'Para un local con mucha luz.' },
  { valor: 'oscuro', nombre: 'Oscuro', detalle: 'Cansa menos de noche.' },
  { valor: 'auto', nombre: 'Automático', detalle: 'Como esté cada dispositivo.' },
]

const COLOR_INVALIDO = 'El color tiene que ser como #2e7d32.'

// Los colores, el logo y la portada de la web, y el color y el modo del panel (HU-56 y HU-58). Al guardar, el panel
// y la web de esta pestaña los toman en el acto.
function PaginaApariencia({ local }: { local: Pick<LocalPublico, 'nombre' | 'descripcion'> }) {
  const { sesionPerdida, aparienciaGuardada } = useSesion()
  const [datos, setDatos] = useState<Apariencia | null>(null)
  // "Otro color" para el panel puede estar elegido con el código a medio escribir: va aparte del valor.
  const [panelAparte, setPanelAparte] = useState(false)
  const [fotoNueva, setFotoNueva] = useState<FotoNueva | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const dispositivoEnOscuro = useDispositivoEnOscuro()

  useEffect(() => {
    let vigente = true
    verApariencia().then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'ok') {
        setDatos(resultado.datos)
        setPanelAparte(Boolean(resultado.datos.colorPanel))
      } else if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
      } else {
        setAviso('No pudimos cargar la apariencia.')
      }
    })
    return () => {
      vigente = false
    }
  }, [sesionPerdida])

  function cambiar(cambios: Partial<Apariencia>) {
    setDatos((actuales) => actuales && { ...actuales, ...cambios })
    setAviso(null)
    // El error de un campo se va al corregirlo.
    setErrores((e) => Object.fromEntries(Object.entries(e).filter(([campo]) => !(campo in cambios))))
  }

  const errorEn = (campo: string, mensaje: string) => setErrores((e) => ({ ...e, [campo]: mensaje }))

  async function elegirLogo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    if (!archivo) {
      return
    }
    const resultado = await subirImagen(archivo)
    if (resultado.estado === 'ok') {
      cambiar({ logoUrl: resultado.datos.url })
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      errorEn('logoUrl', resultado.estado === 'validacion' ? resultado.mensaje : 'No pudimos subir el logo.')
    }
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (datos === null) {
      return
    }
    const conFoto = datos.fondoPortada === 'foto'
    const faltan: Record<string, string> = {}
    if (!esUnColor(datos.colorAcento ?? '')) {
      faltan.colorAcento = COLOR_INVALIDO
    }
    if (panelAparte && !esUnColor(datos.colorPanel ?? '')) {
      faltan.colorPanel = COLOR_INVALIDO
    }
    if (conFoto && !fotoNueva && !datos.fondoFotoUrl) {
      faltan.fondoFotoUrl = 'Subí una foto del local o elegí color liso.'
    }
    setErrores(faltan)
    if (Object.keys(faltan).length > 0) {
      setAviso('Revisá los datos marcados.')
      return
    }
    setAviso(null)
    setEnviando(true)
    let aGuardar: Apariencia = { ...datos, colorPanel: panelAparte ? datos.colorPanel : null }
    if (conFoto && fotoNueva) {
      const subida = await subirImagen(fotoNueva.archivo)
      if (subida.estado !== 'ok') {
        setEnviando(false)
        if (subida.estado === 'sin-sesion') {
          sesionPerdida()
          return
        }
        setErrores({ fondoFotoUrl: subida.estado === 'validacion' ? subida.mensaje : 'No pudimos subir la foto.' })
        setAviso('No guardamos los cambios: falló la foto de portada.')
        return
      }
      // Ya subida: si el guardado falla, al reintentar no se sube otra vez.
      const { url } = subida.datos
      aGuardar = { ...aGuardar, fondoFotoUrl: url }
      setDatos((actuales) => actuales && { ...actuales, fondoFotoUrl: url })
      setFotoNueva(null)
    }
    const resultado = await guardarApariencia(aGuardar)
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setDatos(resultado.datos)
      aparienciaGuardada?.(resultado.datos)
      setAviso('Guardado. Tu web y el panel ya se ven así.')
    } else if (resultado.estado === 'validacion') {
      setErrores(resultado.errores)
      setAviso('Revisá los datos marcados.')
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setAviso('No pudimos guardar. Probá de nuevo.')
    }
  }

  if (datos === null) {
    return (
      <section>
        <h1 className="panel__titulo">Apariencia</h1>
        <p className="panel__texto" role={aviso ? 'alert' : 'status'}>{aviso ?? 'Cargando la apariencia…'}</p>
      </section>
    )
  }

  const color = datos.colorAcento ?? ''
  const colorPanel = panelAparte ? datos.colorPanel ?? '' : color
  const oscuro = datos.modoPanel === 'auto' ? dispositivoEnOscuro : datos.modoPanel === 'oscuro'
  const foto = fotoNueva?.vista ?? datos.fondoFotoUrl ?? null

  return (
    <form className="apariencia" onSubmit={guardar} noValidate aria-label="Apariencia">
      <div className="apariencia__barra">
        <div>
          <h1 className="panel__titulo">Apariencia</h1>
          {aviso
            ? <p className={Object.keys(errores).length > 0 ? 'campo__error' : 'reserva__aviso'} role="status">{aviso}</p>
            : <p className="panel__texto">Los colores y las imágenes de tu web y de este panel.</p>}
        </div>
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>

      <div className="apariencia__columnas">
        <div className="apariencia__columna">
          <section className="apariencia__tarjeta" aria-labelledby="titulo-color-local">
            <h2 id="titulo-color-local" className="mis-turnos__titulo">Color del local</h2>
            <p className="campo__ayuda">El de tu web de turnos.</p>
            <ElegirColor para="local" valor={color} error={errores.colorAcento} cambiar={(valor) => cambiar({ colorAcento: valor })} />
          </section>

          <fieldset className="apariencia__tarjeta">
            <legend className="mis-turnos__titulo">Color del panel</legend>
            <p className="campo__ayuda">Solo lo ven vos y tu equipo.</p>
            <div className="local__fondo-opciones">
              <label className="local__fondo-opcion">
                <input type="radio" name="colorDelPanel" checked={!panelAparte} onChange={() => setPanelAparte(false)} />
                <span>El mismo del local</span>
              </label>
              <label className="local__fondo-opcion">
                <input type="radio" name="colorDelPanel" checked={panelAparte} onChange={() => {
                  setPanelAparte(true)
                  // Arranca en el que se está viendo, para cambiarlo desde ahí.
                  cambiar({ colorPanel: datos.colorPanel || color })
                }} />
                <span>Otro color</span>
              </label>
            </div>
            {panelAparte && (
              <ElegirColor para="panel" valor={colorPanel} error={errores.colorPanel} cambiar={(valor) => cambiar({ colorPanel: valor })} />
            )}
          </fieldset>

          <fieldset className="apariencia__tarjeta">
            <legend className="mis-turnos__titulo">Modo del panel</legend>
            <p className="campo__ayuda">
              La web de turnos siempre se ve clara. Cada persona lo puede cambiar en su dispositivo, desde el menú.
            </p>
            <div className="local__fondo-opciones">
              {MODOS.map(({ valor, nombre, detalle }) => (
                <label key={valor} className="local__fondo-opcion">
                  <input type="radio" name="modoDelPanel" aria-describedby={`modo-${valor}`} aria-label={nombre}
                    checked={datos.modoPanel === valor} onChange={() => cambiar({ modoPanel: valor })} />
                  <span className="apariencia__opcion">
                    <strong>{nombre}</strong>
                    <span id={`modo-${valor}`} className="campo__ayuda">{detalle}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <section className="apariencia__tarjeta" aria-labelledby="titulo-imagenes">
            <h2 id="titulo-imagenes" className="mis-turnos__titulo">Logo y portada de la web</h2>
            <div className="campo">
              <label className="campo__etiqueta" htmlFor="local-logo">Logo</label>
              {datos.logoUrl && <img className="opcion__foto" src={datos.logoUrl} alt="Logo elegido" />}
              <input id="local-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={elegirLogo} />
              <p className="campo__ayuda">PNG, JPG o WebP de hasta 500 KB.</p>
              {datos.logoUrl && (
                <button type="button" className="link local__quitar" onClick={() => cambiar({ logoUrl: null })}>Quitar logo</button>
              )}
              {errores.logoUrl && <p className="campo__error" role="alert">{errores.logoUrl}</p>}
            </div>
            <FondoDePortada
              fondo={datos.fondoPortada}
              vista={foto}
              error={errores.fondoFotoUrl || errores.fondoPortada}
              cambiarFondo={(fondoPortada) => {
                cambiar({ fondoPortada })
                errorEn('fondoFotoUrl', '')
              }}
              elegirFoto={(nueva) => {
                setFotoNueva(nueva)
                setAviso(null)
                errorEn('fondoFotoUrl', '')
              }}
              quitarFoto={() => {
                setFotoNueva(null)
                cambiar({ fondoFotoUrl: null })
              }}
              avisarError={(mensaje) => errorEn('fondoFotoUrl', mensaje)}
            />
          </section>
        </div>

        <div className="apariencia__columna">
          <section className="apariencia__tarjeta" aria-labelledby="titulo-vista-web">
            <h2 id="titulo-vista-web" className="mis-turnos__titulo">Así queda tu web</h2>
            <VistaDeLaWeb color={color} local={{
              nombre: local.nombre,
              descripcion: local.descripcion,
              logoUrl: datos.logoUrl ?? null,
              fondoFotoUrl: datos.fondoPortada === 'foto' ? foto : null,
            }} />
          </section>
          <section className="apariencia__tarjeta" aria-labelledby="titulo-vista-panel">
            <h2 id="titulo-vista-panel" className="mis-turnos__titulo">Así queda el panel</h2>
            <VistaDelPanel color={colorPanel} oscuro={oscuro} />
          </section>
        </div>
      </div>
    </form>
  )
}

export default PaginaApariencia
