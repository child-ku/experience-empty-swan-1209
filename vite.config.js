import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const config = defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    open: true
  }
})

export default config