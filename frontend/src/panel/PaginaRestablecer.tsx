import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'

import { restablecerContrasena } from '../api/panel'
import type { LocalPublico } from '../api/tipos'
import './panel.css'

const LARGO_MINIMO = 8

type Props = {
  local: LocalPublico
}

// Adonde lleva el link del mail (HU-54): /restablecer#t=…. El token va después del #, así no viaja al servidor al
// abrir la página ni queda en sus logs. Abrirla no gasta el link: se gasta al guardar.
function PaginaRestablecer({ local }: Props) {
  const ubicacion = useLocation()
  const token = new URLSearchParams(ubicacion.hash.replace(/^#/, '')).get('t') ?? ''
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [estado, setEstado] = useState<'formulario' | 'listo' | 'link-invalido'>(token === '' ? 'link-invalido' : 'formulario')

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setAviso(null)
    if (nueva.length < LARGO_MINIMO) {
      setErrores({ nueva: `La contraseña tiene que tener al menos ${LARGO_MINIMO} caracteres.` })
      return
    }
    if (repetida !== nueva) {
      setErrores({ repetida: 'Las dos contraseñas no coinciden.' })
      return
    }
    setErrores({})
    setEnviando(true)
    const resultado = await restablecerContrasena(token, nueva)
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setEstado('listo')
    } else if (resultado.estado === 'validacion') {
      // Un error que no es de la contraseña es del link (por ejemplo, copiado a medias).
      if (resultado.errores.nueva) {
        setErrores({ nueva: resultado.errores.nueva })
      } else {
        setEstado('link-invalido')
      }
    } else if (resultado.estado === 'error' && resultado.codigo === 'LINK_INVALIDO') {
      setEstado('link-invalido')
    } else {
      setAviso(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos conectarnos. Probá de nuevo.')
    }
  }

  return (
    <main className="ingresar">
      <form className="ingresar__tarjeta formulario" onSubmit={guardar} noValidate>
        <div>
          <p className="ingresar__local">{local.nombre}</p>
          <h1 className="ingresar__titulo">Elegí una contraseña nueva</h1>
        </div>
        {estado === 'listo' && (
          <>
            <p className="panel__texto" role="status">Listo, ya podés ingresar con tu contraseña nueva.</p>
            <Link className="btn btn-primary btn-lg" to="/ingresar">Ingresar</Link>
          </>
        )}
        {estado === 'link-invalido' && (
          <>
            <p className="panel__texto" role="alert">Este link venció o ya se usó. Pedí uno nuevo.</p>
            <Link className="btn btn-primary btn-lg" to="/recuperar">Pedir otro link</Link>
          </>
        )}
        {estado === 'formulario' && (
          <>
            <div className="campo">
              <label className="campo__etiqueta" htmlFor="restablecer-nueva">Contraseña nueva</label>
              <input id="restablecer-nueva" type="password" autoComplete="new-password" maxLength={200} value={nueva}
                onChange={(e) => setNueva(e.target.value)} aria-invalid={Boolean(errores.nueva)}
                aria-describedby="restablecer-nueva-ayuda" />
              {errores.nueva ? <p id="restablecer-nueva-ayuda" className="campo__error">{errores.nueva}</p>
                : <p id="restablecer-nueva-ayuda" className="campo__ayuda">Al menos {LARGO_MINIMO} caracteres.</p>}
            </div>
            <div className="campo">
              <label className="campo__etiqueta" htmlFor="restablecer-repetida">Repetí la contraseña nueva</label>
              <input id="restablecer-repetida" type="password" autoComplete="new-password" maxLength={200} value={repetida}
                onChange={(e) => setRepetida(e.target.value)} aria-invalid={Boolean(errores.repetida)}
                aria-describedby={errores.repetida ? 'restablecer-repetida-ayuda' : undefined} />
              {errores.repetida && <p id="restablecer-repetida-ayuda" className="campo__error">{errores.repetida}</p>}
            </div>
            {aviso && <p className="campo__error" role="alert">{aviso}</p>}
            <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        )}
      </form>
    </main>
  )
}

export default PaginaRestablecer
