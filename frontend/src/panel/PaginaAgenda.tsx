import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

import { borrarBloqueo, cancelarTurnoDelPanel, marcarAsistencia } from '../api/agenda'
import { obtenerAgenda, obtenerSinMarcar, type ResultadoGuardar, type ResultadoPanel } from '../api/panel'
import type { Agenda, LocalPublico, ProfesionalDeAgenda, SinMarcar, TurnoDeAgenda } from '../api/tipos'
import { fechaLarga, lunesDe, sumarDias, textoDeLaSemana } from '../fechas'
import { IconoAnterior, IconoSiguiente } from '../Iconos'
import { franjasDelDia } from './agenda'
import './agenda.css'
import CostadoDeLaAgenda from './CostadoDeLaAgenda'
import DetalleDeAgenda, { type AccionesDeAgenda } from './DetalleDeAgenda'
import FormularioBloqueo from './FormularioBloqueo'
import FormularioTurnoManual from './FormularioTurnoManual'
import { aHora, aMinutos, cuantosTurnos, situacionDe } from './grilla'
import GrillaDelDia from './GrillaDelDia'
import { IconoBloquear, IconoCerrar, IconoSumar } from './IconosDelPanel'
import { useCelular, useHoraDelLocal } from './pantalla'
import PanelLateral from './PanelLateral'
import SemanaDeAgenda from './SemanaDeAgenda'
import { useSesion } from './sesion'

type Vista = 'dia' | 'semana'

// Lo que está abierto al costado, de a uno por vez: bloquear (HU-27), un turno nuevo (HU-28) o el detalle de uno, desde
// donde se mueve, se cancela y se marca (HU-29 y HU-30).
type Abierto =
  | { tipo: 'bloqueo' }
  | { tipo: 'nuevo'; fecha: string; hora: string; profesional: ProfesionalDeAgenda }
  | { tipo: 'detalle'; turno: TurnoDeAgenda }

// Lo último que se hizo. corregir: si fue una marca, para darla vuelta (HU-30 CA3).
type Aviso = { texto: string; corregir?: { turno: { id: string; clienteNombre: string | null }; vino: boolean } }

