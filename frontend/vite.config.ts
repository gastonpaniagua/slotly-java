import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { configDefaults } from 'vitest/config'

// page-flip 2.0.7, al cargarse, mete su CSS en un <style> de la página. La CSP (FrontController) no deja estilos en
// línea y lo bloquea, con un error en la consola. Su CSS ya lo importa libro.ts como archivo, así que acá se apaga esa
// inyección. Si una versión nueva cambia el código, el build falla en vez de volver a romper la CSP sin avisar.
const INYECCION_DE_PAGE_FLIP = 'if(t&&"undefined"!=typeof document)'

function sinEstiloEnLineaDePageFlip(): Plugin {
  return {
    name: 'sin-estilo-en-linea-de-page-flip',
    transform(codigo, id) {
      if (!/[\\/]page-flip[\\/]dist[\\/]js[\\/]/.test(id)) {
        return null
      }
      if (!codigo.includes(INYECCION_DE_PAGE_FLIP)) {
        throw new Error('page-flip cambió: revisar cómo mete su CSS (ver vite.config.ts)')
      }
      return { code: codigo.replace(INYECCION_DE_PAGE_FLIP, 'if(false)'), map: null }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sinEstiloEnLineaDePageFlip()],
  build: {
    // Las licencias de las dependencias que van en el bundle (React, page-flip…), en /licencias.md del sitio: la
    // licencia MIT pide conservar el aviso, y la minificación saca los comentarios del código.
    license: { fileName: 'licencias.md' },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
  // Tests de componentes (doc 06): simulan un navegador con jsdom.
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Los end-to-end (e2e/) los corre Playwright, no Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
