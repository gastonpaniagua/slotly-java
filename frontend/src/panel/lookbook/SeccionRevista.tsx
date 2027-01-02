import { useMemo, useState, type ChangeEvent, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode } from 'react'

import { variablesDeAcento } from '../../acento'
import { subirImagen } from '../../api/admin'
import { guardarRevista } from '../../api/lookbook'
import type { LocalPublico, RevistaAdmin, RevistaPedido } from '../../api/tipos'
import { avisosDeColor, ESTILOS, type Estilo } from '../../lookbook/estilos'
import Revista from '../../lookbook/Revista'
import { useSesion } from '../sesion'
import { prepararFoto } from './fotos'
import type { DatosDelLookbook } from './PaginaLookbook'
import { localParaVistaPrevia, revistaParaVistaPrevia, trabajosDeLaRevista } from './vistaPrevia'

type Props = {
  datos: DatosDelLookbook
  marca: Pick<LocalPublico, 'logoUrl' | 'colorAcento'>
  cambiar: (cambios: Partial<DatosDelLookbook>) => void
}

// Los textos como los escribe el admin ('' = vacío); al guardar, vacío es null.
type Textos = {
  activo: boolean
  nombre: string
  titulo: string
  subtitulo: string
  edicion: string
  lema: string
  estilo: Estilo
  colorPrincipal: string
  colorFondo: string
  colorTexto: string
  textoContraportada: string
}

type Portada = { url: string | null; archivo: File | null; vista: string | null }

function textosDe(revista: RevistaAdmin): Textos {
  return {
    activo: revista.activo,
    nombre: revista.nombre,
    titulo: revista.titulo,
    subtitulo: revista.subtitulo ?? '',
    edicion: revista.edicion ?? '',
    lema: revista.lema ?? '',
    estilo: revista.estilo,
    colorPrincipal: revista.colorPrincipal ?? '',
    colorFondo: revista.colorFondo ?? '',
    colorTexto: revista.colorTexto ?? '',
    textoContraportada: revista.textoContraportada,
  }
}

const vacioANull = (texto: string) => (texto.trim() === '' ? null : texto.trim())

function pedidoDe(textos: Textos, portadaUrl: string | null): RevistaPedido {
  return {
    activo: textos.activo,
    nombre: textos.nombre,
    titulo: textos.titulo,
    subtitulo: vacioANull(textos.subtitulo),
    edicion: vacioANull(textos.edicion),
    lema: vacioANull(textos.lema),
    portadaUrl,
    estilo: textos.estilo,
    // La API guarda los colores en minúscula (#aabbcc).
    colorPrincipal: vacioANull(textos.colorPrincipal)?.toLowerCase() ?? null,
    colorFondo: vacioANull(textos.colorFondo)?.toLowerCase() ?? null,
    colorTexto: vacioANull(textos.colorTexto)?.toLowerCase() ?? null,
    textoContraportada: textos.textoContraportada,
  }
}

const COLORES: { campo: 'colorPrincipal' | 'colorFondo' | 'colorTexto'; nombre: string; ayuda: string }[] = [
  { campo: 'colorPrincipal', nombre: 'Color principal', ayuda: 'Botones y categorías.' },
  { campo: 'colorFondo', nombre: 'Color de fondo', ayuda: 'El papel de las páginas.' },
  { campo: 'colorTexto', nombre: 'Color del texto', ayuda: 'Los textos de las páginas.' },
]

