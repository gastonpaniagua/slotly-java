import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { unLocal, unServicio } from '../test/datos'
import { renderConRouter } from '../test/router'
import Home from './Home'

// El color y el título de la pestaña se prueban en SitioDelLocal.test.tsx.
describe('Home', () => {
  it('HU-03 CA1: muestra el nombre del local', () => {
    renderConRouter(<Home local={unLocal({ nombre: 'Barbería Demo' })} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Barbería Demo' })).toBeInTheDocument()
  })

  it('portada: con foto del local la muestra de fondo; sin foto o si no carga, queda el color liso', () => {
    const { container, unmount } = renderConRouter(<Home local={unLocal({ fondoFotoUrl: '/api/publico/imagenes/f' })} />)
    const foto = container.querySelector('.encabezado--foto .encabezado__fondo img')
    expect(foto).toHaveAttribute('src', '/api/publico/imagenes/f')

    fireEvent.error(foto!)
    expect(container.querySelector('.encabezado__fondo')).toBeNull()
    expect(container.querySelector('.encabezado--foto')).toBeNull()
    unmount()

    const sinFoto = renderConRouter(<Home local={unLocal()} />)
    expect(sinFoto.container.querySelector('.encabezado__fondo')).toBeNull()
  })

  it('con servicios muestra "Reservar turno" hacia el paso 1; sin servicios, no', () => {
    const { unmount } = renderConRouter(<Home local={unLocal({ servicios: [unServicio()] })} />)
    // El del encabezado y el de Contacto.
    const reservar = screen.getAllByRole('link', { name: 'Reservar turno' })
    expect(reservar.map((link) => link.getAttribute('href'))).toEqual(['/reservar/servicios', '/reservar/servicios'])
    expect(screen.getByRole('link', { name: 'Mis turnos' })).toHaveAttribute('href', '/mis-turnos')
    unmount()

    renderConRouter(<Home local={unLocal({ servicios: [] })} />)
    expect(screen.queryByRole('link', { name: 'Reservar turno' })).not.toBeInTheDocument()
  })

  it('HU-03 CA1: con logo muestra la imagen; sin logo, la inicial', () => {
    const { unmount } = renderConRouter(<Home local={unLocal({ nombre: 'Barbería Demo', logoUrl: 'https://x/logo.png' })} />)
    expect(screen.getByRole('img', { name: 'Logo de Barbería Demo' })).toHaveAttribute('src', 'https://x/logo.png')
    unmount()

    renderConRouter(<Home local={unLocal({ nombre: 'barbería demo', logoUrl: null })} />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    // En la barra y en el encabezado.
    expect(screen.getAllByText('B')).toHaveLength(2)
  })

  it('HU-01 CA1: muestra cada servicio con descripción, precio y duración, en el orden recibido', () => {
    renderConRouter(<Home local={unLocal({
      servicios: [
        unServicio({ nombre: 'Corte y barba', descripcion: 'El combo completo', precio: 20000, duracionMin: 75 }),
        unServicio({ nombre: 'Barba', precio: 8000, duracionMin: 20 }),
      ],
    })} />)

    const servicios = within(screen.getByRole('region', { name: 'Servicios' })).getAllByRole('listitem')
    expect(servicios).toHaveLength(2)
    expect(within(servicios[0]).getByRole('heading', { name: 'Corte y barba' })).toBeInTheDocument()
    expect(servicios[0]).toHaveTextContent('El combo completo')
    expect(servicios[0]).toHaveTextContent('$ 20.000')
    expect(servicios[0]).toHaveTextContent('1 h 15 min')
    expect(within(servicios[1]).getByRole('heading', { name: 'Barba' })).toBeInTheDocument()
    expect(servicios[1]).toHaveTextContent('$ 8.000')
    expect(servicios[1]).toHaveTextContent('20 min')
  })

  it('HU-02 CA1: muestra los días agrupados por horario, y los cerrados aparte', () => {
    const franjas = [{ desde: '10:00', hasta: '13:00' }, { desde: '16:00', hasta: '20:00' }]
    renderConRouter(<Home local={unLocal({
      horarios: [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ diaSemana: dia, franjas: dia >= 2 ? franjas : [] })),
    })} />)

    const dias = within(screen.getByRole('region', { name: 'Horarios de atención' })).getAllByRole('term')
    expect(dias.map((dia) => [dia.textContent, dia.nextElementSibling?.textContent])).toEqual([
      ['Martes a sábado', '10 a 13 y 16 a 20 h'],
      ['Lunes y domingo', 'Cerrado'],
    ])
  })

  it('si ningún día tiene horario, la sección de horarios no aparece', () => {
    renderConRouter(<Home local={unLocal({ horarios: [{ diaSemana: 1, franjas: [] }], direccion: 'San Martín 1200' })} />)

    expect(screen.queryByRole('region', { name: 'Horarios de atención' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ubicación' })).toBeInTheDocument()
  })

  it('HU-02 CA3: con dirección muestra la dirección, el mapa y "Cómo llegar" a Google Maps', () => {
    renderConRouter(<Home local={unLocal({ nombre: 'Barbería Demo', direccion: 'San Martín 1200', ciudad: 'Villa María' })} />)

    const ubicacion = screen.getByRole('region', { name: 'Ubicación' })
    expect(ubicacion).toHaveTextContent('San Martín 1200, Villa María')
    expect(within(ubicacion).getByTitle('Mapa con la ubicación de Barbería Demo'))
      .toHaveAttribute('src', expect.stringContaining('q=San%20Mart%C3%ADn%201200%2C%20Villa%20Mar%C3%ADa'))
    const comoLlegar = within(ubicacion).getByRole('link', { name: 'Cómo llegar' })
    expect(comoLlegar).toHaveAttribute('href',
      'https://www.google.com/maps/dir/?api=1&destination=San%20Mart%C3%ADn%201200%2C%20Villa%20Mar%C3%ADa')
    expect(comoLlegar).toHaveAttribute('target', '_blank')
  })

  it('HU-02 CA3: con coordenadas, el mapa y "Cómo llegar" usan el punto exacto', () => {
    renderConRouter(<Home local={unLocal({ direccion: 'San Martín 1200', latitud: -32.41, longitud: -63.24 })} />)

    expect(screen.getByRole('link', { name: 'Cómo llegar' }))
      .toHaveAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=-32.41%2C-63.24')
  })

  it('HU-02 CA4: sin dirección no aparece la sección de ubicación ni el mapa', () => {
    renderConRouter(<Home local={unLocal({ direccion: null })} />)

    expect(screen.queryByRole('region', { name: 'Ubicación' })).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).not.toBeInTheDocument()
  })

  it('HU-32 CA1: Contacto con WhatsApp y las redes que el local cargó, cada una hacia su perfil', () => {
    renderConRouter(<Home local={unLocal({
      whatsapp: '+5493534000000', instagram: 'barberia.nueva', tiktok: 'barberia.tt', facebook: 'BarberiaNueva',
    })} />)

    const contacto = screen.getByRole('region', { name: 'Contacto' })
    expect(within(contacto).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5493534000000')
    const instagram = within(contacto).getByRole('link', { name: 'Instagram @barberia.nueva' })
    expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/barberia.nueva')
    expect(instagram).toHaveAttribute('target', '_blank')
    expect(within(contacto).getByRole('link', { name: 'TikTok @barberia.tt' })).toHaveAttribute('href', 'https://www.tiktok.com/@barberia.tt')
    expect(within(contacto).getByRole('link', { name: 'Facebook BarberiaNueva' })).toHaveAttribute('href', 'https://www.facebook.com/BarberiaNueva')
  })

  it('HU-32 CA1: solo aparece lo que el local cargó; sin nada, no hay sección de contacto', () => {
    const { unmount } = renderConRouter(<Home local={unLocal({ instagram: 'barberia.nueva' })} />)
    expect(within(screen.getByRole('region', { name: 'Contacto' })).getAllByRole('link')).toHaveLength(1)
    unmount()

    renderConRouter(<Home local={unLocal()} />)
    expect(screen.queryByRole('region', { name: 'Contacto' })).not.toBeInTheDocument()
  })

  it('HU-01 CA3: sin servicios muestra "Todavía no hay servicios para reservar"', () => {
    renderConRouter(<Home local={unLocal({ servicios: [] })} />)

    expect(screen.getByText('Todavía no hay servicios para reservar.')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })
})
