import { useState } from 'react'
import { Link } from 'react-router'

import type { FotoDelTrabajo, LocalPublico, Lookbook } from '../api/tipos'
import { formatearDuracion, formatearPrecio, linkDeWhatsApp } from '../formato'
import { esDura, fotoConPapel, fotoDePortada, type Pagina } from './paginas'

// Las páginas de la revista (HU-40, HU-41). Cada una es un div que page-flip mueve y anima: su clase y su
// data-density no cambian nunca (page-flip les suma las suyas). Lo que sí cambia, como las fotos que se cargan al
// acercarse, va adentro.
//
// Los botones y links de las páginas tienen que ser el elemento tocado para que page-flip no dé vuelta la hoja: el
// CSS les saca el puntero a lo que tengan adentro.

export type DatosDeLaRevista = {
  revista: Lookbook
  local: Pick<LocalPublico, 'nombre' | 'logoUrl' | 'whatsapp' | 'instagram' | 'tiktok' | 'facebook'>
  puedeReservar: boolean
}

export type Carga = 'no' | 'ya' | 'cuando-se-vea'

export type AccionesDeLaRevista = {
  abrir(): void
  volverAPortada(): void
  irA(pagina: number): void
}

type Props = {
  pagina: Pagina
  indice: number
  paginas: Pagina[]
  datos: DatosDeLaRevista
  // Cuándo se piden sus fotos: "no" todavía (queda el fondo), "ya" (página cercana o vista) o "cuando-se-vea" (en la
  // lista simple, la carga diferida del navegador).
  cargar: Carga
  acciones: AccionesDeLaRevista
}

function PaginaDeLaRevista({ pagina, indice, paginas, datos, cargar, acciones }: Props) {
  return (
    <div className={`rv-pagina rv-pagina--${pagina.tipo}`} data-density={esDura(pagina) ? 'hard' : 'soft'}>
      {pagina.tipo === 'portada' && <Portada datos={datos} cargar={cargar} acciones={acciones} />}
      {pagina.tipo === 'guarda' && pagina.lado === 'inicio' && (
        <Sumario paginas={paginas} datos={datos} acciones={acciones} />
      )}
      {pagina.tipo === 'guarda' && pagina.lado === 'fin' && <GuardaFinal datos={datos} />}
      {pagina.tipo === 'trabajo' && (
        <PaginaTrabajo pagina={pagina} datos={datos} cargar={cargar} lado={indice % 2 === 1 ? 'izquierda' : 'derecha'} />
      )}
      {pagina.tipo === 'relleno' && <Relleno folio={pagina.folio} datos={datos} />}
      {pagina.tipo === 'contraportada' && <Contraportada datos={datos} acciones={acciones} />}
    </div>
  )
}

export default PaginaDeLaRevista

// Una foto encuadrada como la dejó el local. Si no carga (borrada, sin conexión), queda un fondo con el nombre del
// trabajo en vez del ícono de imagen rota (HU-41 CA4).
function Foto({ url, alt, reemplazo, encuadre, cargar, className }: {
  url: string
  alt: string
  reemplazo: string
  encuadre?: Pick<FotoDelTrabajo, 'encuadreX' | 'encuadreY'>
  cargar: Carga
  className?: string
}) {
  const [rota, setRota] = useState(false)
  const clase = `rv-foto${className ? ` ${className}` : ''}`
  if (rota || cargar === 'no') {
    return (
      <div className={`${clase} rv-foto--vacia`} role={rota ? 'img' : undefined} aria-label={rota ? alt : undefined}>
        {rota && <span className="rv-foto__reemplazo">{reemplazo}</span>}
      </div>
    )
  }
  return (
    <div className={clase}>
      <img
        src={url}
        alt={alt}
        decoding="async"
        loading={cargar === 'cuando-se-vea' ? 'lazy' : 'eager'}
        draggable={false}
        style={encuadre ? { objectPosition: `${encuadre.encuadreX}% ${encuadre.encuadreY}%` } : undefined}
        onError={() => setRota(true)}
      />
    </div>
  )
}

function Marca({ datos }: { datos: DatosDeLaRevista }) {
  const { local } = datos
  return local.logoUrl ? (
    <img className="rv-marca" src={local.logoUrl} alt="" draggable={false} />
  ) : (
    <span className="rv-marca rv-marca--inicial" aria-hidden="true">{local.nombre.charAt(0).toUpperCase()}</span>
  )
}

