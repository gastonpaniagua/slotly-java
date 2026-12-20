import { useState } from 'react'

type Props = {
  pregunta: string
  si: string
  no: string
  alConfirmar: () => Promise<void>
  alCancelar: () => void
}

// Una confirmación en el lugar, como la de cancelar un turno (HU-20): borrar algo pide un segundo toque.
function Confirmacion({ pregunta, si, no, alConfirmar, alCancelar }: Props) {
  const [enviando, setEnviando] = useState(false)

  async function confirmar() {
    setEnviando(true)
    await alConfirmar()
    setEnviando(false)
  }

  return (
    <div className="turno__aviso lookbook-admin__confirmar" role="group" aria-label={pregunta}>
      <p>{pregunta}</p>
      <div className="turno__acciones">
        <button type="button" className="btn btn-primary" onClick={confirmar} disabled={enviando}>{si}</button>
        <button type="button" className="btn btn-secondary" onClick={alCancelar} disabled={enviando}>{no}</button>
      </div>
    </div>
  )
}

export default Confirmacion
