import { describe, expect, it } from 'vitest'

import { relacionDeContraste } from '../acento'
import { variablesDelPanel } from './coloresDelPanel'

const COLORES = [null, '#1f2937', '#2e7d32', '#c0392b', '#f1c40f', '#ffffff', '#000000', '#87ceeb', '#ff0000', '#ffd54f', '#7b1fa2']
const FONDOS = ['--color-bg', '--color-surface', '--color-surface-muted', '--accent-tint']

// Qué texto va sobre qué fondo en el panel.
const PARES = [
  ...FONDOS.flatMap((fondo) => [['--color-text', fondo], ['--color-text-soft', fondo]]),
  ...FONDOS.slice(0, 3).flatMap((fondo) => [['--color-text-muted', fondo], ['--color-danger', fondo], ['--accent-ink', fondo]]),
  ['--accent-ink', '--accent-tint'],
  ['--accent-contrast', '--ahora-fondo'],
  ['--color-danger-sobre-tinte', '--color-danger-tinte'],
  ['--color-pendiente-sobre-tinte', '--color-pendiente-tinte'],
  ['--menu-texto', '--menu-fondo'],
  ['--menu-activo-texto', '--menu-activo'],
]

describe.each([['claro', false], ['oscuro', true]] as const)('variablesDelPanel en modo %s', (_modo, oscuro) => {
  it.each(COLORES)('con %s, todos los textos llegan a contraste AA', (color) => {
    const v = variablesDelPanel(color, oscuro)

    const flojos = PARES.filter(([texto, fondo]) => relacionDeContraste(v[texto], v[fondo]) < 4.5)
    expect(flojos).toEqual([])
    // El menú y el botón de avisos llevan texto blanco.
    expect(relacionDeContraste('#ffffff', v['--menu-realce'])).toBeGreaterThanOrEqual(4.5)
  })
})

describe('variablesDelPanel', () => {
  it('en claro, los botones llevan el mismo color que en la web', () => {
    expect(variablesDelPanel('#2e7d32', false)).toMatchObject({ '--accent': '#2e7d32', '--accent-contrast': '#ffffff' })
  })

  it('en oscuro, aclara el color para que se lea y le pone texto oscuro encima', () => {
    const v = variablesDelPanel('#2e7d32', true)

    expect(v['--accent']).not.toBe('#2e7d32')
    expect(relacionDeContraste(v['--accent'], v['--accent-contrast'])).toBeGreaterThanOrEqual(4.5)
  })
})