function Portada({ datos, cargar, acciones }: { datos: DatosDeLaRevista; cargar: Carga; acciones: AccionesDeLaRevista }) {
  const { revista, local } = datos
  const foto = fotoDePortada(revista.portadaUrl, revista.trabajos)
  return (
    <div className={`rv-portada${foto ? ' rv-portada--con-foto' : ''}`}>
      {foto && (
        <Foto url={foto.url} alt="" reemplazo={revista.nombre} encuadre={foto} cargar={cargar} className="rv-portada__foto" />
      )}
      <div className="rv-portada__velo" />
      <div className="rv-portada__arriba">
        <Marca datos={datos} />
        <span className="rv-portada__local">{local.nombre}</span>
        {revista.edicion && <span className="rv-portada__edicion">{revista.edicion}</span>}
      </div>
      <div className="rv-portada__abajo">
        <p className="rv-portada__nombre">{revista.nombre}</p>
        {revista.lema && <p className="rv-portada__lema">{revista.lema}</p>}
        <button type="button" className="rv-boton" onClick={acciones.abrir}>Abrir la revista</button>
      </div>
    </div>
  )
}

// El interior de la tapa: el sumario, con un botón a cada trabajo.
const MAXIMO_EN_SUMARIO = 10

function Sumario({ paginas, datos, acciones }: { paginas: Pagina[]; datos: DatosDeLaRevista; acciones: AccionesDeLaRevista }) {
  const entradas = paginas.flatMap((pagina, indice) => (pagina.tipo === 'trabajo' ? [{ pagina, indice }] : []))
  const visibles = entradas.slice(0, MAXIMO_EN_SUMARIO)
  return (
    <div className="rv-sumario">
      <p className="rv-sumario__titulo">En esta edición</p>
      <p className="rv-sumario__bajada">{datos.revista.titulo}</p>
      <ol className="rv-sumario__lista">
        {visibles.map(({ pagina, indice }) => (
          <li key={pagina.trabajo.id}>
            <button type="button" className="rv-sumario__entrada" onClick={() => acciones.irA(indice)}>
              <span className="rv-sumario__nombre">{pagina.trabajo.nombre}</span>
              <span className="rv-sumario__folio">{pagina.folio}</span>
            </button>
          </li>
        ))}
      </ol>
      {entradas.length > visibles.length && (
        <p className="rv-sumario__mas">Y {entradas.length - visibles.length} trabajos más adentro.</p>
      )}
    </div>
  )
}

