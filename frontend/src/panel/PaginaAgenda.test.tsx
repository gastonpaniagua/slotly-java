import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { borrarBloqueo, cancelarTurnoDelPanel, crearTurnoManual, marcarAsistencia, moverTurno } from '../api/agenda'
import { obtenerAgenda, obtenerSinMarcar } from '../api/panel'
import type { Agenda, FranjaDeAgenda, TurnoDeAgenda, TurnoSinMarcar, UsuarioPanel } from '../api/tipos'
import { sumarDias } from '../fechas'
import { unLocal, unServicio, unTurno } from '../test/datos'
import PaginaAgenda from './PaginaAgenda'
import { ContextoSesion } from './sesion'

vi.mock('../api/panel', () => ({ obtenerAgenda: vi.fn(), obtenerSinMarcar: vi.fn() }))
vi.mock('../api/agenda', () => ({
  borrarBloqueo: vi.fn(), crearBloqueo: vi.fn(), crearTurnoManual: vi.fn(), moverTurno: vi.fn(), cancelarTurnoDelPanel: vi.fn(),
  marcarAsistencia: vi.fn(),
}))

const HOY = '2026-11-17'   // martes
const ANA: UsuarioPanel = { email: 'ana@demo.com', rol: 'profesional', profesionalId: 'ana' }
const DUENIO: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }

const LOCAL = unLocal({ servicios: [unServicio({ id: 'corte', nombre: 'Corte' }), unServicio({ id: 'barba', nombre: 'Barba' })] })

let ahora: string
let turnos: TurnoDeAgenda[]
let sinMarcar: TurnoSinMarcar[]
let franjas: FranjaDeAgenda[]
let profesionales: { id: string; nombre: string }[]

// La API simulada responde como la real: la agenda desde el día pedido (o desde hoy), con los datos de cada test.
function agendaDesde(desde: string | null, dias: 1 | 7): Agenda {
  const inicio = desde ?? HOY
  return { ahora, hoy: HOY, desde: inicio, hasta: sumarDias(inicio, dias - 1), profesionales, franjas, turnos }
}

beforeEach(() => {
  profesionales = [{ id: 'ana', nombre: 'Ana' }]
  franjas = [
    { profesionalId: 'ana', fecha: HOY, desde: '10:00', hasta: '13:00' },
    { profesionalId: 'ana', fecha: HOY, desde: '16:00', hasta: '20:00' },
  ]
  ahora = `${HOY}T09:00`
  turnos = []
  sinMarcar = []
  vi.mocked(obtenerSinMarcar).mockReset()
    .mockImplementation(async () => ({ estado: 'ok', datos: { total: sinMarcar.length, turnos: sinMarcar } }))
  vi.mocked(obtenerAgenda).mockReset()
    .mockImplementation(async (desde, dias) => ({ estado: 'ok', datos: agendaDesde(desde, dias) }))
})

afterEach(() => vi.unstubAllGlobals())

// Abre el detalle de un turno o un bloqueo de la agenda.
async function abrirDetalle(nombre: RegExp) {
  fireEvent.click(await screen.findByRole('button', { name: nombre }))
  return within(screen.getByRole('dialog'))
}

function unoSinMarcar(datos: Partial<TurnoSinMarcar> = {}): TurnoSinMarcar {
  return { id: 'viejo', inicio: '2026-11-16T17:30', clienteNombre: 'Gastón', profesionalNombre: 'Ana', servicios: ['Corte'], total: 8000, ...datos }
}

function abrir(usuario: UsuarioPanel, ruta = '/agenda', sesionPerdida = vi.fn()) {
  render(
    <ContextoSesion.Provider value={{ usuario, sesionPerdida }}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/agenda" element={<PaginaAgenda local={LOCAL} />} />
        </Routes>
      </MemoryRouter>
    </ContextoSesion.Provider>,
  )
  return sesionPerdida
}

