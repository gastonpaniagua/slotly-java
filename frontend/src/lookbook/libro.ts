/*! page-flip 2.0.7 (StPageFlip) · MIT License · Copyright (c) 2020 Nodlik · https://github.com/Nodlik/StPageFlip */
import { PageFlip } from 'page-flip'
import 'page-flip/src/Style/stPageFlip.css'

import { posturaDe, type Postura } from './paginas'

// Monta page-flip sobre las páginas que dibujó React y las devuelve al desmontar (D12).
//
// page-flip mueve los elementos de las páginas adentro de un bloque suyo, y su destroy() borra el elemento donde se
// montó. Para que React siga siendo dueño de sus nodos:
// - React dibuja las páginas en "fuente" (oculta);
// - page-flip se monta sobre un div que crea esta función adentro de "contenedor", y se lleva las páginas ahí;
// - al desmontar, las páginas vuelven a "fuente" sin los estilos ni las clases que les puso page-flip, y recién
//   después se destruye page-flip.
// Como las páginas siguen siendo nodos de React, sus botones y links funcionan y su contenido (por ejemplo, las fotos
// que se cargan al acercarse) se actualiza. Lo que no puede cambiar mientras está montado es la lista de páginas:
// para eso Revista vuelve a montar el libro.

export type Orientacion = 'portrait' | 'landscape'

export type Libro = {
  siguiente(): void
  anterior(): void
  irA(pagina: number): void
  // Prende o apaga la animación con el libro ya armado.
  animar(conAnimacion: boolean): void
  destruir(): void
}

type Opciones = {
  sinAnimacion: boolean
  alPasar: (pagina: number, dosPaginas: boolean) => void
  // Una hoja empezó a girar: cómo va a quedar la revista. Null cuando la hoja terminó de girar o volvió a su lugar.
  alGirar: (destino: Postura | null) => void
  alCambiarOrientacion: (orientacion: Orientacion) => void
}

const CLASES_DE_PAGE_FLIP = ['stf__item', '--soft', '--hard', '--left', '--right', '--simple']

// Una página de 3 × 4. En "stretch", page-flip la estira hasta el ancho disponible entre estos límites, y pasa a una
// sola página (celular) cuando no entran dos del ancho mínimo.
const AJUSTES = {
  size: 'stretch',
  width: 450,
  height: 600,
  minWidth: 280,
  maxWidth: 560,
  minHeight: 373,
  maxHeight: 747,
  showCover: true,
  usePortrait: true,
  autoSize: true,
  // true es lo de fábrica: con false, page-flip frena todo deslizamiento del dedo y la página no se puede scrollear.
  mobileScrollSupport: true,
  // Los toques sobre un link o un botón de la página no la dan vuelta.
  clickEventForward: true,
  useMouseEvents: true,
  swipeDistance: 30,
  maxShadowOpacity: 0.45,
  startPage: 0,
}

// Con movimiento reducido, las páginas cambian sin animación (page-flip no acepta 0).
function ajustesDeAnimacion(conAnimacion: boolean) {
  return { flippingTime: conAnimacion ? 800 : 1, drawShadow: conAnimacion, showPageCorners: conAnimacion }
}

export function montarLibro(contenedor: HTMLElement, fuente: HTMLElement, opciones: Opciones): Libro {
  const paginas = Array.from(fuente.children) as HTMLElement[]
  const bloque = document.createElement('div')
  bloque.className = 'revista__bloque'
  contenedor.appendChild(bloque)

  let vivo = true
  let enPantalla = true
  let sinAnimacion = opciones.sinAnimacion

  function devolverPaginas() {
    for (const pagina of paginas) {
      pagina.classList.remove(...CLASES_DE_PAGE_FLIP)
      pagina.removeAttribute('style')
      fuente.appendChild(pagina)
    }
  }

  const libro = new PageFlip(bloque, {
    ...AJUSTES,
    ...ajustesDeAnimacion(!opciones.sinAnimacion),
  })
  try {
    libro.loadFromHTML(paginas)
  } catch (error) {
    devolverPaginas()
    bloque.remove()
    throw error
  }

  // page-flip redibuja las páginas en cada cuadro de animación del navegador, aunque nadie las toque, y ese ciclo no
  // se corta nunca (ni con destroy). Se reemplaza el dibujo por uno que no hace nada cuando la revista no se ve o ya
  // se desmontó: así no gasta batería mientras se mira el resto de la home.
  const render = libro.getRender() as {
    render?: (momento: number) => void
    timer?: number
    finishAnimation?: () => void
    getDirection?: () => number
  }
  const dibujar = render.render?.bind(render)
  if (dibujar) {
    render.render = (momento) => {
      if (vivo && enPantalla) {
        dibujar(momento)
      } else {
        // El reloj sigue: si no, una hoja que empieza a girar al volver a la pantalla saltaría al final.
        render.timer = momento
      }
    }
  }
  const observador = typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver(([entrada]) => { enPantalla = entrada.isIntersecting })
  observador?.observe(contenedor)
  // page-flip solo se entera cuando cambia la ventana: al entrar o salir de pantalla completa cambia su contenedor.
  const medidor = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (vivo) { libro.update() } })
  medidor?.observe(contenedor)

  libro.on('flip', (evento) => {
    if (vivo) {
      opciones.alPasar(evento.data as number, libro.getOrientation() === 'landscape')
    }
  })
  // Avisa apenas empieza el giro (con un botón o arrastrando la hoja), así la tapa se corre a la vez que gira.
  let estado: unknown = 'read'
  libro.on('changeState', (evento) => {
    estado = evento.data
    if (estado === 'read') {
      if (vivo) {
        opciones.alGirar(null)
      }
      return
    }
    // "fold_corner" es solo la punta que se levanta al pasar el mouse.
    if (estado !== 'flipping' && estado !== 'user_fold') {
      return
    }
    // Al arrastrar, page-flip avisa antes de saber para qué lado: se mira cuando terminó de empezar.
    queueMicrotask(() => {
      if (!vivo || estado === 'read') {
        return
      }
      const destino = libro.getPageCollection().getCurrentSpreadIndex() + (render.getDirection?.() === 1 ? -1 : 1)
      const pliegos = libro.getOrientation() === 'landscape' ? paginas.length / 2 + 1 : paginas.length
      opciones.alGirar(posturaDe(destino, pliegos))
    })
  })
  libro.on('changeOrientation', (evento) => {
    if (vivo) {
      opciones.alCambiarOrientacion(evento.data as Orientacion)
    }
  })
  libro.on('init', () => {
    if (vivo) {
      opciones.alCambiarOrientacion(libro.getOrientation())
    }
  })

  return {
    siguiente: () => (sinAnimacion ? libro.turnToNextPage() : libro.flipNext()),
    anterior: () => (sinAnimacion ? libro.turnToPrevPage() : libro.flipPrev()),
    irA: (pagina) => {
      // Si otra hoja está girando, primero termina: page-flip cuenta desde donde está y abriría en otra página.
      render.finishAnimation?.()
      if (sinAnimacion) {
        libro.turnToPage(pagina)
      } else {
        libro.flip(pagina)
      }
    },
    animar: (conAnimacion) => {
      sinAnimacion = !conAnimacion
      Object.assign(libro.getSettings(), ajustesDeAnimacion(conAnimacion))
    },
    destruir: () => {
      vivo = false
      observador?.disconnect()
      medidor?.disconnect()
      devolverPaginas()
      libro.destroy()
    },
  }
}
