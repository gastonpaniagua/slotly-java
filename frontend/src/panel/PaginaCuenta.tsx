import { useEffect, useState, type FormEvent } from 'react'

import { cambiarContrasena, cambiarMail, obtenerCuenta } from '../api/panel'
import type { CuentaPanel } from '../api/tipos'
import { useSesion } from './sesion'

const LARGO_MINIMO = 8

// "Mi cuenta", para el admin y los profesionales: cambiar el propio mail (HU-55) y la contraseña (HU-52).
function PaginaCuenta() {
  const { sesionPerdida, recargarUsuario } = useSesion()
  const [cuenta, setCuenta] = useState<CuentaPanel | null>(null)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)
  const [cambiandoMail, setCambiandoMail] = useState(false)
  const [mailListo, setMailListo] = useState(false)

  useEffect(() => {
    let vigente = true
    obtenerCuenta().then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'ok') {
        setCuenta(resultado.datos)
        setError(false)
      } else if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
      } else {
        setError(true)
      }
    })
    return () => {
      vigente = false
    }
  }, [sesionPerdida, intento])

  function mailCambiado(email: string) {
    setCuenta((c) => c && { ...c, email })
    setCambiandoMail(false)
    setMailListo(true)
    recargarUsuario?.()
  }

  return (
    <section>
      <h1 className="panel__titulo">Mi cuenta</h1>
      {error && (
        <div className="panel__texto" role="alert">
          <p>No pudimos cargar tu cuenta.</p>
          <button type="button" className="btn btn-secondary" onClick={() => setIntento((n) => n + 1)}>Probar de nuevo</button>
        </div>
      )}
      {cuenta === null && !error && <p className="panel__texto" role="status">Cargando tu cuenta…</p>}
      {cuenta && (
        <>
          <p className="panel__texto cuenta__email">{cuenta.email}</p>
          {mailListo && <p className="reserva__aviso" role="status">Listo, desde ahora entrás al panel con {cuenta.email}.</p>}
          {cuenta.puedeCambiarContrasena ? (
            <>
              {cambiandoMail
                ? <FormularioMail alGuardar={mailCambiado} alCancelar={() => setCambiandoMail(false)} />
                : (
                  <button type="button" className="btn btn-secondary cuenta__cambiar-mail" onClick={() => {
                    setMailListo(false)
                    setCambiandoMail(true)
                  }}>Cambiar mail</button>
                )}
              <FormularioContrasena />
            </>
          ) : (
            <p className="reserva__aviso">En la demo no se puede cambiar la contraseña ni el mail, porque los usan todos los que la prueban.</p>
          )}
        </>
      )}
    </section>
  )
}

type FormularioMailProps = { alGuardar: (email: string) => void; alCancelar: () => void }

// HU-55: pide la contraseña, porque al mail nuevo le van a llegar los links para recuperarla.
function FormularioMail({ alGuardar, alCancelar }: FormularioMailProps) {
  const { sesionPerdida } = useSesion()
  const [email, setEmail] = useState('')
  const [actual, setActual] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setAviso(null)
    // Como lo guarda la API: sin espacios a los costados y en minúsculas.
    const nuevo = email.trim().toLowerCase()
    const encontrados: Record<string, string> = {}
    if (nuevo === '') {
      encontrados.email = 'Ingresá el mail nuevo.'
    }
    if (actual === '') {
      encontrados.actual = 'Ingresá tu contraseña.'
    }
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) {
      return
    }
    setEnviando(true)
    const resultado = await cambiarMail(actual, nuevo)
    setEnviando(false)
    if (resultado.estado === 'ok') {
      alGuardar(nuevo)
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else if (resultado.estado === 'validacion') {
      setErrores(resultado.errores)
      setAviso(Object.keys(resultado.errores).length === 0 ? resultado.mensaje : null)
    } else {
      setAviso(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos cambiar el mail. Probá de nuevo.')
    }
  }

  return (
    <form className="formulario admin__formulario" onSubmit={guardar} noValidate aria-label="Cambiar mail">
      <h2 className="mis-turnos__titulo">Cambiar mail</h2>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="mail-nuevo">Mail nuevo</label>
        <input id="mail-nuevo" type="email" autoComplete="email" maxLength={120} value={email}
          onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(errores.email)} aria-describedby="mail-nuevo-ayuda" />
        {errores.email ? <p id="mail-nuevo-ayuda" className="campo__error">{errores.email}</p>
          : <p id="mail-nuevo-ayuda" className="campo__ayuda">Revisalo bien: con este mail vas a entrar y recuperar la contraseña.</p>}
      </div>
      <div className="campo">
        <label className="campo__etiqueta" htmlFor="mail-actual">Tu contraseña</label>
        <input id="mail-actual" type="password" autoComplete="current-password" maxLength={200} value={actual}
          onChange={(e) => setActual(e.target.value)} aria-invalid={Boolean(errores.actual)}
          aria-describedby={errores.actual ? 'mail-actual-ayuda' : undefined} />
        {errores.actual && <p id="mail-actual-ayuda" className="campo__error">{errores.actual}</p>}
      </div>
      {aviso && <p className="campo__error" role="alert">{aviso}</p>}
      <div className="turno__acciones">
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? 'Cambiando…' : 'Guardar mail'}</button>
        <button type="button" className="btn btn-secondary" onClick={alCancelar} disabled={enviando}>Cancelar</button>
      </div>
    </form>
  )
}

