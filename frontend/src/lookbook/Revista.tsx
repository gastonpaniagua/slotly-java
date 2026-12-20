import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

import { cargarFuente, variablesDeColor } from './estilos'
import { montarLibro, type Libro } from './libro'
import PaginaDeLaRevista, { type AccionesDeLaRevista, type DatosDeLaRevista } from './PaginaDeLaRevista'
import { armarPaginas, etiquetaDePagina } from './paginas'
import './revista.css'

type Props = {
  datos: DatosDeLaRevista
}

function prefiereMenosMovimiento(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// La revista "Nuestros trabajos" (HU-40, HU-41, HU-47): page-flip arma el libro con las páginas que dibuja React.
function Revista({ datos }: Props) {
  const { revista } = datos
  const paginas = useMemo(() => armarPaginas(revista.trabajos), [revista.trabajos])
  const total = paginas.length
  // Qué páginas hay y en qué orden. page-flip se lleva los nodos de las páginas, y React, al sacar o agregar una,
  // la busca donde la dejó: si cambia la lista (vista previa del panel), se reemplaza el libro entero (key) y se
  // vuelve a armar. Si solo cambia lo de adentro de una página (un precio, un nombre), React lo actualiza en su lugar.
  const firma = paginas.map((p) => (p.tipo === 'trabajo' ? p.trabajo.id : p.tipo)).join('|')

  const seccion = useRef<HTMLElement>(null)
  const escenario = useRef<HTMLDivElement>(null)
  const fuente = useRef<HTMLDivElement>(null)
  const libro = useRef<Libro | null>(null)

  // HU-47 CA1: el libro se arma y la portada se baja recién cuando la sección se acerca a la pantalla.
  const [cerca, setCerca] = useState(false)
  // HU-47 CA3: si page-flip no se puede armar, quedan los trabajos en una lista.
  const [falla, setFalla] = useState(false)
  const [pagina, setPagina] = useState(0)
  const [dosPaginas, setDosPaginas] = useState(false)
  // Páginas cuyas fotos ya se pueden pedir: la portada y, a medida que se hojea, la visible y la siguiente.
  const [vistas, setVistas] = useState<ReadonlySet<number>>(() => new Set([0]))
  const [pantallaCompleta, setPantallaCompleta] = useState(false)

  useEffect(() => {
    const elemento = seccion.current
    if (!elemento || typeof IntersectionObserver === 'undefined') {
      setCerca(true)
      return
    }
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) {
        setCerca(true)
        observador.disconnect()
      }
    }, { rootMargin: '300px 0px' })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    if (cerca) {
      cargarFuente(revista.estilo)
    }
  }, [cerca, revista.estilo])

  useEffect(() => {
    const contenedor = escenario.current
    const origen = fuente.current
    if (!cerca || !contenedor || !origen) {
      return
    }
    // Se monta en el cuadro siguiente, con la sección ya dibujada: page-flip mide el ancho disponible al arrancar.
    const cuadro = requestAnimationFrame(() => {
      try {
        libro.current = montarLibro(contenedor, origen, {
          sinAnimacion: prefiereMenosMovimiento(),
          alPasar: (indice) => {
            setPagina(indice)
            setVistas((anteriores) => {
              const nuevas = new Set(anteriores)
              for (let i = indice - 1; i <= indice + 3; i++) {
                nuevas.add(i)
              }
              return nuevas
            })
          },
          alCambiarOrientacion: (orientacion) => setDosPaginas(orientacion === 'landscape'),
        })
      } catch (error) {
        console.error('No se pudo armar la revista', error)
        setFalla(true)
      }
    })
    return () => {
      cancelAnimationFrame(cuadro)
      libro.current?.destruir()
      libro.current = null
      setPagina(0)
    }
  }, [cerca, firma])

  // HU-40 CA7: la pantalla completa se puede cerrar con Escape; el botón se entera por este evento.
  useEffect(() => {
    const alCambiar = () => setPantallaCompleta(document.fullscreenElement === seccion.current)
    document.addEventListener('fullscreenchange', alCambiar)
    return () => document.removeEventListener('fullscreenchange', alCambiar)
  }, [])

  const acciones: AccionesDeLaRevista = {
    abrir: () => libro.current?.siguiente(),
    volverAPortada: () => libro.current?.irA(0),
    irA: (indice) => libro.current?.irA(indice),
  }

  function alternarPantallaCompleta() {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      seccion.current?.requestFullscreen().catch(() => undefined)
    }
  }

  function alApretarTecla(evento: KeyboardEvent) {
    const accion = {
      ArrowRight: () => libro.current?.siguiente(),
      ArrowLeft: () => libro.current?.anterior(),
      Home: () => libro.current?.irA(0),
      End: () => libro.current?.irA(total - 1),
    }[evento.key]
    if (accion) {
      evento.preventDefault()
      accion()
    }
  }

  const armada = cerca && !falla
  const conPantallaCompleta = armada && typeof document !== 'undefined' && document.fullscreenEnabled
  const estilo = variablesDeColor(revista) as CSSProperties

  return (
    <section
      ref={seccion}
      className={`revista revista--${revista.estilo}`}
      style={estilo}
      aria-labelledby="titulo-revista"
    >
      <header className="revista__intro">
        <h2 id="titulo-revista" className="revista__titulo">Nuestros trabajos</h2>
        <p className="revista__bajada">{revista.titulo}</p>
        {revista.subtitulo && <p className="revista__subtitulo">{revista.subtitulo}</p>}
        {armada && <p className="revista__ayuda">Pasá las páginas y descubrí tu estilo.</p>}
      </header>

      <div
        key={firma}
        className="revista__libro"
        tabIndex={armada ? 0 : undefined}
        role={armada ? 'group' : undefined}
        aria-roledescription={armada ? 'revista' : undefined}
        aria-label={armada ? `${revista.nombre}. Usá las flechas del teclado para pasar las páginas.` : undefined}
        onKeyDown={armada ? alApretarTecla : undefined}
      >
        <div ref={escenario} className="revista__escenario" />
        <div ref={fuente} className={falla ? 'revista__lista' : 'revista__fuente'}>
          {paginas.map((p, indice) => (
            <PaginaDeLaRevista
              key={p.tipo === 'trabajo' ? p.trabajo.id : `${p.tipo}-${indice}`}
              pagina={p}
              indice={indice}
              paginas={paginas}
              datos={datos}
              cargar={falla ? 'cuando-se-vea' : cerca && vistas.has(indice) ? 'ya' : 'no'}
              acciones={acciones}
            />
          ))}
        </div>
      </div>

      {armada && (
        <div className="revista__controles">
          <button type="button" className="revista__flecha" onClick={() => libro.current?.anterior()}
            disabled={pagina === 0} aria-label="Página anterior">
            <span aria-hidden="true">‹</span>
          </button>
          <p className="revista__contador" aria-live="polite">{etiquetaDePagina(pagina, total, dosPaginas)}</p>
          <button type="button" className="revista__flecha" onClick={() => libro.current?.siguiente()}
            disabled={pagina >= total - 1} aria-label="Página siguiente">
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}
      {armada && (
        <div className="revista__acciones">
          <button type="button" className="link" onClick={() => libro.current?.irA(0)} disabled={pagina === 0}>
            Volver a la portada
          </button>
          {conPantallaCompleta && (
            <button type="button" className="link" onClick={alternarPantallaCompleta}>
              {pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default Revista