describe('Agenda', () => {
  it('HU-17 CA1 y HU-59 CA1: muestra los turnos de hoy en orden y a la altura de su hora, con cliente, servicios y estado', async () => {
    turnos = [
      unTurno({ inicio: `${HOY}T11:00`, fin: `${HOY}T11:45`, clienteNombre: 'Lucía', servicios: ['Corte', 'Barba'] }),
      unTurno({ inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, clienteNombre: 'Martín', estado: 'completado' }),
    ]

    abrir(ANA)

    expect(await screen.findByRole('heading', { name: 'martes 17 de noviembre' })).toBeInTheDocument()
    expect(obtenerAgenda).toHaveBeenCalledWith(null, 1)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('10:00 a 10:30')
    expect(items[0]).toHaveTextContent('Martín')
    expect(items[0]).toHaveTextContent('Vino')
    expect(items[0]).toHaveStyle({ top: '0px' })
    expect(items[1]).toHaveTextContent('11:00 a 11:45')
    expect(items[1]).toHaveTextContent('Lucía')
    expect(items[1]).toHaveTextContent('Corte + Barba')
    expect(items[1]).toHaveStyle({ top: '96px' })
    expect(screen.getByText('2 turnos hoy. Queda 1 por atender.')).toBeInTheDocument()
  })

  it('HU-59 CA2: si es hoy, una línea marca la hora del local; otro día, no', async () => {
    ahora = `${HOY}T11:30`
    abrir(ANA)

    const linea = await screen.findByTestId('linea-de-ahora')
    expect(linea).toHaveTextContent('11:30')
    expect(linea).toHaveStyle({ top: '144px' })

    fireEvent.click(screen.getByRole('button', { name: 'Día siguiente' }))
    await screen.findByRole('heading', { name: 'miércoles 18 de noviembre' })
    await screen.findByText('No trabaja este día.')
    expect(screen.queryByTestId('linea-de-ahora')).not.toBeInTheDocument()
  })

  it('HU-59 CA4: los turnos sin marcar de otros días se marcan desde la agenda, y una marca equivocada se corrige', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockImplementation(async (id) => {
      sinMarcar = []
      return { estado: 'ok', datos: { id } }
    })
    sinMarcar = [unoSinMarcar()]
    abrir(ANA)

    expect(await screen.findByRole('heading', { name: 'Sin marcar (1)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Vino: Gastón, lun 16/11, 17:30' }))

    expect(await screen.findByText('Gastón: vino.')).toBeInTheDocument()
    expect(marcarAsistencia).toHaveBeenCalledWith('viejo', true)
    await vi.waitFor(() => expect(screen.queryByRole('heading', { name: 'Sin marcar (1)' })).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Corregir: no vino' }))
    await vi.waitFor(() => expect(marcarAsistencia).toHaveBeenLastCalledWith('viejo', false))
  })

  it('HU-59 CA4: si no se pudo marcar, lo dice y el turno sigue en la lista', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'error' })
    sinMarcar = [unoSinMarcar()]
    abrir(ANA)

    fireEvent.click(await screen.findByRole('button', { name: /^No vino: Gastón/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos marcarlo. Probá de nuevo.')
    expect(screen.getByRole('heading', { name: 'Sin marcar (1)' })).toBeInTheDocument()
  })

  it('HU-59 CA5: en el celular se ve un profesional por vez', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    profesionales = [{ id: 'ana', nombre: 'Ana' }, { id: 'bruno', nombre: 'Bruno' }]
    turnos = [unTurno({ profesionalId: 'ana', clienteNombre: 'Lucía' }), unTurno({ profesionalId: 'bruno', clienteNombre: 'Martín' })]
    abrir(DUENIO)

    expect(await screen.findByText('Lucía')).toBeInTheDocument()
    expect(screen.queryByText('Martín')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bruno' }))

    expect(screen.getByText('Martín')).toBeInTheDocument()
    expect(screen.queryByText('Lucía')).not.toBeInTheDocument()
  })

  it('HU-39 CA1 y CA2: el detalle dice cómo van los mensajes; si uno no llegó, queda marcado para llamarlo', async () => {
    turnos = [
      unTurno({ inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, clienteNombre: 'Lucía',
        mensajes: [{ tipo: 'confirmacion', estado: 'enviado' }, { tipo: 'recordatorio', estado: 'pendiente' }] }),
      unTurno({ inicio: `${HOY}T11:00`, fin: `${HOY}T11:30`, clienteNombre: 'Martín', clienteTelefono: '+5491100000000',
        mensajes: [{ tipo: 'confirmacion', estado: 'fallido' }] }),
    ]
    abrir(ANA)

    const deLucia = await abrirDetalle(/^Lucía/)
    expect(deLucia.getByText('Confirmación enviada · Recordatorio pendiente')).toBeInTheDocument()
    expect(deLucia.queryByText(/No le llegó/)).not.toBeInTheDocument()
    fireEvent.click(deLucia.getByRole('button', { name: 'Cerrar' }))

    expect(screen.getByRole('button', { name: /^Lucía/ })).not.toHaveTextContent('Llamar')
    expect(screen.getByRole('link', { name: 'Llamar a Martín' })).toHaveAttribute('href', 'tel:+5491100000000')
    const deMartin = await abrirDetalle(/^Martín.*Llamar/)
    expect(deMartin.getByText('Confirmación no llegó')).toBeInTheDocument()
    expect(deMartin.getByText('No le llegó un mensaje: llamalo.')).toBeInTheDocument()
  })

  it('HU-17: se pasa al día siguiente y al anterior, y "Hoy" vuelve', async () => {
    abrir(ANA)
    await screen.findByRole('heading', { name: 'martes 17 de noviembre' })

    fireEvent.click(screen.getByRole('button', { name: 'Día siguiente' }))
    expect(await screen.findByRole('heading', { name: 'miércoles 18 de noviembre' })).toBeInTheDocument()
    expect(obtenerAgenda).toHaveBeenLastCalledWith('2026-11-18', 1)

    fireEvent.click(screen.getByRole('button', { name: 'Día anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Día anterior' }))
    expect(await screen.findByRole('heading', { name: 'lunes 16 de noviembre' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('heading', { name: 'martes 17 de noviembre' })).toBeInTheDocument()
  })

  it('HU-17 CA2: la vista semana muestra los 7 días de lunes a domingo y pasa a la semana anterior y la siguiente', async () => {
    turnos = [unTurno({ inicio: '2026-11-19T10:00', fin: '2026-11-19T10:30', clienteNombre: 'Lucía' })]
    abrir(ANA)
    await screen.findByRole('heading', { name: 'martes 17 de noviembre' })

    fireEvent.click(screen.getByRole('button', { name: 'Semana' }))

    expect(await screen.findByRole('heading', { name: 'Semana del 16 al 22 de noviembre' })).toBeInTheDocument()
    expect(obtenerAgenda).toHaveBeenLastCalledWith('2026-11-16', 7)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(7)
    expect(within(screen.getByRole('region', { name: 'jueves 19 de noviembre' })).getByText('Lucía')).toBeInTheDocument()

    expect(screen.getByText('1 turno en la semana.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(await screen.findByRole('heading', { name: 'Semana del 23 al 29 de noviembre' })).toBeInTheDocument()
    expect(obtenerAgenda).toHaveBeenLastCalledWith('2026-11-23', 7)

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(await screen.findByRole('heading', { name: 'Semana del 9 al 15 de noviembre' })).toBeInTheDocument()
  })

  it('HU-17 CA2: abrir la semana sin día pide la semana desde su lunes', async () => {
    turnos = [unTurno({ inicio: '2026-11-16T10:00', fin: '2026-11-16T10:30', clienteNombre: 'Lucía' })]

    abrir(ANA, '/agenda?vista=semana')

    // El lunes 16 (antes de hoy) solo aparece si se pidió la semana desde el lunes.
    expect(await screen.findByText('Lucía')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Semana del 16 al 22 de noviembre' })).toBeInTheDocument()
    expect(obtenerAgenda).toHaveBeenLastCalledWith('2026-11-16', 7)
    expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('16 lun')
  })

  it('HU-17 CA4: un día sin turnos dice "Sin turnos"', async () => {
    abrir(ANA)

    expect(await screen.findByText('Sin turnos')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('un día que no trabaja lo dice, sin repetir "Sin turnos"', async () => {
    franjas = []

    abrir(ANA)

    expect(await screen.findByText('No trabaja este día.')).toBeInTheDocument()
    expect(screen.queryByText('Sin turnos')).not.toBeInTheDocument()
  })

  it('HU-17 CA5: los bloqueos y las pausas aparecen marcados distinto de los turnos', async () => {
    turnos = [
      unTurno({ inicio: `${HOY}T10:00`, fin: `${HOY}T10:30` }),
      unTurno({ tipo: 'bloqueo', inicio: `${HOY}T17:00`, fin: `${HOY}T18:00`, clienteNombre: null, motivo: 'Médico' }),
    ]

    abrir(ANA)

    const bloqueo = (await screen.findByText('Bloqueado: Médico')).closest('li')
    expect(bloqueo).toHaveClass('elemento--bloqueo')
    expect(screen.getAllByText('Pausa de 13:00 a 16:00').length).toBeGreaterThan(0)
    expect(screen.getByText('Lucía').closest('li')).toHaveClass('elemento--por-venir')
  })

  it('HU-18 CA1: el admin ve a todos juntos y puede filtrar por uno; el profesional no tiene filtro', async () => {
    profesionales = [{ id: 'ana', nombre: 'Ana' }, { id: 'bruno', nombre: 'Bruno' }]
    turnos = [
      unTurno({ profesionalId: 'ana', clienteNombre: 'Lucía' }),
      unTurno({ profesionalId: 'bruno', clienteNombre: 'Martín' }),
    ]
    abrir(DUENIO)

    expect(await screen.findByRole('heading', { name: 'Ana' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bruno' })).toBeInTheDocument()
    expect(screen.getByText('Lucía')).toBeInTheDocument()
    expect(screen.getByText('Martín')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Profesional'), { target: { value: 'bruno' } })

    expect(await screen.findByText('Martín')).toBeInTheDocument()
    expect(screen.queryByText('Lucía')).not.toBeInTheDocument()
  })

  it('HU-18 CA1: el profesional no ve el filtro', async () => {
    abrir(ANA)
    await screen.findByText('Sin turnos')

    expect(screen.queryByLabelText('Profesional')).not.toBeInTheDocument()
  })

  it('HU-16 CA7: si la API dice que no hay sesión (se cerró en otra pestaña), avisa al panel para ir al login', async () => {
    vi.mocked(obtenerAgenda).mockResolvedValue({ estado: 'sin-sesion' })

    const sesionPerdida = abrir(ANA)

    await vi.waitFor(() => expect(sesionPerdida).toHaveBeenCalled())
  })

  it('si la agenda no carga, lo dice y "Probar de nuevo" la vuelve a pedir', async () => {
    vi.mocked(obtenerAgenda).mockResolvedValueOnce({ estado: 'error' })
    abrir(ANA)

    fireEvent.click(await screen.findByRole('button', { name: 'Probar de nuevo' }))

    expect(await screen.findByText('Sin turnos')).toBeInTheDocument()
  })

  it('HU-27 CA4: "Quitar" un bloqueo pide un "sí", lo borra y vuelve a pedir la agenda', async () => {
    vi.mocked(borrarBloqueo).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
    turnos = [unTurno({ id: 'bloqueo-1', tipo: 'bloqueo', inicio: `${HOY}T17:00`, fin: `${HOY}T18:00`, clienteNombre: null })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Bloqueado/)
    fireEvent.click(detalle.getByRole('button', { name: 'Quitar el bloqueo' }))
    expect(borrarBloqueo).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, quitar' }))

    expect(await screen.findByText('Bloqueo quitado: esas horas vuelven a ofrecerse.')).toBeInTheDocument()
    expect(borrarBloqueo).toHaveBeenCalledWith('bloqueo-1')
    await vi.waitFor(() => expect(obtenerAgenda).toHaveBeenCalledTimes(2))
  })

  it('HU-27: "Bloquear" abre el formulario con el día que se está mirando', async () => {
    abrir(ANA)

    await screen.findByText('Sin turnos')
    fireEvent.click(screen.getByRole('button', { name: 'Bloquear' }))

    expect(screen.getByRole('form', { name: 'Bloquear' })).toBeInTheDocument()
    expect(screen.getByLabelText('Desde')).toHaveValue(HOY)
  })

  it('HU-28 CA1: tocar un hueco carga un turno manual en esa agenda y ese día, con teléfono opcional', async () => {
    vi.mocked(crearTurnoManual).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 'nuevo' } })
    abrir(ANA)

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar turno con Ana el martes 17 de noviembre' }))
    const formulario = screen.getByRole('form', { name: 'Nuevo turno con Ana' })
    expect(within(formulario).getByLabelText('Hora')).toHaveValue('10:00')
    fireEvent.change(within(formulario).getByLabelText('Hora'), { target: { value: '11:30' } })
    fireEvent.click(within(formulario).getByRole('checkbox', { name: /^Barba/ }))
    fireEvent.change(within(formulario).getByLabelText('Nombre del cliente'), { target: { value: 'Pedro' } })
    fireEvent.click(within(formulario).getByRole('button', { name: 'Guardar turno' }))

    expect(await screen.findByText('Turno guardado.')).toBeInTheDocument()
    expect(crearTurnoManual).toHaveBeenCalledWith({
      profesional: null, fecha: HOY, hora: '11:30', servicioIds: ['barba'], clienteNombre: 'Pedro', clienteTelefono: null,
    })
  })

  it('HU-28 CA2: si el hueco está ocupado, lo dice y el formulario queda abierto', async () => {
    vi.mocked(crearTurnoManual).mockReset().mockResolvedValue({
      estado: 'error', codigo: 'HORARIO_OCUPADO', mensaje: 'Ese horario se pisa con otro turno o un bloqueo.',
    })
    abrir(ANA)
    fireEvent.click(await screen.findByRole('button', { name: /Agregar turno con Ana/ }))
    fireEvent.change(screen.getByLabelText('Nombre del cliente'), { target: { value: 'Pedro' } })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar turno' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese horario se pisa con otro turno o un bloqueo.')
    expect(screen.getByRole('form', { name: 'Nuevo turno con Ana' })).toBeInTheDocument()
  })

  it('HU-29 CA1: "Mover" lleva el turno al día y la hora nuevos', async () => {
    vi.mocked(moverTurno).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 't1' } })
    turnos = [unTurno({ id: 't1', inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, clienteNombre: 'Lucía' })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Lucía/)
    const formulario = detalle.getByRole('form', { name: 'Mover el turno de Lucía' })
    expect(within(formulario).getByLabelText('Hora nueva')).toHaveValue('10:00')
    fireEvent.change(within(formulario).getByLabelText('Hora nueva'), { target: { value: '12:00' } })
    fireEvent.click(within(formulario).getByRole('button', { name: 'Mover' }))

    expect(await screen.findByText('Turno movido.')).toBeInTheDocument()
    expect(moverTurno).toHaveBeenCalledWith('t1', HOY, '12:00')
  })

  it('HU-29 CA3: "Cancelar" pide un "sí" y cancela el turno', async () => {
    vi.mocked(cancelarTurnoDelPanel).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 't1' } })
    turnos = [unTurno({ id: 't1', inicio: `${HOY}T10:00`, fin: `${HOY}T10:30` })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Lucía/)
    fireEvent.click(detalle.getByRole('button', { name: 'Cancelar el turno' }))
    expect(cancelarTurnoDelPanel).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Turno cancelado: el horario quedó libre.')).toBeInTheDocument()
    expect(cancelarTurnoDelPanel).toHaveBeenCalledWith('t1')
  })

  it('HU-29: un turno que ya no está confirmado no ofrece mover ni cancelar', async () => {
    turnos = [unTurno({ estado: 'completado' })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Lucía/)
    expect(detalle.queryByRole('button', { name: 'Mover' })).not.toBeInTheDocument()
    expect(detalle.queryByRole('button', { name: 'Cancelar el turno' })).not.toBeInTheDocument()
  })

  it('HU-28: el admin carga el turno en la agenda del profesional que tocó, y puede cambiarlo', async () => {
    vi.mocked(crearTurnoManual).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 'nuevo' } })
    profesionales = [{ id: 'ana', nombre: 'Ana' }, { id: 'bruno', nombre: 'Bruno' }]
    abrir(DUENIO)

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar turno con Bruno el martes 17 de noviembre' }))
    expect(screen.getByRole('form', { name: 'Nuevo turno con Bruno' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre del cliente'), { target: { value: 'Pedro' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar turno' }))
    await vi.waitFor(() => expect(crearTurnoManual).toHaveBeenLastCalledWith(expect.objectContaining({ profesional: 'bruno' })))

    await screen.findByText('Turno guardado.')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar turno' }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Con quién' })).getByRole('button', { name: 'Bruno' }))
    fireEvent.change(screen.getByLabelText('Día'), { target: { value: '2026-11-18' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar turno' }))
    await vi.waitFor(() => expect(crearTurnoManual).toHaveBeenLastCalledWith(
      expect.objectContaining({ profesional: 'bruno', fecha: '2026-11-18' })))
  })

  it('"Agregar turno" propone el próximo cuarto de hora', async () => {
    ahora = `${HOY}T11:20`
    abrir(ANA)
    await screen.findByText('Sin turnos')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar turno' }))
    expect(screen.getByLabelText('Hora')).toHaveValue('11:30')
  })

  it('"Agregar turno" en la pausa propone la hora en que vuelve a trabajar', async () => {
    ahora = `${HOY}T13:20`
    abrir(ANA)
    await screen.findByText('Sin turnos')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar turno' }))
    expect(screen.getByLabelText('Hora')).toHaveValue('16:00')
  })

  it('HU-30 CA1: el turno de ahora ofrece "Vino" y "No vino" al costado, y marcarlo recarga la agenda', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 't1' } })
    ahora = `${HOY}T10:15`
    turnos = [unTurno({ id: 't1', inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, yaEmpezo: true })]
    abrir(ANA)

    fireEvent.click(within(await screen.findByRole('region', { name: 'Ahora: Lucía' })).getByRole('button', { name: 'Vino' }))

    expect(await screen.findByText('Lucía: vino.')).toBeInTheDocument()
    expect(marcarAsistencia).toHaveBeenCalledWith('t1', true)
    await vi.waitFor(() => expect(obtenerAgenda).toHaveBeenCalledTimes(2))
  })

  it('HU-30 CA1: también se marca desde el detalle; si falla, lo dice ahí', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'error', mensaje: 'Ese turno ya se canceló.' })
    ahora = `${HOY}T12:00`
    turnos = [unTurno({ id: 't1', inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, yaEmpezo: true })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Lucía.*Sin marcar/)
    fireEvent.click(detalle.getByRole('button', { name: 'No vino' }))

    expect(await detalle.findByRole('alert')).toHaveTextContent('Ese turno ya se canceló.')
    expect(marcarAsistencia).toHaveBeenCalledWith('t1', false)
  })

  it('HU-30 CA2: un turno que todavía no empezó no ofrece marcarlo', async () => {
    turnos = [unTurno({ inicio: `${HOY}T18:00`, fin: `${HOY}T18:30`, yaEmpezo: false })]
    abrir(ANA)

    const detalle = await abrirDetalle(/^Lucía/)
    expect(detalle.getByRole('button', { name: 'Mover' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Vino' })).not.toBeInTheDocument()
  })

  it('HU-30 CA3: se corrige solo lo que la API dice que se puede corregir', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 'hoy' } })
    turnos = [
      unTurno({ id: 'hoy', inicio: `${HOY}T10:00`, fin: `${HOY}T10:30`, estado: 'completado', yaEmpezo: true, corregible: true }),
      unTurno({ id: 'ayer', inicio: '2026-11-16T10:00', fin: '2026-11-16T10:30', estado: 'ausente', yaEmpezo: true }),
    ]
    abrir(ANA, '/agenda?vista=semana&dia=2026-11-17')

    const deAyer = await abrirDetalle(/No vino/)
    expect(deAyer.queryByRole('button', { name: /Corregir/ })).not.toBeInTheDocument()
    fireEvent.click(deAyer.getByRole('button', { name: 'Cerrar' }))

    const deHoy = await abrirDetalle(/^Lucía.*· Vino/)
    fireEvent.click(deHoy.getByRole('button', { name: 'Corregir: no vino' }))
    await vi.waitFor(() => expect(marcarAsistencia).toHaveBeenCalledWith('hoy', false))
  })
})

