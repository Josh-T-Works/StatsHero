// Vite Configuration, Plugins, and Licenses
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    license: { fileName: 'licenses.txt' },
    rolldownOptions: {
      output: {
        postBanner: '/*! Open source licenses: /licenses.txt /wasm-licenses.txt */',
      },
    },
  },
})
