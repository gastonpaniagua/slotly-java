import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

import { IconoAnterior, IconoPantallaCompleta, IconoSiguiente } from '../Iconos'
import EnEstaEdicion from './EnEstaEdicion'
import { cargarFuente, variablesDeColor } from './estilos'
import { montarLibro, type Libro } from './libro'
import PaginaDeLaRevista, { type AccionesDeLaRevista, type DatosDeLaRevista } from './PaginaDeLaRevista'
import { aLaVista, armarPaginas, etiquetaCorta, etiquetaDePagina, posturaDe, type Postura } from './paginas'
import './revista.css'

type Props = {
  datos: DatosDeLaRevista
}

const MENOS_MOVIMIENTO = '(prefers-reduced-motion: reduce)'
// Lo que se espera, como mucho, a que la vista llegue a la revista antes de girar la hoja.
const ESPERA_DEL_DESPLAZAMIENTO = 900

function prefiereMenosMovimiento(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(MENOS_MOVIMIENTO).matches
}

// La revista "Nuestros trabajos" (HU-40, HU-41, HU-47): page-flip arma el libro con las páginas que dibuja React.
// A doble página en escritorio y tablet, y de a una en el celular (revista.css le da el ancho y page-flip decide).
// Cerrada, la tapa ocupa media doble página: se corre al centro, y vuelve a su lugar mientras gira la hoja.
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
  const marco = useRef<HTMLDivElement>(null)
  const libro = useRef<Libro | null>(null)

  // HU-47 CA1: el libro se arma y la portada se baja recién cuando la sección se acerca a la pantalla.
  const [cerca, setCerca] = useState(false)
  // HU-47 CA3: si page-flip no se puede armar, quedan los trabajos en una lista.
  const [falla, setFalla] = useState(false)
  const [pagina, setPagina] = useState(0)
  const [dosPaginas, setDosPaginas] = useState(false)
  // Mientras gira una hoja, cómo va a quedar la revista.
  const [girandoA, setGirandoA] = useState<Postura | null>(null)
  // El corte que se tocó en "En esta edición", mientras siga a la vista: se marca solo ese.
  const [tocado, setTocado] = useState<number | null>(null)
  // Cancela la hoja que espera a que la vista llegue a la revista.
  const cancelarEspera = useRef<() => void>(() => undefined)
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
    const cantidad = origen.children.length
    // Se monta en el cuadro siguiente, con la sección ya dibujada: page-flip mide el ancho disponible al arrancar.
    const cuadro = requestAnimationFrame(() => {
      try {
        libro.current = montarLibro(contenedor, origen, {
          sinAnimacion: prefiereMenosMovimiento(),
          alPasar: (indice, dos) => {
            setPagina(indice)
            setTocado((corte) => (corte !== null && aLaVista(corte, indice, cantidad, dos) ? corte : null))
            setVistas((anteriores) => {
              const nuevas = new Set(anteriores)
              for (let i = indice - 1; i <= indice + 3; i++) {
                nuevas.add(i)
              }
              return nuevas
            })
          },
          alGirar: setGirandoA,
          alCambiarOrientacion: (orientacion) => setDosPaginas(orientacion === 'landscape'),
        })
      } catch (error) {
        console.error('No se pudo armar la revista', error)
        setFalla(true)
      }
    })
    return () => {
      cancelAnimationFrame(cuadro)
      cancelarEspera.current()
      libro.current?.destruir()
      libro.current = null
      setPagina(0)
      setGirandoA(null)
      setTocado(null)
    }
  }, [cerca, firma])

  // HU-47 CA2: si se prende o apaga "reducir movimiento" con la página abierta, la revista lo respeta en el acto.
  useEffect(() => {
    const consulta = typeof window.matchMedia === 'function' ? window.matchMedia(MENOS_MOVIMIENTO) : null
    const alCambiar = () => libro.current?.animar(!prefiereMenosMovimiento())
    consulta?.addEventListener?.('change', alCambiar)
    return () => consulta?.removeEventListener?.('change', alCambiar)
  }, [])

  // HU-40 CA7: la pantalla completa se puede cerrar con Escape; el botón se entera por este evento.
  useEffect(() => {
    const alCambiar = () => setPantallaCompleta(document.fullscreenElement === seccion.current)
    document.addEventListener('fullscreenchange', alCambiar)
    return () => document.removeEventListener('fullscreenchange', alCambiar)
  }, [])

  // Todo lo que mueve la revista pasa por acá: lo último que se pidió reemplaza a lo que estaba esperando.
  function mover(accion: (libro: Libro) => void) {
    cancelarEspera.current()
    if (libro.current) {
      accion(libro.current)
    }
  }
  const siguiente = () => mover((l) => l.siguiente())
  const anterior = () => mover((l) => l.anterior())
  const irA = (indice: number) => mover((l) => l.irA(indice))

  const acciones: AccionesDeLaRevista = { abrir: siguiente, volverAPortada: () => irA(0), irA }

  // Desde "En esta edición". Si la revista no se ve entera, primero se la trae a la pantalla, así se ve girar la hoja.
  function abrirEn(indice: number, corte: number | null) {
    // Las fotos se piden ya: page-flip recién avisa el cambio cuando la hoja terminó de girar.
    setVistas((anteriores) => new Set([...anteriores, indice - 1, indice, indice + 1]))
    const lugar = marco.current?.getBoundingClientRect()
    const seVe = !lugar || (lugar.top >= 0 && lugar.bottom <= window.innerHeight)
    const deUna = prefiereMenosMovimiento()
    if (seVe || deUna) {
      irA(indice)
    } else {
      cancelarEspera.current()
      const abrir = () => irA(indice)
      const reloj = window.setTimeout(abrir, ESPERA_DEL_DESPLAZAMIENTO)
      document.addEventListener('scrollend', abrir, { once: true })
      cancelarEspera.current = () => {
        window.clearTimeout(reloj)
        document.removeEventListener('scrollend', abrir)
      }
    }
    setTocado(corte)
    marco.current?.scrollIntoView?.({ block: 'nearest', behavior: deUna ? 'auto' : 'smooth' })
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
      ArrowRight: siguiente,
      ArrowLeft: anterior,
      Home: () => irA(0),
      End: () => irA(total - 1),
    }[evento.key]
    if (accion) {
      evento.preventDefault()
      accion()
    }
  }

  const postura = posturaDe(pagina, total)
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
      <div className="revista__contenido">
        <header className="revista__intro">
          <div className="revista__texto">
            <h2 id="titulo-revista" className="revista__titulo">Nuestros trabajos</h2>
            <p className="revista__bajada">{revista.titulo}</p>
            {revista.subtitulo && <p className="revista__subtitulo">{revista.subtitulo}</p>}
          </div>
          {!falla && (
            <EnEstaEdicion paginas={paginas} cargar={cerca}
              marcado={(indice) => (tocado === null ? aLaVista(indice, pagina, total, dosPaginas) : tocado === indice)}
              abrirCorte={(indice) => abrirEn(indice, indice)} abrirSumario={(indice) => abrirEn(indice, null)} />
          )}
        </header>

        <div className="revista__lado">
          <div
            key={firma}
            ref={marco}
            className="revista__libro"
            data-postura={girandoA ?? postura}
            data-gira-tapa={(girandoA !== null && (girandoA !== 'abierta' || postura !== 'abierta')) || undefined}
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
              <div className="revista__paginado">
                <button type="button" className="revista__flecha" onClick={anterior}
                  disabled={pagina === 0} aria-label="Página anterior">
                  <IconoAnterior />
                </button>
                {/* En el celular no entra el texto largo: el CSS muestra el corto (data-corto). */}
                <p className="revista__contador" aria-live="polite" data-corto={etiquetaCorta(pagina, total)}>
                  <span>{etiquetaDePagina(pagina, total, dosPaginas)}</span>
                </p>
                <button type="button" className="revista__flecha" onClick={siguiente}
                  disabled={pagina >= total - 1} aria-label="Página siguiente">
                  <IconoSiguiente />
                </button>
              </div>
              {conPantallaCompleta && (
                <button type="button" className="revista__completa" onClick={alternarPantallaCompleta}>
                  <IconoPantallaCompleta />
                  {pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Revista