const VACIO = { actual: '', nueva: '', repetida: '' }

function FormularioContrasena() {
  const { sesionPerdida } = useSesion()
  const [valores, setValores] = useState(VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  // Lo que se puede revisar sin ir a la API. Que la actual sea correcta lo sabe solo ella.
  function revisar(): Record<string, string> {
    const encontrados: Record<string, string> = {}
    if (valores.actual === '') {
      encontrados.actual = 'Ingresá tu contraseña actual.'
    }
    if (valores.nueva.length < LARGO_MINIMO) {
      encontrados.nueva = `La contraseña tiene que tener al menos ${LARGO_MINIMO} caracteres.`
    } else if (valores.repetida !== valores.nueva) {
      encontrados.repetida = 'Las dos contraseñas no coinciden.'
    }
    return encontrados
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setListo(false)
    setAviso(null)
    const encontrados = revisar()
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) {
      return
    }
    setEnviando(true)
    const resultado = await cambiarContrasena(valores.actual, valores.nueva)
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setValores(VACIO)
      setListo(true)
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else if (resultado.estado === 'validacion') {
      setErrores(resultado.errores)
      setAviso(Object.keys(resultado.errores).length === 0 ? resultado.mensaje : null)
    } else {
      setAviso(resultado.estado === 'error' && resultado.mensaje ? resultado.mensaje : 'No pudimos cambiar la contraseña. Probá de nuevo.')
    }
  }

  function campo(nombre: keyof typeof VACIO, etiqueta: string, autoComplete: string, ayuda?: string) {
    const id = `cuenta-${nombre}`
    return (
      <div className="campo">
        <label className="campo__etiqueta" htmlFor={id}>{etiqueta}</label>
        <input id={id} type="password" autoComplete={autoComplete} maxLength={200} value={valores[nombre]}
          onChange={(e) => setValores((v) => ({ ...v, [nombre]: e.target.value }))} aria-invalid={Boolean(errores[nombre])}
          aria-describedby={errores[nombre] || ayuda ? `${id}-ayuda` : undefined} />
        {errores[nombre] ? <p id={`${id}-ayuda`} className="campo__error">{errores[nombre]}</p>
          : ayuda && <p id={`${id}-ayuda`} className="campo__ayuda">{ayuda}</p>}
      </div>
    )
  }

  return (
    <form className="formulario admin__formulario" onSubmit={guardar} noValidate aria-label="Cambiar contraseña">
      <h2 className="mis-turnos__titulo">Cambiar contraseña</h2>
      {campo('actual', 'Contraseña actual', 'current-password')}
      {campo('nueva', 'Contraseña nueva', 'new-password', `Al menos ${LARGO_MINIMO} caracteres.`)}
      {campo('repetida', 'Repetí la contraseña nueva', 'new-password')}
      {aviso && <p className="campo__error" role="alert">{aviso}</p>}
      {listo && <p className="reserva__aviso" role="status">Listo, cambiaste tu contraseña. Cerramos tu sesión en los demás dispositivos.</p>}
      <div className="turno__acciones">
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? 'Cambiando…' : 'Cambiar contraseña'}</button>
      </div>
    </form>
  )
}

export default PaginaCuenta