// HU-46: la identidad de la revista, con la vista previa de lo que todavía no se guardó (CA3).
function SeccionRevista({ datos, marca, cambiar }: Props) {
  const { sesionPerdida } = useSesion()
  const [textos, setTextos] = useState<Textos>(() => textosDe(datos.revista))
  const [portada, setPortada] = useState<Portada>(() => (
    { url: datos.revista.portadaUrl, archivo: null, vista: datos.revista.portadaUrl }
  ))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<string | null>(null)

  function cambiarTexto<K extends keyof Textos>(campo: K, valor: Textos[K]) {
    setTextos((anteriores) => ({ ...anteriores, [campo]: valor }))
  }

  async function elegirPortada(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) {
      return
    }
    setProgreso('Achicando la foto…')
    const resultado = await prepararFoto(archivo)
    setProgreso(null)
    if (resultado.estado === 'ok') {
      setPortada({ url: null, archivo: resultado.foto.archivo, vista: resultado.foto.vistaPrevia })
      setErrores((e) => ({ ...e, portadaUrl: '' }))
    } else {
      setErrores((e) => ({ ...e, portadaUrl: resultado.mensaje }))
    }
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setAviso(null)
    setErrores({})
    let portadaUrl = portada.url
    if (portada.archivo) {
      setProgreso('Subiendo la portada…')
      const subida = await subirImagen(portada.archivo)
      if (subida.estado !== 'ok') {
        setProgreso(null)
        if (subida.estado === 'sin-sesion') {
          sesionPerdida()
        }
        setErrores({ portadaUrl: subida.estado === 'validacion' ? subida.mensaje : 'No pudimos subir la portada.' })
        return
      }
      portadaUrl = subida.datos.url
      setPortada({ url: portadaUrl, archivo: null, vista: portadaUrl })
    }
    setProgreso('Guardando…')
    const resultado = await guardarRevista(pedidoDe(textos, portadaUrl))
    setProgreso(null)
    if (resultado.estado === 'ok') {
      cambiar({ revista: resultado.datos })
      setTextos(textosDe(resultado.datos))
      setAviso(resultado.datos.activo
        ? 'Guardado. Recargá tu web para ver la revista.'
        : 'Guardado. La revista está apagada: tus clientes no la ven.')
    } else if (resultado.estado === 'validacion') {
      setErrores(resultado.errores)
      setAviso('Revisá los datos marcados.')
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setAviso('No pudimos guardar. Probá de nuevo.')
    }
  }

  // La vista previa: lo que se está editando, con la portada aunque todavía no esté subida.
  const trabajos = useMemo(
    () => trabajosDeLaRevista(datos.trabajos, datos.categorias, datos.servicios, datos.profesionales),
    [datos.trabajos, datos.categorias, datos.servicios, datos.profesionales],
  )
  // Un objeto nuevo en cada cambio está bien: la revista vuelve a armar sus páginas solo si cambian los trabajos.
  const revistaPrevia = revistaParaVistaPrevia(pedidoDe(textos, portada.vista), trabajos)
  const avisosColor = avisosDeColor(revistaPrevia)

  function campoTexto(campo: 'nombre' | 'titulo' | 'subtitulo' | 'edicion' | 'lema' | 'textoContraportada',
    etiqueta: string, maximo: number, ayuda?: string) {
    const id = `revista-${campo}`
    return (
      <div className="campo">
        <label className="campo__etiqueta" htmlFor={id}>{etiqueta}</label>
        <input id={id} type="text" value={textos[campo]} maxLength={maximo}
          onChange={(e) => cambiarTexto(campo, e.target.value)} aria-invalid={Boolean(errores[campo])}
          aria-describedby={errores[campo] ? `error-${id}` : undefined} />
        {errores[campo]
          ? <p id={`error-${id}`} className="campo__error">{errores[campo]}</p>
          : ayuda && <p className="campo__ayuda">{ayuda}</p>}
      </div>
    )
  }

  return (
    <div className="lookbook-admin__seccion lookbook-admin__revista">
      <form className="formulario admin__formulario" onSubmit={guardar} noValidate aria-label="Configuración de la revista">
        <label className="admin__opcion lookbook-admin__activa">
          <input type="checkbox" checked={textos.activo} onChange={(e) => cambiarTexto('activo', e.target.checked)} />
          Mostrar la revista en mi web
        </label>
        {textos.activo && trabajos.length === 0 && (
          <p className="panel__texto">Todavía no hay trabajos publicados con foto: hasta entonces, no aparece.</p>
        )}

        <h2 className="mis-turnos__titulo">Textos</h2>
        {campoTexto('nombre', 'Nombre de la revista', 40, 'Va grande en la portada.')}
        {campoTexto('titulo', 'Título', 80, 'Arriba de la revista, en la home.')}
        {campoTexto('subtitulo', 'Subtítulo', 160, 'Opcional.')}
        <div className="admin__fila">
          {campoTexto('edicion', 'Edición', 20, 'Opcional. Por ejemplo, "Otoño 2026".')}
          {campoTexto('lema', 'Lema', 80, 'Opcional. Va en la portada.')}
        </div>
        {campoTexto('textoContraportada', 'Texto de la contraportada', 160)}

        <div className="campo">
          <span className="campo__etiqueta">Foto de portada</span>
          {portada.vista && <img className="lookbook-admin__portada" src={portada.vista} alt="Portada elegida" />}
          <label className="btn btn-secondary lookbook-admin__subir">
            {portada.vista ? 'Cambiar la foto' : 'Elegir una foto'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={elegirPortada} />
          </label>
          {portada.vista && (
            <button type="button" className="link" onClick={() => setPortada({ url: null, archivo: null, vista: null })}>
              Quitar: usar la del primer destacado
            </button>
          )}
          {errores.portadaUrl
            ? <p className="campo__error" role="alert">{errores.portadaUrl}</p>
            : !portada.vista && <p className="campo__ayuda">Sin foto, va la principal del primer trabajo destacado.</p>}
        </div>

        <fieldset className="lookbook-admin__estilos">
          <legend className="mis-turnos__titulo">Estilo</legend>
          {(Object.keys(ESTILOS) as Estilo[])
            .filter((estilo) => datos.revista.limites.estilos.includes(estilo))
            .map((estilo) => (
              <label key={estilo} className={`lookbook-admin__estilo lookbook-admin__estilo--${estilo}`}>
                <input type="radio" name="estilo" value={estilo} checked={textos.estilo === estilo}
                  onChange={() => cambiarTexto('estilo', estilo)} />
                <span className="lookbook-admin__muestra" aria-hidden="true"
                  style={{ background: ESTILOS[estilo].papel, color: ESTILOS[estilo].tinta, borderColor: ESTILOS[estilo].principal }}>
                  Aa
                </span>
                <span>
                  <span className="admin__nombre">{ESTILOS[estilo].nombre}</span>
                  <span className="admin__detalle">{ESTILOS[estilo].descripcion}</span>
                </span>
              </label>
            ))}
          {errores.estilo && <p className="campo__error">{errores.estilo}</p>}
        </fieldset>

        <fieldset className="lookbook-admin__colores">
          <legend className="mis-turnos__titulo">Colores</legend>
          <p className="campo__ayuda">Opcionales: vacíos, van los del estilo.</p>
          {COLORES.map(({ campo, nombre, ayuda }) => {
            const valor = textos[campo]
            const deFabrica = { colorPrincipal: ESTILOS[textos.estilo].principal, colorFondo: ESTILOS[textos.estilo].papel,
              colorTexto: ESTILOS[textos.estilo].tinta }[campo]
            return (
              <div key={campo} className="campo">
                <label className="campo__etiqueta" htmlFor={`revista-${campo}`}>{nombre}</label>
                <div className="local__color">
                  <input type="color" aria-label={`Elegir ${nombre.toLowerCase()}`}
                    value={/^#[0-9a-fA-F]{6}$/.test(valor) ? valor : deFabrica}
                    onChange={(e) => cambiarTexto(campo, e.target.value)} />
                  <input id={`revista-${campo}`} type="text" value={valor} placeholder={deFabrica}
                    onChange={(e) => cambiarTexto(campo, e.target.value)} aria-invalid={Boolean(errores[campo])} />
                  {valor && (
                    <button type="button" className="link" onClick={() => cambiarTexto(campo, '')}>Usar el del estilo</button>
                  )}
                </div>
                {errores[campo] ? <p className="campo__error">{errores[campo]}</p> : <p className="campo__ayuda">{ayuda}</p>}
              </div>
            )
          })}
          {avisosColor.map((avisoColor) => <p key={avisoColor} className="campo__error" role="status">{avisoColor}</p>)}
        </fieldset>

        {progreso && <p className="panel__texto" role="status">{progreso}</p>}
        {aviso && <p className={Object.keys(errores).length > 0 ? 'campo__error' : 'reserva__aviso'} role="status">{aviso}</p>}
        <div className="turno__acciones">
          <button type="submit" className="btn btn-primary" disabled={progreso !== null}>
            {progreso !== null ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>

      <VistaPrevia colorDeLaWeb={marca.colorAcento}>
        {trabajos.length === 0 ? (
          <p className="panel__texto">Publicá un trabajo con foto principal para ver la revista.</p>
        ) : (
          <Revista datos={{ revista: revistaPrevia, local: localParaVistaPrevia(datos.local, marca.logoUrl), puedeReservar: true }} />
        )}
      </VistaPrevia>
    </div>
  )
}

export default SeccionRevista

// HU-46 CA3: la revista en un marco del ancho de una compu o de un celular. Cada formato la vuelve a armar (key):
// page-flip mide el ancho solo al armarse y al cambiar el tamaño de la ventana.
function VistaPrevia({ colorDeLaWeb, children }: { colorDeLaWeb: string | null; children: ReactNode }) {
  const [formato, setFormato] = useState<'escritorio' | 'celular'>('escritorio')

  // En la vista previa los links no llevan a ningún lado: sacarían al admin del panel con cambios sin guardar.
  function frenarLinks(evento: MouseEvent) {
    if ((evento.target as HTMLElement).closest('a')) {
      evento.preventDefault()
    }
  }

  return (
    <section className="lookbook-admin__vista-previa" aria-labelledby="titulo-vista-previa">
      <div className="admin__barra">
        <h2 id="titulo-vista-previa" className="mis-turnos__titulo">Vista previa</h2>
        <div className="agenda__vistas" role="group" aria-label="Formato de la vista previa">
          {(['escritorio', 'celular'] as const).map((f) => (
            <button key={f} type="button" className="agenda__vista" aria-pressed={formato === f} onClick={() => setFormato(f)}>
              {f === 'escritorio' ? 'Compu' : 'Celular'}
            </button>
          ))}
        </div>
      </div>
      <p className="campo__ayuda">Con los cambios sin guardar. Los botones de la revista no llevan a ningún lado acá.</p>
      <div key={formato} className={`tema-claro lookbook-admin__marco lookbook-admin__marco--${formato}`}
        style={variablesDeAcento(colorDeLaWeb) as CSSProperties} onClickCapture={frenarLinks}>
        {children}
      </div>
    </section>
  )
}
