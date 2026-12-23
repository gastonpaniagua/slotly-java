// page-flip 2.0.7 no trae tipos: esto declara solo lo que usa la revista (ver libro.ts).
declare module 'page-flip' {
  export type EventoDePageFlip = { data: unknown }

  export class PageFlip {
    constructor(bloque: HTMLElement, ajustes: Record<string, number | string | boolean>)
    loadFromHTML(paginas: HTMLElement[]): void
    on(evento: 'init' | 'flip' | 'changeOrientation' | 'changeState', manejador: (evento: EventoDePageFlip) => void): this
    flipNext(): void
    flipPrev(): void
    flip(pagina: number): void
    turnToNextPage(): void
    turnToPrevPage(): void
    turnToPage(pagina: number): void
    update(): void
    getCurrentPageIndex(): number
    getOrientation(): 'portrait' | 'landscape'
    getRender(): object
    getSettings(): Record<string, number | string | boolean>
    getPageCollection(): { getCurrentSpreadIndex(): number }
    destroy(): void
  }
}