function PaginaTrabajo({ pagina, datos, cargar, lado }: {
  pagina: Extract<Pagina, { tipo: 'trabajo' }>
  datos: DatosDeLaRevista
  cargar: Carga
  lado: 'izquierda' | 'derecha'
}) {
  const { trabajo, composicion, folio } = pagina
  const principal = fotoConPapel(trabajo, 'principal') ?? trabajo.fotos[0]
  const alt = (foto: FotoDelTrabajo, detalle?: string) =>
    foto.textoAlternativo ?? `${trabajo.nombre}${detalle ? ` (${detalle})` : ''}`

  let fotos = null
  if (composicion === 'antes_despues') {
    const antes = fotoConPapel(trabajo, 'antes')!
    const despues = fotoConPapel(trabajo, 'despues')!
    fotos = (
      <div className="rv-trabajo__fotos rv-trabajo__fotos--antes-despues">
        <figure>
          <Foto url={antes.url} alt={alt(antes, 'antes')} reemplazo={trabajo.nombre} encuadre={antes} cargar={cargar} />
          <figcaption>Antes</figcaption>
        </figure>
        <figure>
          <Foto url={despues.url} alt={alt(despues, 'después')} reemplazo={trabajo.nombre} encuadre={despues} cargar={cargar} />
          <figcaption>Después</figcaption>
        </figure>
      </div>
    )
  } else if (composicion === 'detalles') {
    const extras = trabajo.fotos.filter((foto) => foto !== principal).slice(0, 3)
    fotos = (
      <div className="rv-trabajo__fotos rv-trabajo__fotos--detalles">
        <Foto url={principal.url} alt={alt(principal)} reemplazo={trabajo.nombre} encuadre={principal} cargar={cargar}
          className="rv-trabajo__principal" />
        <div className="rv-trabajo__extras">
          {extras.map((foto, i) => (
            <Foto key={foto.url} url={foto.url} alt={alt(foto, `detalle ${i + 1}`)} reemplazo={trabajo.nombre} encuadre={foto} cargar={cargar} />
          ))}
        </div>
      </div>
    )
  } else if (principal) {
    fotos = (
      <div className={`rv-trabajo__fotos rv-trabajo__fotos--${composicion}`}>
        <Foto url={principal.url} alt={alt(principal)} reemplazo={trabajo.nombre} encuadre={principal} cargar={cargar}
          className="rv-trabajo__principal" />
      </div>
    )
  }

  return (
    <article className={`rv-trabajo rv-trabajo--${composicion} rv-trabajo--${lado}`} aria-label={trabajo.nombre}>
      {fotos}
      <div className="rv-trabajo__texto">
        {(trabajo.categoria || trabajo.destacado || trabajo.demo) && (
          <div className="rv-trabajo__etiquetas">
            {trabajo.categoria && <span className="rv-trabajo__categoria">{trabajo.categoria}</span>}
            {trabajo.destacado && <span className="rv-chip">Destacado</span>}
            {/* HU-47: las fotos de la demo son ilustrativas, no trabajos del local. */}
            {trabajo.demo && <span className="rv-chip rv-chip--demo">Foto ilustrativa</span>}
          </div>
        )}
        {/* Un nombre largo (hasta 60 letras) va más chico, para que el botón entre siempre en la página. */}
        <h3 className={`rv-trabajo__nombre${trabajo.nombre.length > 28 ? ' rv-trabajo__nombre--largo' : ''}`}>
          {trabajo.nombre}
        </h3>
        {trabajo.descripcion && <p className="rv-trabajo__descripcion">{trabajo.descripcion}</p>}
        {(trabajo.profesional || trabajo.servicio) && (
          <dl className="rv-trabajo__datos">
            {trabajo.profesional && (
              <div>
                <dt>Por</dt>
                <dd>{trabajo.profesional}</dd>
              </div>
            )}
            {trabajo.servicio && (
              <div>
                <dt className="solo-lectores">Servicio</dt>
                <dd>
                  {trabajo.servicio.nombre} · {formatearPrecio(trabajo.servicio.precio)} ·{' '}
                  {formatearDuracion(trabajo.servicio.duracionMin)}
                </dd>
              </div>
            )}
          </dl>
        )}
        {/* HU-42: la reserva de siempre, con el estilo como referencia. */}
        {datos.puedeReservar && (
          <Link className="rv-boton rv-trabajo__quiero" to={`/reservar/servicios?estilo=${trabajo.id}`}>
            Quiero este corte
          </Link>
        )}
      </div>
      <span className="rv-folio" aria-hidden="true">{folio}</span>
    </article>
  )
}

function Relleno({ folio, datos }: { folio: number; datos: DatosDeLaRevista }) {
  return (
    <div className="rv-relleno">
      <Marca datos={datos} />
      <p className="rv-relleno__texto">Tu próximo estilo puede estar en esta página.</p>
      <span className="rv-folio" aria-hidden="true">{folio}</span>
    </div>
  )
}

function GuardaFinal({ datos }: { datos: DatosDeLaRevista }) {
  return (
    <div className="rv-guarda-final">
      <Marca datos={datos} />
      <p className="rv-guarda-final__nombre">{datos.revista.nombre}</p>
      <p className="rv-guarda-final__local">{datos.local.nombre}</p>
    </div>
  )
}

function Contraportada({ datos, acciones }: { datos: DatosDeLaRevista; acciones: AccionesDeLaRevista }) {
  const { revista, local, puedeReservar } = datos
  const redes = [
    local.whatsapp && { nombre: 'WhatsApp', url: linkDeWhatsApp(local.whatsapp) },
    local.instagram && { nombre: `Instagram @${local.instagram}`, url: `https://www.instagram.com/${local.instagram}` },
    local.tiktok && { nombre: `TikTok @${local.tiktok}`, url: `https://www.tiktok.com/@${local.tiktok}` },
    local.facebook && { nombre: 'Facebook', url: `https://www.facebook.com/${local.facebook}` },
  ].filter((red): red is { nombre: string; url: string } => !!red)

  return (
    <div className="rv-contraportada">
      <p className="rv-contraportada__texto">{revista.textoContraportada}</p>
      {puedeReservar && (
        <Link className="rv-boton rv-boton--grande" to="/reservar/servicios">Reservar mi turno</Link>
      )}
      <button type="button" className="rv-boton rv-boton--borde" onClick={acciones.volverAPortada}>
        Volver a la portada
      </button>
      {redes.length > 0 && (
        <ul className="rv-contraportada__redes">
          {redes.map((red) => (
            <li key={red.nombre}>
              <a href={red.url} target="_blank" rel="noopener noreferrer">{red.nombre}</a>
            </li>
          ))}
        </ul>
      )}
      <p className="rv-contraportada__local">{local.nombre}</p>
    </div>
  )
}
