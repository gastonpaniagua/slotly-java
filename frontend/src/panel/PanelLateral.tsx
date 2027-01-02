import { useEffect, useId, useRef, type ReactNode } from 'react'

import { IconoCerrar } from './IconosDelPanel'

type Props = {
  titulo: string
  detalle?: string
  alCerrar: () => void
  children: ReactNode
}

// Un panel que se abre al costado (en el celular, a pantalla completa) sin salir de la página. Es un <dialog>: el
// navegador deja el foco adentro y lo cierra con Escape.
function PanelLateral({ titulo, detalle, alCerrar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const elemento = dialogo.current
    const antes = document.activeElement
    // En los tests (jsdom) puede no existir showModal: alcanza con mostrarlo.
    if (elemento?.showModal) {
      elemento.showModal()
    } else {
      elemento?.setAttribute('open', '')
    }
    return () => {
      elemento?.close?.()
      // Al cerrar, el foco vuelve a lo que se había tocado.
      if (antes instanceof HTMLElement) {
        antes.focus({ preventScroll: true })
      }
    }
  }, [])

  return (
    <dialog ref={dialogo} className="lateral" aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault()
        alCerrar()
      }}
      // El velo es parte del <dialog>: un clic ahí le llega a él, y uno en el contenido, a lo de adentro.
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) {
          alCerrar()
        }
      }}>
      <div className="lateral__contenido">
        <div className="lateral__encabezado">
          <div className="lateral__titulos">
            <h2 id={idTitulo} className="lateral__titulo">{titulo}</h2>
            {detalle && <p className="lateral__detalle">{detalle}</p>}
          </div>
          <button type="button" className="lateral__cerrar" aria-label="Cerrar" onClick={alCerrar}><IconoCerrar /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export default PanelLateral
