import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,           // <-- buraya sabitledik
    strictPort: true,     // port doluysa hata ver, başka porta geçme
    proxy: {
      "/api": {
        target: "http://localhost:5171",
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
