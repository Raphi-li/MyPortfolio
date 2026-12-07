import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/',
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],

  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router'],
          'vendor-motion': ['motion', 'framer-motion'],
          'vendor-ogl': ['ogl'],
          // Only reached through the dynamic import() of the 3D character (components/character/runtime.ts),
          // so it is not part of the initial load.
          'vendor-three': [
            'three',
            'three/addons/loaders/GLTFLoader.js',
            'three/addons/environments/RoomEnvironment.js',
          ],
        },
      },
    },
  },
})
