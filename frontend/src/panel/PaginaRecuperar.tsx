import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { pedirRecuperacion } from '../api/panel'
import type { LocalPublico } from '../api/tipos'
import './panel.css'

type Props = {
  local: LocalPublico
}

// "Olvidé mi contraseña" (HU-54), en /recuperar: pide el mail y la API manda el link.
function PaginaRecuperar({ local }: Props) {
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [listo, setListo] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (email.trim() === '') {
      setError('Ingresá tu mail.')
      return
    }
    setEnviando(true)
    setError(null)
    const resultado = await pedirRecuperacion(email.trim())
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setListo(true)
    } else if (resultado.estado === 'validacion') {
      setError(resultado.errores.email ?? resultado.mensaje)
    } else {
      setError(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos conectarnos. Probá de nuevo.')
    }
  }

  return (
    <main className="ingresar">
      <form className="ingresar__tarjeta formulario" onSubmit={enviar} noValidate>
        <div>
          <p className="ingresar__local">{local.nombre}</p>
          <h1 className="ingresar__titulo">Recuperar contraseña</h1>
        </div>
        {listo ? (
          // No dice si el mail tiene cuenta: la API tampoco.
          <p className="panel__texto" role="status">
            Si ese mail tiene una cuenta, en unos minutos te llega un link. Revisá también el correo no deseado.
          </p>
        ) : (
          <>
            <p className="panel__texto">Te mandamos un link para poner una nueva.</p>
            <div className="campo">
              <label className="campo__etiqueta" htmlFor="recuperar-email">Mail</label>
              <input id="recuperar-email" type="email" autoComplete="username" value={email}
                onChange={(e) => setEmail(e.target.value)} aria-invalid={error !== null} />
            </div>
            {error && <p className="campo__error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Mandarme el link'}
            </button>
          </>
        )}
        <Link className="link ingresar__link" to="/ingresar">Volver a ingresar</Link>
      </form>
    </main>
  )
}

export default PaginaRecuperar
