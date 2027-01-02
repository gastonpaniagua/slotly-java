import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { guardarLocal, verLocal } from '../api/admin'
import type { ConfiguracionDelLocal } from '../api/tipos'
import { useSesion } from './sesion'

// Los campos de texto, tal cual se escriben (los números también: se convierten al guardar).
type Textos = Record<keyof ConfiguracionDelLocal, string>

const NUMEROS = ['intervaloMin', 'limpiezaMin', 'anticipacionMin', 'topeDias', 'cancelarHastaHoras', 'maxTurnosFuturos'] as const

function aTextos(configuracion: ConfiguracionDelLocal): Textos {
  return Object.fromEntries(Object.entries(configuracion).map(([campo, valor]) => [campo, valor === null ? '' : String(valor)])) as Textos
}

// Lo que se manda: vacío como null, y los números como números (la API marca el error si no lo son).
function aConfiguracion(textos: Textos): ConfiguracionDelLocal {
  const entradas = Object.entries(textos).map(([campo, valor]) => {
    if ((NUMEROS as readonly string[]).includes(campo)) {
      return [campo, valor.trim() === '' || Number.isNaN(Number(valor)) ? null : Number(valor)]
    }
    return [campo, valor.trim() === '' ? null : valor]
  })
  return Object.fromEntries(entradas) as ConfiguracionDelLocal
}

// Datos y reglas de turnos del local (HU-32); el color, el logo y la portada están en Apariencia. Lo que se guarda vale en el acto en la web y las reservas.
function PaginaLocal() {
  const { sesionPerdida } = useSesion()
  const [textos, setTextos] = useState<Textos | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vigente = true
    verLocal().then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'ok') {
        setTextos(aTextos(resultado.datos))
      } else if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
      } else {
        setAviso('No pudimos cargar la configuración.')
      }
    })
    return () => {
      vigente = false
    }
  }, [sesionPerdida])

  function cambiar(campo: keyof ConfiguracionDelLocal, valor: string) {
    setTextos((actuales) => actuales && { ...actuales, [campo]: valor })
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (textos === null) {
      return
    }
    setAviso(null)
    setErrores({})
    setEnviando(true)
    const resultado = await guardarLocal(aConfiguracion(textos))
    setEnviando(false)
    if (resultado.estado === 'ok') {
      setTextos(aTextos(resultado.datos))
      setAviso('Guardado. Las reservas nuevas ya usan estos datos; recargá tu web para verlos.')
    } else if (resultado.estado === 'validacion') {
      // CA3: cada valor fuera de rango, junto a su campo.
      setErrores(resultado.errores)
      setAviso('Revisá los datos marcados.')
    } else if (resultado.estado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setAviso('No pudimos guardar. Probá de nuevo.')
    }
  }

  if (textos === null) {
    return (
      <section>
        <h1 className="panel__titulo">Local</h1>
        <p className="panel__texto" role={aviso ? 'alert' : 'status'}>{aviso ?? 'Cargando configuración…'}</p>
      </section>
    )
  }

  function campo(id: keyof ConfiguracionDelLocal, etiqueta: string, opciones: { tipo?: string; ayuda?: string } = {}) {
    return (
      <div className="campo">
        <label className="campo__etiqueta" htmlFor={`local-${id}`}>{etiqueta}</label>
        {id === 'descripcion' ? (
          <textarea id={`local-${id}`} value={textos?.[id] ?? ''} onChange={(e) => cambiar(id, e.target.value)}
            aria-invalid={Boolean(errores[id])} />
        ) : (
          <input id={`local-${id}`} type={opciones.tipo ?? 'text'} value={textos?.[id] ?? ''}
            onChange={(e) => cambiar(id, e.target.value)} aria-invalid={Boolean(errores[id])} />
        )}
        {errores[id] ? <p className="campo__error">{errores[id]}</p>
          : opciones.ayuda && <p className="campo__ayuda">{opciones.ayuda}</p>}
      </div>
    )
  }

  return (
    <section>
      <h1 className="panel__titulo">Local</h1>
      <p className="panel__texto local__intro">
        El color, el logo y la portada están en <Link className="link" to="/admin/apariencia">Apariencia</Link>.
      </p>
      <form className="formulario admin__formulario local__formulario" onSubmit={guardar} noValidate aria-label="Configuración del local">
        <h2 className="mis-turnos__titulo">Datos</h2>
        {campo('nombre', 'Nombre')}
        {campo('descripcion', 'Descripción', { ayuda: 'Se ve en la home. Hasta 300 caracteres.' })}

        <h2 className="mis-turnos__titulo">Contacto y ubicación</h2>
        {campo('whatsapp', 'WhatsApp', { tipo: 'tel' })}
        <div className="admin__fila">
          {campo('instagram', 'Instagram', { ayuda: 'El usuario, sin la URL.' })}
          {campo('tiktok', 'TikTok')}
          {campo('facebook', 'Facebook')}
        </div>
        <div className="admin__fila">
          {campo('direccion', 'Dirección')}
          {campo('ciudad', 'Ciudad')}
        </div>

        <h2 className="mis-turnos__titulo">Pago por transferencia y reseñas</h2>
        <div className="admin__fila">
          {campo('alias', 'Alias')}
          {campo('cbu', 'CBU', { ayuda: '22 números.' })}
        </div>
        {campo('titularCuenta', 'Titular de la cuenta')}
        {campo('linkResena', 'Link para dejar una reseña en Google', { tipo: 'url' })}

        <h2 className="mis-turnos__titulo">Reglas de turnos</h2>
        <div className="admin__fila">
          {campo('intervaloMin', 'Intervalo (min)', { tipo: 'number', ayuda: 'Cada cuánto se ofrece un horario. De 5 a 60.' })}
          {campo('limpiezaMin', 'Limpieza (min)', { tipo: 'number', ayuda: 'Libre después de cada turno. De 0 a 30.' })}
          {campo('anticipacionMin', 'Anticipación mínima (min)', { tipo: 'number', ayuda: 'No se reserva para dentro de menos.' })}
        </div>
        <div className="admin__fila">
          {campo('topeDias', 'Tope (días)', { tipo: 'number', ayuda: 'Hasta cuántos días hacia adelante.' })}
          {campo('cancelarHastaHoras', 'Cancelar hasta (horas antes)', { tipo: 'number' })}
          {campo('maxTurnosFuturos', 'Turnos por teléfono', { tipo: 'number', ayuda: 'Cuántos turnos futuros puede tener un cliente.' })}
        </div>

        {aviso && <p className={errores && Object.keys(errores).length > 0 ? 'campo__error' : 'reserva__aviso'} role="status">{aviso}</p>}
        <div className="turno__acciones">
          <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </section>
  )
}

export default PaginaLocal