// La agenda del panel (HU-17, HU-18 y HU-59). Lo que se está mirando vive en la dirección
// (/agenda?vista=semana&dia=2026-11-17&profesional=…): recargar, o volver después del login (HU-16 CA6),
// muestra lo mismo.
function PaginaAgenda({ local }: { local: LocalPublico }) {
  const { usuario, sesionPerdida } = useSesion()
  const enCelular = useCelular()
  const [parametros, setParametros] = useSearchParams()
  const vista: Vista = parametros.get('vista') === 'semana' ? 'semana' : 'dia'
  const diaPedido = parametros.get('dia')
  const filtro = parametros.get('profesional')
  const [intento, setIntento] = useState(0)
  const [abierto, setAbierto] = useState<Abierto | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [sinMarcar, setSinMarcar] = useState<SinMarcar | 'error' | null>(null)

  // Sin día en la dirección, la API devuelve la de hoy (el "hoy" lo decide el back con la zona del local).
  const desde = diaPedido === null ? null : vista === 'semana' ? lunesDe(diaPedido) : diaPedido
  const clave = `${vista}|${desde}`
  const [respuesta, setRespuesta] = useState<{ clave: string; recibidaEn: number; resultado: ResultadoPanel<Agenda> } | null>(null)

  useEffect(() => {
    let vigente = true
    obtenerAgenda(desde, vista === 'semana' ? 7 : 1).then((resultado) => {
      if (vigente) {
        setRespuesta({ clave, recibidaEn: Date.now(), resultado })
      }
    })
    return () => {
      vigente = false
    }
  }, [desde, vista, clave, intento])

  // HU-59 CA4: no dependen del día que se mira; cambian cuando se marca uno.
  useEffect(() => {
    let vigente = true
    obtenerSinMarcar().then((resultado) => {
      if (vigente) {
        setSinMarcar(resultado.estado === 'ok' ? resultado.datos : 'error')
      }
    })
    return () => {
      vigente = false
    }
  }, [intento])

  // Después de un cambio se vuelve a pedir, pero mientras tanto sigue a la vista lo que había: la grilla no parpadea.
  const resultado = respuesta?.clave === clave ? respuesta.resultado : null

  // HU-16 CA7: la sesión se cerró en otra pestaña (o venció) mientras se miraba la agenda.
  useEffect(() => {
    if (resultado?.estado === 'sin-sesion') {
      sesionPerdida()
    }
  }, [resultado, sesionPerdida])

  function cambiar(cambios: Record<string, string | null>, reemplazar = false) {
    const nuevos = new URLSearchParams(parametros)
    for (const [nombre, valor] of Object.entries(cambios)) {
      if (valor === null) {
        nuevos.delete(nombre)
      } else {
        nuevos.set(nombre, valor)
      }
    }
    setParametros(nuevos, { replace: reemplazar })
  }

  const agenda = resultado?.estado === 'ok' ? resultado.datos : null
  const ahora = useHoraDelLocal(agenda?.ahora ?? null, respuesta?.recibidaEn ?? 0)
  const dia = diaPedido ?? agenda?.hoy ?? null
  const paso = vista === 'semana' ? 7 : 1

  // La semana va de lunes a domingo. Si se pidió sin día (la API mandó 7 días desde hoy), ahora que se sabe qué
  // día es hoy se pide la semana desde su lunes.
  const hoyDeLaSemanaSinDia = vista === 'semana' && diaPedido === null && agenda !== null
    && agenda.desde !== lunesDe(agenda.hoy) ? agenda.hoy : null
  useEffect(() => {
    if (hoyDeLaSemanaSinDia !== null) {
      setParametros((actuales) => {
        const nuevos = new URLSearchParams(actuales)
        nuevos.set('dia', hoyDeLaSemanaSinDia)
        return nuevos
      }, { replace: true })
    }
  }, [hoyDeLaSemanaSinDia, setParametros])

  // Después de cada cambio: se cierra lo abierto, se avisa y se vuelve a pedir la agenda.
  function cambioHecho(nuevo: Aviso) {
    setAbierto(null)
    setAviso(nuevo)
    setIntento((n) => n + 1)
  }

  function abrir(nuevo: Abierto) {
    setAbierto(nuevo)
    setAviso(null)
  }

  // Lo que respondió la API a una acción: el error para mostrar donde se tocó, o null si salió bien.
  function respuestaDe(respuesta: ResultadoGuardar<unknown>, hecho: Aviso, noSePudo: string): string | null {
    if (respuesta.estado === 'ok') {
      cambioHecho(hecho)
      return null
    }
    if (respuesta.estado === 'sin-sesion') {
      sesionPerdida()
      return null
    }
    return (respuesta.estado === 'sin-permiso' ? undefined : respuesta.mensaje) ?? noSePudo
  }

  const acciones: AccionesDeAgenda = {
    asistencia: async (turno, vino) => respuestaDe(await marcarAsistencia(turno.id, vino),
      { texto: `${turno.clienteNombre ?? 'Turno marcado'}: ${vino ? 'vino' : 'no vino'}.`, corregir: { turno, vino: !vino } },
      'No pudimos marcarlo. Probá de nuevo.'),
    cancelarTurno: async (id) => respuestaDe(await cancelarTurnoDelPanel(id),
      { texto: 'Turno cancelado: el horario quedó libre.' }, 'No pudimos cancelar el turno. Probá de nuevo.'),
    quitarBloqueo: async (id) => respuestaDe(await borrarBloqueo(id),
      { texto: 'Bloqueo quitado: esas horas vuelven a ofrecerse.' }, 'No pudimos quitar el bloqueo. Probá de nuevo.'),
    movido: () => cambioHecho({ texto: 'Turno movido.' }),
  }

  async function corregir({ turno, vino }: NonNullable<Aviso['corregir']>) {
    const error = await acciones.asistencia(turno, vino)
    if (error !== null) {
      setAviso({ texto: error })
    }
  }

  const todos = agenda?.profesionales ?? []
  // HU-18 CA1: el admin ve a todos juntos o filtra por uno. HU-59 CA5: en el celular, siempre de a uno.
  const elegido = todos.find((p) => p.id === filtro) ?? (enCelular ? todos[0] : undefined)
  const profesionales = elegido ? [elegido] : todos
  const lista = agenda !== null && ahora !== null && hoyDeLaSemanaSinDia === null ? { agenda, ahora } : null
  const aLaVista = lista === null ? []
    : lista.agenda.turnos.filter((t) => t.tipo !== 'bloqueo' && profesionales.some((p) => p.id === t.profesionalId))

  function agregar(profesional: ProfesionalDeAgenda, fecha: string, hora: string | null) {
    abrir({ tipo: 'nuevo', fecha, profesional, hora: hora ?? horaPropuesta(agenda, profesional.id, fecha, ahora) })
  }

  // "Agregar turno" de arriba: en el día que se mira. En la semana, hoy si es de esa semana; si no, el lunes.
  function agregarDesdeArriba() {
    if (lista !== null && profesionales.length > 0) {
      const { hoy, desde: primero, hasta } = lista.agenda
      agregar(profesionales[0], hoy >= primero && hoy <= hasta ? hoy : primero, null)
    }
  }

  return (
    <section className="agenda" aria-busy={resultado === null}>
      <div className="agenda__barra">
        <div className="agenda__titulos">
          <h1 className="agenda__titulo">
            {dia === null ? 'Agenda' : vista === 'semana' ? `Semana del ${textoDeLaSemana(lunesDe(dia))}` : fechaLarga(dia)}
          </h1>
          <p className="agenda__resumen">{lista && resumenDe(aLaVista, lista.ahora, vista, lista.agenda.desde)}</p>
        </div>
        <div className="agenda__botones">
          <button type="button" className="btn btn-secondary" disabled={lista === null} onClick={() => abrir({ tipo: 'bloqueo' })}>
            <IconoBloquear />Bloquear
          </button>
          <button type="button" className="btn btn-primary" disabled={lista === null || todos.length === 0} onClick={agregarDesdeArriba}>
            <IconoSumar />Agregar turno
          </button>
        </div>
      </div>

      <div className="agenda__navegacion">
        <div className="agenda__flechas">
          <button type="button" className="btn btn-secondary agenda__flecha" disabled={dia === null}
            aria-label={vista === 'semana' ? 'Semana anterior' : 'Día anterior'}
            onClick={() => dia && cambiar({ dia: sumarDias(dia, -paso) })}><IconoAnterior /></button>
          <button type="button" className="btn btn-secondary" onClick={() => cambiar({ dia: null })}>Hoy</button>
          <button type="button" className="btn btn-secondary agenda__flecha" disabled={dia === null}
            aria-label={vista === 'semana' ? 'Semana siguiente' : 'Día siguiente'}
            onClick={() => dia && cambiar({ dia: sumarDias(dia, paso) })}><IconoSiguiente /></button>
        </div>
        {todos.length > 1 && !enCelular && (
          <label className="agenda__filtro">
            <span className="solo-lectores">Profesional</span>
            <select value={elegido?.id ?? ''} onChange={(e) => cambiar({ profesional: e.target.value || null })}>
              <option value="">Todos los profesionales</option>
              {todos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
        )}
        <div className="agenda__vistas" role="group" aria-label="Vista">
          <button type="button" className="agenda__vista" aria-pressed={vista === 'dia'}
            onClick={() => cambiar({ vista: null })}>Día</button>
          <button type="button" className="agenda__vista" aria-pressed={vista === 'semana'}
            onClick={() => cambiar({ vista: 'semana', dia })}>Semana</button>
        </div>
      </div>
      {todos.length > 1 && enCelular && (
        <div className="agenda__vistas agenda__vistas--varias agenda__quien" role="group" aria-label="Profesional">
          {todos.map((p) => (
            <button key={p.id} type="button" className="agenda__vista" aria-pressed={p === elegido}
              onClick={() => cambiar({ profesional: p.id }, true)}>{p.nombre}</button>
          ))}
        </div>
      )}

      {(resultado === null || hoyDeLaSemanaSinDia !== null) && (
        <p className="panel__texto" role="status">Cargando agenda…</p>
      )}
      {resultado?.estado === 'error' && (
        <div className="reserva__error" role="alert">
          <p>No pudimos cargar la agenda.</p>
          <button type="button" className="btn btn-secondary" onClick={() => setIntento((n) => n + 1)}>
            Probar de nuevo
          </button>
        </div>
      )}
      {lista && (
        <div className={vista === 'semana' ? 'agenda__cuerpo agenda__cuerpo--semana' : 'agenda__cuerpo'}>
          {vista === 'semana' ? (
            <SemanaDeAgenda agenda={lista.agenda} profesionales={profesionales} ahora={lista.ahora}
              alAbrir={(turno) => abrir({ tipo: 'detalle', turno })} alElegirDia={(fecha) => cambiar({ vista: null, dia: fecha })} />
          ) : (
            <GrillaDelDia agenda={lista.agenda} fecha={lista.agenda.desde} profesionales={profesionales} ahora={lista.ahora}
              alAbrir={(turno) => abrir({ tipo: 'detalle', turno })}
              alAgregar={(profesional, hora) => agregar(profesional, lista.agenda.desde, hora)} />
          )}
          <CostadoDeLaAgenda turnos={vista === 'semana' ? [] : aLaVista} profesionales={todos} ahora={lista.ahora}
            sinMarcar={sinMarcar} conProfesional={usuario.rol === 'admin' && todos.length > 1} asistencia={acciones.asistencia} />
        </div>
      )}

      {aviso && (
        <div className="agenda__aviso">
          <p role="status">{aviso.texto}</p>
          {aviso.corregir && (
            <button type="button" className="agenda__corregir" onClick={() => aviso.corregir && corregir(aviso.corregir)}>
              {aviso.corregir.vino ? 'Corregir: vino' : 'Corregir: no vino'}
            </button>
          )}
          <button type="button" className="agenda__cerrar-aviso" aria-label="Cerrar el aviso" onClick={() => setAviso(null)}>
            <IconoCerrar />
          </button>
        </div>
      )}

      {abierto?.tipo === 'bloqueo' && dia && (
        <PanelLateral titulo="Bloquear" detalle="En esas horas no se ofrecen turnos." alCerrar={() => setAbierto(null)}>
          <FormularioBloqueo dia={dia} profesionales={todos}
            alGuardar={() => cambioHecho({ texto: 'Bloqueo guardado.' })} alCancelar={() => setAbierto(null)} />
        </PanelLateral>
      )}
      {abierto?.tipo === 'nuevo' && (
        <PanelLateral titulo="Agregar turno" alCerrar={() => setAbierto(null)}>
          <FormularioTurnoManual fecha={abierto.fecha} hora={abierto.hora} profesional={abierto.profesional}
            profesionales={todos} servicios={local.servicios}
            alGuardar={() => cambioHecho({ texto: 'Turno guardado.' })} alCancelar={() => setAbierto(null)} />
        </PanelLateral>
      )}
      {abierto?.tipo === 'detalle' && ahora && (
        <PanelLateral titulo={abierto.turno.tipo === 'bloqueo' ? 'Bloqueado' : abierto.turno.clienteNombre ?? 'Sin nombre'}
          detalle={cuandoEs(abierto.turno)} alCerrar={() => setAbierto(null)}>
          <DetalleDeAgenda turno={abierto.turno} ahora={ahora} acciones={acciones}
            profesional={todos.find((p) => p.id === abierto.turno.profesionalId)?.nombre ?? ''} />
        </PanelLateral>
      )}
    </section>
  )
}

// "11 turnos hoy. Quedan 8 por atender."
function resumenDe(turnos: TurnoDeAgenda[], ahora: string, vista: Vista, fecha: string): string {
  if (vista === 'semana') {
    return turnos.length === 0 ? 'Sin turnos en la semana.' : `${cuantosTurnos(turnos.length)} en la semana.`
  }
  if (fecha !== ahora.slice(0, 10)) {
    return `${cuantosTurnos(turnos.length)}.`
  }
  const quedan = turnos.filter((t) => ['ahora', 'por-venir'].includes(situacionDe(t, ahora))).length
  return `${cuantosTurnos(turnos.length)} hoy.${
    turnos.length === 0 ? '' : quedan === 0 ? ' No queda ninguno por atender.' : quedan === 1 ? ' Queda 1 por atender.' : ` Quedan ${quedan} por atender.`}`
}

// "martes 17 de noviembre, 10:00 a 10:30"; un bloqueo de varios días dice los dos.
function cuandoEs({ inicio, fin }: TurnoDeAgenda): string {
  const [diaInicio, horaInicio] = inicio.split('T')
  // Terminar a las 00:00 es terminar el día anterior a las 24:00.
  const [diaFin, horaFin] = fin.endsWith('T00:00') ? [sumarDias(fin.slice(0, 10), -1), '24:00'] : fin.split('T')
  const enteros = horaInicio === '00:00' && horaFin === '24:00'
  if (diaInicio === diaFin) {
    return `${fechaLarga(diaInicio)}, ${enteros ? 'todo el día' : `${horaInicio} a ${horaFin}`}`
  }
  return enteros ? `Del ${fechaLarga(diaInicio)} al ${fechaLarga(diaFin)}`
    : `Del ${fechaLarga(diaInicio)}, ${horaInicio}, al ${fechaLarga(diaFin)}, ${horaFin}`
}

// La hora con la que arranca un turno nuevo si no se tocó un hueco. Hoy, el próximo cuarto de hora; si no (o si ahora
// está cerrado), cuando empieza a trabajar.
function horaPropuesta(agenda: Agenda | null, profesional: string, fecha: string, ahora: string | null): string {
  const franjas = franjasDelDia(agenda?.franjas ?? [], fecha, profesional)
  if (ahora !== null && ahora.slice(0, 10) === fecha) {
    const proxima = aHora(Math.ceil(aMinutos(ahora.slice(11)) / 15) * 15)
    if (franjas.some((f) => proxima >= f.desde && proxima < f.hasta)) {
      return proxima
    }
    return franjas.find((f) => f.desde > proxima)?.desde ?? franjas[0]?.desde ?? '10:00'
  }
  return franjas[0]?.desde ?? '10:00'
}

export default PaginaAgenda
